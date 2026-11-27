import mongoose from "mongoose";
import Notes from "../models/notesModel.js";
import { buildNotesPdfBuffer } from "../services/pdfService.js";
import { uploadBufferToFirebaseStorage } from "../services/storageService.js";
import { getRedisConnection } from "../config/redis.js";

export const pdfDownload = async (req, res) => {
  const redis = getRedisConnection();
  let lockKey = null;

  try {
    const { noteId, result, topic = "ExamNotesAI" } = req.body;

    if (noteId) {
      if (!mongoose.Types.ObjectId.isValid(noteId)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid note ID format." });
      }

      const note = await Notes.findOne({
        _id: noteId,
        user: req.userId,
      })
        .select("topic content pdfUrl")
        .lean();

      if (!note) {
        return res
          .status(404)
          .json({ success: false, message: "Note not found." });
      }

      if (note.pdfUrl) {
        return res.status(200).json({
          success: true,
          cached: true,
          downloadUrl: note.pdfUrl,
        });
      }

      // Distributed Lock: Prevent duplicate PDF generation on double-clicks
      lockKey = `pdf_lock:${noteId}`;
      const acquired = await redis.set(lockKey, "1", "EX", 30, "NX");

      if (!acquired) {
        return res.status(429).json({
          success: false,
          message: "PDF is already being generated. Please wait a few seconds.",
        });
      }

      const pdfBuffer = await buildNotesPdfBuffer({
        notesData: note.content,
        topic: note.topic,
      });

      const upload = await uploadBufferToFirebaseStorage({
        buffer: pdfBuffer,
        path: `users/${req.userId}/notes/${note._id}/ExamNotesAI.pdf`,
        contentType: "application/pdf",
      });

      await Notes.findOneAndUpdate(
        { _id: noteId, user: req.userId },
        {
          $set: {
            pdfPath: upload.path,
            pdfUrl: upload.downloadUrl,
            pdfGeneratedAt: new Date(),
          },
        }
      );

      return res.status(200).json({
        success: true,
        cached: false,
        downloadUrl: upload.downloadUrl,
      });
    }

    if (result && typeof result === "object") {
      const safeTopic = String(topic).trim().slice(0, 100) || "ExamNotesAI";

      const pdfBuffer = await buildNotesPdfBuffer({
        notesData: result,
        topic: safeTopic,
      });

      const upload = await uploadBufferToFirebaseStorage({
        buffer: pdfBuffer,
        path: `users/${req.userId}/temp/${Date.now()}-ExamNotesAI.pdf`,
        contentType: "application/pdf",
      });

      return res.status(200).json({
        success: true,
        cached: false,
        downloadUrl: upload.downloadUrl,
      });
    }

    return res.status(400).json({
      success: false,
      message: "Provide valid noteId or result data.",
    });
  } catch (error) {
    console.error("PDF Controller Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to process PDF download.",
    });
  } finally {
    if (lockKey) {
      await redis.del(lockKey).catch(() => {});
    }
  }
};
