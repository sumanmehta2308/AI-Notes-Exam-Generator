import User from "../models/userModel.js";
import { firebaseAuth } from "../config/firebaseAdmin.js";
import { getToken } from "../utils/token.js";

const getCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };
};

export const googleAuth = async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) {
      return res.status(400).json({ message: "Firebase idToken is required." });
    }

    const decoded = await firebaseAuth.verifyIdToken(idToken);
    const email = decoded.email?.toLowerCase();

    if (!email) {
      return res.status(400).json({ message: "Firebase email is missing." });
    }

    // Ensure email and firebaseUid are indexed in your MongoDB schema for scalability
    const user = await User.findOneAndUpdate(
      { $or: [{ firebaseUid: decoded.uid }, { email }] },
      {
        $set: {
          firebaseUid: decoded.uid,
          name: decoded.name || email.split("@")[0],
          email,
          avatar: decoded.picture || "",
          lastLoginAt: new Date(),
        },
        $setOnInsert: { credits: 100 },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    const token = getToken(user._id);
    res.cookie("token", token, getCookieOptions());

    return res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      credits: user.credits,
    });
  } catch (error) {
    console.error("Auth Error:", error);
    return res
      .status(401)
      .json({ message: "Authentication failed. Invalid or expired token." });
  }
};

export const logOut = async (req, res) => {
  res.clearCookie("token", getCookieOptions());
  return res.status(200).json({ message: "Logout successfully" });
};
