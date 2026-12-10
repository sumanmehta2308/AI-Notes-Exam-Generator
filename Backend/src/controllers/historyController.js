import mongoose from "mongoose";
import Notes from "../models/notesModel.js";
import { getRedisConnection } from "../config/redis.js";
export const getUserHistory = async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Number(req.query.limit) || 20, 50);
    const skip = (page - 1) * limit;

    const [history, total] = await Promise.all([
      Notes.find({ user: req.userId })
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
      data: history,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Failed to fetch history: ${error.message}`,
    });
  }
};

export const deleteHistory = async (req, res) => {
  try {
    // BUG FIX: Prevent server crashes from malformed IDs
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid history ID." });
    }

    const deleted = await Notes.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "History not found",
      });
    }
    const redis = getRedisConnection();
    await redis
      .del(`note:single:${req.userId}:${req.params.id}`)
      .catch(() => {});
    return res.status(200).json({ success: true, message: "History deleted" });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Deletion failed: ${error.message}`,
    });
  }
};
