import dotenv from "dotenv";
dotenv.config();

import { Worker } from "bullmq";
import User from "../models/userModel.js";
import Notes from "../models/notesModel.js";
import { NOTES_QUEUE_NAME } from "../queues/notesQueue.js";
import { getRedisConnection } from "../config/redis.js";
import { buildPrompt } from "../utils/promptBuilder.js";
import { generateGeminiResponse } from "../services/geminiService.js";

const CACHE_TTL_SECONDS = 60 * 60 * 24 * 7;

const parseJsonFromAi = (text) => {
  try {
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

export const startNotesWorker = () => {
  const redis = getRedisConnection();

  const worker = new Worker(
    NOTES_QUEUE_NAME,
    async (job) => {
      const { userId, contentHash, request } = job.data;

      await job.updateProgress(20);

      const prompt = buildPrompt(request);
      const aiResponseRaw = await generateGeminiResponse(prompt);

      await job.updateProgress(75);

      const parsedNotesData = parseJsonFromAi(aiResponseRaw);

      const notes = await Notes.create({
        user: userId,
        contentHash,
        topic: request.topic,
        description: request.description,
        classLevel: request.classLevel,
        examType: request.examType,
        revisionMode: request.revisionNotes,
        includeDiagrams: request.includeDiagram,
        includeCharts: request.includeCharts,
        content: parsedNotesData,
        servedFromCache: false,
      });

      // Warm Redis L1 Cache for future users asking the same topic
      if (contentHash) {
        redis
          .set(
            `notes:hash:${contentHash}`,
            JSON.stringify(parsedNotesData),
            "EX",
            CACHE_TTL_SECONDS
          )
          .catch(() => {});
      }

      await job.updateProgress(100);

      return {
        noteId: notes._id.toString(),
        content: parsedNotesData,
      };
    },
    {
      connection: redis,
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
    console.error(`[NotesWorker] Failed job ${job?.id}:`, error.message);

    const attempts = job?.opts?.attempts || 1;
    if (
      job &&
      job.attemptsMade >= attempts &&
      job.data?.userId &&
      job.data?.cost
    ) {
      await User.findByIdAndUpdate(job.data.userId, {
        $inc: { credits: job.data.cost },
      });
    }
  });

  console.log("[NotesWorker] Worker started");
  return worker;
};
