import mongoose from "mongoose";
import Notes from "../models/notesModel.js";

export const getMyNotes = async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const skip = (page - 1) * limit;

    const [notes, total] = await Promise.all([
      Notes.find({ user: req.userId })
        .select(
          "topic classLevel examType revisionMode includeDiagrams includeCharts pdfUrl createdAt"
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

    const notes = await Notes.findOne({
      _id: req.params.id,
      user: req.userId,
    }).lean();

    if (!notes) {
      return res.status(404).json({ success: false, error: "Notes not found" });
    }

    return res.json({
      success: true,
      data: {
        noteId: notes._id,
        content: notes.content,
        topic: notes.topic,
        pdfUrl: notes.pdfUrl,
        createdAt: notes.createdAt,
      },
    });
  } catch (error) {
    return res
      .status(500)
      .json({
        success: false,
        error: `Server error fetching note: ${error.message}`,
      });
  }
};
