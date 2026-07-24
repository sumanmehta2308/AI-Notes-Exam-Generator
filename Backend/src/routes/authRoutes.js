import express from "express";
import { googleAuth, logOut } from "../controllers/authController.js";
import { authLimiter } from "../middleware/rateLimit.js";

const authRouter = express.Router();

authRouter.post("/google", authLimiter, googleAuth);
authRouter.post("/logout", logOut);
authRouter.get("/logout", logOut); // Keep old frontend compatibility.

export default authRouter;
