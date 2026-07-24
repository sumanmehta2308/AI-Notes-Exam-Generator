import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import generateController, {
  getGenerationStatus,
} from "../controllers/generateController.js";
import { getMyNotes, getSingleNotes } from "../controllers/notesController.js";
import { generateLimiter } from "../middleware/rateLimit.js";

const notesRouter = express.Router();

notesRouter.post(
  "/generate-notes",
  authMiddleware,
  generateLimiter,
  generateController
);

notesRouter.get("/job/:jobId", authMiddleware, getGenerationStatus);
notesRouter.get("/getnotes", authMiddleware, getMyNotes);
notesRouter.get("/:id", authMiddleware, getSingleNotes);
export default notesRouter;
