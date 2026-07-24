import User from "../models/userModel.js";

export const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select(
      "-__v -notes -firebaseUid"
    );

    if (!user) {
      return res.status(404).json({ message: "Current user not found." });
    }

    return res.status(200).json(user);
  } catch (error) {
    return res
      .status(500)
      .json({ message: `getCurrentUser error: ${error.message}` });
  }
};
