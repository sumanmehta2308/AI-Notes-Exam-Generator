import crypto from "crypto";
import User from "../models/userModel.js";
import Notes from "../models/notesModel.js";
import { notesQueue } from "../queues/notesQueue.js";
import { getRedisConnection } from "../config/redis.js";

const GENERATION_COST = 10;
const CACHE_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 Days

const cleanText = (value = "", maxLength = 500) =>
  String(value).trim().slice(0, maxLength);

const buildContentHash = (reqData) => {
  const normalized = [
    reqData.topic.toLowerCase().replace(/\s+/g, " "),
    reqData.description.toLowerCase().replace(/\s+/g, " "),
    reqData.classLevel.toLowerCase().replace(/\s+/g, " "),
    reqData.examType.toLowerCase().replace(/\s+/g, " "),
    reqData.revisionNotes ? "1" : "0",
    reqData.includeDiagram ? "1" : "0",
    reqData.includeCharts ? "1" : "0",
  ].join("|");

  return crypto.createHash("sha256").update(normalized).digest("hex");
};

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

    const contentHash = buildContentHash(request);
    const cacheKey = `notes:hash:${contentHash}`;
    const redis = getRedisConnection();

    // 1. Check L1 Cache (Redis) -> O(1) instant response, 0 Gemini API calls
    let cachedContent = null;
    try {
      const cachedRaw = await redis.get(cacheKey);
      if (cachedRaw) cachedContent = JSON.parse(cachedRaw);
    } catch (err) {
      console.warn("[Cache] Redis read skipped:", err.message);
    }

    // 2. Check L2 Cache (MongoDB) if L1 missed
    if (!cachedContent) {
      const existingGlobalNote = await Notes.findOne({ contentHash })
        .select("content")
        .lean();
      if (existingGlobalNote?.content) {
        cachedContent = existingGlobalNote.content;
        redis
          .set(cacheKey, JSON.stringify(cachedContent), "EX", CACHE_TTL_SECONDS)
          .catch(() => {});
      }
    }

    // 3. Atomic Credit Deduction (Even on cache hit, or charge reduced/standard cost)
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

    // 4. Instant Serve on Cache Hit (Zero LLM Latency!)
    if (cachedContent) {
      const savedNote = await Notes.create({
        user: req.userId,
        contentHash,
        topic: request.topic,
        description: request.description,
        classLevel: request.classLevel,
        examType: request.examType,
        revisionMode: request.revisionNotes,
        includeDiagrams: request.includeDiagram,
        includeCharts: request.includeCharts,
        content: cachedContent,
        servedFromCache: true,
      });

      return res.status(200).json({
        success: true,
        queued: false,
        cached: true,
        noteId: savedNote._id,
        data: cachedContent,
        remainingCredits: user.credits,
        message: "Served instantly from semantic cache.",
      });
    }

    // 5. Cache Miss -> Enqueue Async BullMQ Job with Idempotency
    const idempotencyKey =
      req.headers["idempotency-key"] || `${contentHash}_${Date.now()}`;
    const jobId = `${req.userId}_${idempotencyKey}`;

    const existingJob = await notesQueue.getJob(jobId);
    if (existingJob) {
      // Refund the duplicate deduction
      await User.findByIdAndUpdate(req.userId, {
        $inc: { credits: GENERATION_COST },
      });
      return res.status(202).json({
        success: true,
        queued: true,
        jobId: existingJob.id,
        remainingCredits: user.credits + GENERATION_COST,
        message: "Notes generation already in progress.",
      });
    }

    try {
      const job = await notesQueue.add(
        "generate-notes",
        {
          userId: req.userId,
          contentHash,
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
