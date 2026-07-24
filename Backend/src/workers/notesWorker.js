import dotenv from "dotenv";
dotenv.config();

import { Worker } from "bullmq";
import connectDb from "../utils/connectDb.js";
import User from "../models/userModel.js";
import Notes from "../models/notesModel.js";
import { NOTES_QUEUE_NAME } from "../queues/notesQueue.js";
import { getRedisConnection } from "../config/redis.js";
import { buildPrompt } from "../utils/promptBuilder.js";
import { generateGeminiResponse } from "../services/geminiService.js";
import { buildNotesPdfBuffer } from "../services/pdfService.js";
import { uploadBufferToFirebaseStorage } from "../services/storageService.js";

const parseJsonFromAi = (text) => {
  try {
    // BUG FIX: Strip markdown code blocks before regex matching
    const cleanText = text
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const match = cleanText.match(/(?:\{[\s\S]*\}|\[[\s\S]*\])/);
    const jsonString = match ? match[0] : cleanText;

    return JSON.parse(jsonString);
  } catch (error) {
    console.error("AI Parsing Error. Raw Text:", text);
    throw new Error("Failed to parse AI response into valid JSON.");
  }
};
await connectDb();

const worker = new Worker(
  NOTES_QUEUE_NAME,
  async (job) => {
    const { userId, request } = job.data;

    await job.updateProgress(10);

    const prompt = buildPrompt(request);
    const aiResponseRaw = await generateGeminiResponse(prompt);

    await job.updateProgress(60);

    const parsedNotesData = parseJsonFromAi(aiResponseRaw);

    const notes = await Notes.create({
      user: userId,
      topic: request.topic,
      description: request.description,
      classLevel: request.classLevel,
      examType: request.examType,
      revisionMode: request.revisionNotes,
      includeDiagrams: request.includeDiagram,
      includeCharts: request.includeCharts,
      content: parsedNotesData,
    });

    await job.updateProgress(80);

    const pdfBuffer = await buildNotesPdfBuffer({
      notesData: parsedNotesData,
      topic: request.topic,
    });

    const upload = await uploadBufferToFirebaseStorage({
      buffer: pdfBuffer,
      path: `users/${userId}/notes/${notes._id}/ExamNotesAI.pdf`,
      contentType: "application/pdf",
    });

    await Notes.findByIdAndUpdate(notes._id, {
      $set: {
        pdfPath: upload.path,
        pdfUrl: upload.downloadUrl,
        pdfGeneratedAt: new Date(),
      },
    });

    await job.updateProgress(100);

    return {
      noteId: notes._id.toString(),
      content: parsedNotesData,
      pdfUrl: upload.downloadUrl,
    };
  },
  {
    connection: getRedisConnection(),
    concurrency: Number(process.env.NOTES_WORKER_CONCURRENCY || 5),
    limiter: {
      max: Number(process.env.GEMINI_JOBS_PER_MINUTE || 60),
      duration: 60 * 1000,
    },
  }
);

worker.on("completed", (job) => {
  console.log(`[NotesWorker] Completed job ${job.id}`);
});

worker.on("failed", async (job, error) => {
  console.error(`[NotesWorker] Failed job ${job?.id}:`, error);

  const attempts = job?.opts?.attempts || 1;
  if (
    job &&
    job.attemptsMade >= attempts &&
    job.data?.userId &&
    job.data?.cost
  ) {
    // Atomic refund
    await User.findByIdAndUpdate(job.data.userId, {
      $inc: { credits: job.data.cost },
    });
  }
});

// Graceful Shutdown implementation for containerized scaling
const shutdown = async (signal) => {
  console.log(
    `\n[NotesWorker] Received ${signal}, shutting down gracefully...`
  );
  await worker.close();
  console.log("[NotesWorker] Closed worker safely.");
  process.exit(0);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

console.log("[NotesWorker] Worker started");
