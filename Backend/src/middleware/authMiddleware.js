import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import { firebaseAuth } from "../config/firebaseAdmin.js";
import { getToken, getCookieOptions } from "../utils/token.js";

const ONE_DAY_IN_SECONDS = 24 * 60 * 60;
export const authMiddleware = async (req, res, next) => {
  try {
    const cookieToken = req.cookies?.token;
    if (cookieToken) {
      const payload = jwt.verify(cookieToken, process.env.JWT_SECRET);
      req.userId = payload.userId;
      const nowInSeconds = Math.floor(Date.now() / 1000);
      const timeRemaining = payload.exp - nowInSeconds;
      if (timeRemaining < 6 * ONE_DAY_IN_SECONDS) {
        const refreshedToken = getToken(payload.userId);
        res.cookie("token", refreshedToken, getCookieOptions());
      }
      return next();
    }
    const authHeader = req.headers.authorization || "";
    if (authHeader.startsWith("Bearer ")) {
      const idToken = authHeader.slice("Bearer ".length);
      const decoded = await firebaseAuth.verifyIdToken(idToken);
      const user = await User.findOne({ firebaseUid: decoded.uid })
        .select("_id")
        .lean();
      if (!user) {
        return res.status(401).json({
          message: "User record not found in database. Please log in again.",
        });
      }
      req.userId = user._id.toString();
      req.firebaseUid = decoded.uid;
      const newToken = getToken(req.userId);
      res.cookie("token", newToken, getCookieOptions());
      return next();
    }
    return res.status(401).json({ message: "Unauthorized. Session expired." });
  } catch (error) {
    res.clearCookie("token", getCookieOptions());
    return res
      .status(401)
      .json({ message: "Session expired. Please continue with Google." });
  }
};
