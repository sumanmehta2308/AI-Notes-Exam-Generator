import mongoose from "mongoose";
import Notes from "../models/notesModel.js";
import { buildNotesPdfBuffer } from "../services/pdfService.js";
import { uploadBufferToFirebaseStorage } from "../services/storageService.js";

export const pdfDownload = async (req, res) => {
  try {
    const { noteId, result, topic = "ExamNotesAI" } = req.body;

    if (noteId) {
      // BUG FIX: Prevent Mongoose CastError crashes
      if (!mongoose.Types.ObjectId.isValid(noteId)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid note ID format." });
      }

      const note = await Notes.findOne({
        _id: noteId,
        user: req.userId,
      }).lean();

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

      // OPTIMIZATION TARGET: This should be moved to a BullMQ worker (e.g., pdfQueue)
      const pdfBuffer = await buildNotesPdfBuffer({
        notesData: note.content,
        topic: note.topic,
      });

      const upload = await uploadBufferToFirebaseStorage({
        buffer: pdfBuffer,
        path: `users/${req.userId}/notes/${note._id}/ExamNotesAI.pdf`,
        contentType: "application/pdf",
      });

      // BUG FIX: Added user: req.userId to ensure strict update scope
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

    if (result) {
      const pdfBuffer = await buildNotesPdfBuffer({
        notesData: result,
        topic,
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
    return res.status(500).json({
      success: false,
      message: `PDF processing error: ${error.message}`,
    });
  }
};
