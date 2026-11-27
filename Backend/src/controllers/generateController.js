import crypto from "crypto";
import User from "../models/userModel.js";
import { notesQueue } from "../queues/notesQueue.js";

const GENERATION_COST = 10;

const cleanText = (value = "", maxLength = 500) =>
  String(value).trim().slice(0, maxLength);

export const generateController = async (req, res) => {
  try {
    const request = {
      topic: cleanText(req.body.topic, 120),
      description: cleanText(req.body.description, 1000),
      classLevel: cleanText(req.body.classLevel, 80),
      examType: cleanText(req.body.examType, 80),
      revisionNotes: Boolean(req.body.revisionNotes),
      includeDiagram: Boolean(req.body.includeDiagram),
      includeCharts: Boolean(req.body.includeCharts),
    };

    if (!request.topic) {
      return res
        .status(400)
        .json({ success: false, message: "Topic is required." });
    }

    const idempotencyKey =
      req.headers["idempotency-key"] ||
      crypto
        .createHash("sha256")
        .update(`${req.userId}:${request.topic}:${Date.now()}`)
        .digest("hex");

    const jobId = `${req.userId}_${idempotencyKey}`;

    const existingJob = await notesQueue.getJob(jobId);
    if (existingJob) {
      const user = await User.findById(req.userId).select("credits").lean();
      return res.status(202).json({
        success: true,
        queued: true,
        jobId: existingJob.id,
        remainingCredits: user?.credits ?? 0,
        message: "Notes generation already in progress.",
      });
    }

    const user = await User.findOneAndUpdate(
      { _id: req.userId, credits: { $gte: GENERATION_COST } },
      { $inc: { credits: -GENERATION_COST } },
      { new: true, select: "credits" }
    ).lean();

    if (!user) {
      return res.status(403).json({
        success: false,
        message: "Insufficient credits. Minimum 10 credits required.",
      });
    }

    try {
      const job = await notesQueue.add(
        "generate-notes",
        {
          userId: req.userId,
          request,
          cost: GENERATION_COST,
        },
        { jobId }
      );

      return res.status(202).json({
        success: true,
        queued: true,
        jobId: job.id,
        remainingCredits: user.credits,
        message: "Notes generation started. Poll /notes/job/:jobId.",
      });
    } catch (queueError) {
      await User.findByIdAndUpdate(req.userId, {
        $inc: { credits: GENERATION_COST },
      });
      throw queueError;
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to queue notes generation: ${error.message}`,
    });
  }
};

export const getGenerationStatus = async (req, res) => {
  try {
    const job = await notesQueue.getJob(req.params.jobId);

    if (!job) {
      return res
        .status(404)
        .json({ success: false, message: "Job not found." });
    }

    if (String(job.data.userId) !== String(req.userId)) {
      return res.status(403).json({ success: false, message: "Forbidden." });
    }

    const state = await job.getState();

    return res.status(200).json({
      success: true,
      jobId: job.id,
      state,
      progress: job.progress,
      result: job.returnvalue || null,
      failedReason: job.failedReason || null,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to fetch job status: ${error.message}`,
    });
  }
};

export default generateController;
