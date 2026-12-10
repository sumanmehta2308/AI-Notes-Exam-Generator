import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import compression from "compression";
import helmet from "helmet";
import mongoose from "mongoose";

import connectDb from "./utils/connectDb.js";
import authRouter from "./routes/authRoutes.js";
import userRouter from "./routes/userRoutes.js";
import notesRouter from "./routes/generateRoutes.js";
import historyRouter from "./routes/historyRoutes.js";
import pdfRouter from "./routes/pdfRoutes.js";
import creditRouter from "./routes/creditsRoutes.js";
import { globalLimiter } from "./middleware/rateLimit.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";
import { closeRedisConnection } from "./config/redis.js";
import { startNotesWorker } from "./workers/notesWorker.js";

const app = express();
app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    crossOriginEmbedderPolicy: false,
  })
);
app.use(compression());
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

const allowedOrigins = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin))
        return callback(null, true);
      return callback(new Error(`CORS blocked origin: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);

// Health & Root routes BEFORE rate limiter so uptime monitors never get 429
app.get("/", (req, res) => {
  res.json({ message: "ExamNotes AI Backend Running" });
});

app.get("/healthz", (req, res) => {
  res.json({
    ok: true,
    uptime: process.uptime(),
    mongoState: mongoose.connection.readyState,
  });
});

// Apply distributed Redis rate limiting to all API routes
app.use(globalLimiter);

app.use("/auth", authRouter);
app.use("/user", userRouter);
app.use("/notes", notesRouter);
app.use("/history", historyRouter);
app.use("/pdf", pdfRouter);
app.use("/credit", creditRouter);

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  await connectDb();

  // Run embedded worker on free-tier single instance unless explicitly disabled
  const worker =
    process.env.RUN_EMBEDDED_WORKER !== "false" ? startNotesWorker() : null;

  const port = process.env.PORT || 8000;
  const server = app.listen(port, () => {
    console.log(`[ExamNotes] API running on port ${port}`);
  });

  const shutdown = async (signal) => {
    console.log(`[ExamNotes] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      if (worker) await worker.close();
      await closeRedisConnection();
      await mongoose.disconnect();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};

startServer().catch((error) => {
  console.error("Startup failed:", error);
  process.exit(1);
});
