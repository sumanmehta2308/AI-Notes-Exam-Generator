import Razorpay from "razorpay";
import crypto from "crypto";
import User from "../models/userModel.js";
import Transaction from "../models/transactionModel.js";

const CREDIT_MAP = {
  100: 50,
  200: 80,
  500: 300,
};

const getRazorpay = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error("Razorpay environment variables are missing.");
  }

  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

const isValidSignature = ({ orderId, paymentId, signature }) => {
  const sign = `${orderId}|${paymentId}`;
  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(sign)
    .digest("hex");

  const actualBuffer = Buffer.from(signature || "", "hex");
  const expectedBuffer = Buffer.from(expected, "hex");

  if (actualBuffer.length !== expectedBuffer.length) return false;
  return crypto.timingSafeEqual(actualBuffer, expectedBuffer);
};

export const createCreditsOrder = async (req, res) => {
  try {
    const amount = Number(req.body.amount);

    if (!CREDIT_MAP[amount]) {
      return res.status(400).json({
        success: false,
        message: "Invalid credit plan.",
      });
    }

    const order = await getRazorpay().orders.create({
      amount: amount * 100,
      currency: "INR",
      receipt: `cr_${Date.now()}`,
    });

    await Transaction.create({
      user: req.userId,
      razorpayOrderId: order.id,
      amount,
      creditsAdded: CREDIT_MAP[amount],
      status: "created",
    });

    return res.status(200).json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      creditsToAdd: CREDIT_MAP[amount],
    });
  } catch (error) {
    console.error("Create Order Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create payment order. Please try again.",
    });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Missing payment verification details.",
      });
    }

    const transaction = await Transaction.findOne({
      user: req.userId,
      razorpayOrderId: razorpay_order_id,
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found.",
      });
    }

    if (transaction.status === "success") {
      const user = await User.findById(req.userId).select("credits").lean();
      return res.status(200).json({
        success: true,
        message: "Payment already verified.",
        newBalance: user?.credits ?? 0,
      });
    }

    const valid = isValidSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!valid) {
      transaction.status = "failed";
      await transaction.save();
      return res.status(400).json({
        success: false,
        message: "Invalid signature.",
      });
    }

    const updatedTransaction = await Transaction.findOneAndUpdate(
      { _id: transaction._id, status: "created" },
      {
        $set: {
          status: "success",
          razorpayPaymentId: razorpay_payment_id,
        },
      },
      { new: true }
    );

    if (!updatedTransaction) {
      return res.status(409).json({
        success: false,
        message: "Transaction already processed.",
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      { $inc: { credits: transaction.creditsAdded } },
      { new: true, select: "credits" }
    ).lean();

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully.",
      newBalance: updatedUser.credits,
    });
  } catch (error) {
    console.error("Payment Verification Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Payment verification failed.",
    });
  }
};
export const getTransactionHistory = async (req, res) => {
  try {
    const history = await Transaction.find({
      user: req.userId,
      status: { $in: ["success", "failed"] },
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({ success: true, data: history });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
