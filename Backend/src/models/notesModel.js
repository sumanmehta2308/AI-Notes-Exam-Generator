import mongoose from "mongoose";

const notesSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    contentHash: { type: String, required: true, index: true }, // SHA-256 for Deduplication
    topic: { type: String, required: true, trim: true, index: true },
    description: { type: String, default: "" },
    classLevel: { type: String, default: "" },
    examType: { type: String, default: "" },
    revisionMode: { type: Boolean, default: false },
    includeDiagrams: { type: Boolean, default: false },
    includeCharts: { type: Boolean, default: false },
    content: { type: mongoose.Schema.Types.Mixed, required: true },
    servedFromCache: { type: Boolean, default: false },

    pdfPath: { type: String, default: "" },
    pdfUrl: { type: String, default: "" },
    pdfGeneratedAt: { type: Date },
  },
  { timestamps: true }
);

notesSchema.index({ user: 1, createdAt: -1 });
notesSchema.index({ contentHash: 1, createdAt: -1 });

const Notes = mongoose.model("Notes", notesSchema);
export default Notes;
