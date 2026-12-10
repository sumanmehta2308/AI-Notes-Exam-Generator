import mongoose from "mongoose";
import Notes from "../models/notesModel.js";
import { getRedisConnection } from "../config/redis.js";

const SINGLE_NOTE_TTL = 60 * 30; // 30 minutes

export const getMyNotes = async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const skip = (page - 1) * limit;

    const [notes, total] = await Promise.all([
      Notes.find({ user: req.userId })
        .select(
          "topic classLevel examType revisionMode includeDiagrams includeCharts pdfUrl servedFromCache createdAt"
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notes.countDocuments({ user: req.userId }),
    ]);

    return res.status(200).json({
      success: true,
      page,
      limit,
      total,
      data: notes,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: `Get notes error: ${error.message}` });
  }
};

export const getSingleNotes = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid note ID format." });
    }

    const redis = getRedisConnection();
    const cacheKey = `note:single:${req.userId}:${req.params.id}`;

    // Cache-Aside Read
    try {
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json({
          success: true,
          cached: true,
          data: JSON.parse(cached),
        });
      }
    } catch {
      // Fallback to MongoDB silently
    }

    const notes = await Notes.findOne({
      _id: req.params.id,
      user: req.userId,
    }).lean();

    if (!notes) {
      return res.status(404).json({ success: false, error: "Notes not found" });
    }

    const payload = {
      noteId: notes._id,
      content: notes.content,
      topic: notes.topic,
      pdfUrl: notes.pdfUrl,
      createdAt: notes.createdAt,
    };

    redis
      .set(cacheKey, JSON.stringify(payload), "EX", SINGLE_NOTE_TTL)
      .catch(() => {});

    return res.json({
      success: true,
      cached: false,
      data: payload,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: `Server error fetching note: ${error.message}`,
    });
  }
};
