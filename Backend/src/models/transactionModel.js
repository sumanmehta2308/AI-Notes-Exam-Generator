import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    razorpayOrderId: { type: String, required: true, unique: true },
    razorpayPaymentId: { type: String, default: "" },
    amount: { type: Number, required: true },
    creditsAdded: { type: Number, required: true },
    status: {
      type: String,
      enum: ["created", "success", "failed"],
      default: "created",
      index: true,
    },
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, createdAt: -1 });
const Transaction = mongoose.model("Transaction", transactionSchema);
export default Transaction;
