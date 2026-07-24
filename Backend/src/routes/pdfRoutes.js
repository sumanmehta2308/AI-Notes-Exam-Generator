import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { pdfDownload } from "../controllers/pdfController.js";

const pdfRouter = express.Router();

pdfRouter.post("/generate-pdf", authMiddleware, pdfDownload);

export default pdfRouter;
