import User from "../models/userModel.js";
import { firebaseAuth } from "../config/firebaseAdmin.js";
import { getToken, getCookieOptions } from "../utils/token.js";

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

    
    if (decoded.email_verified === false) {
      return res.status(403).json({
        message:
          "Please verify your email address with Google before continuing.",
      });
    }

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
    ).lean();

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
    console.error("Auth Error:", error.message);
    return res
      .status(401)
      .json({ message: "Authentication failed. Invalid or expired token." });
  }
};

export const logOut = async (req, res) => {
  res.clearCookie("token", getCookieOptions());
  return res.status(200).json({ message: "Logout successfully" });
};
