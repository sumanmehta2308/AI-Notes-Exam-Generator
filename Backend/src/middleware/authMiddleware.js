import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import { firebaseAuth } from "../config/firebaseAdmin.js";

export const authMiddleware = async (req, res, next) => {
  try {
    const cookieToken = req.cookies?.token;

    // 1. Fast Path: Check JWT Cookie First
    if (cookieToken) {
      const payload = jwt.verify(cookieToken, process.env.JWT_SECRET);
      req.userId = payload.userId;
      return next();
    }

    // 2. Fallback: Check Bearer Token (Firebase)
    const authHeader = req.headers.authorization || "";
    if (authHeader.startsWith("Bearer ")) {
      const idToken = authHeader.slice("Bearer ".length);
      const decoded = await firebaseAuth.verifyIdToken(idToken);

      // BUG FIX: Removed the massive `findOneAndUpdate` bottleneck.
      // Middleware should only read data, not write it. Use .lean() for speed.
      const user = await User.findOne({ firebaseUid: decoded.uid })
        .select("_id")
        .lean();

      if (!user) {
        return res
          .status(401)
          .json({
            message: "User record not found in database. Please log in again.",
          });
      }

      req.userId = user._id.toString();
      req.firebaseUid = decoded.uid;
      return next();
    }

    return res.status(401).json({ message: "Unauthorized. Token missing." });
  } catch (error) {
    return res
      .status(401)
      .json({ message: `Authentication error: ${error.message}` });
  }
};
