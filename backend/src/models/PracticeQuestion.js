import mongoose from "mongoose";

export const QUESTION_TYPES = [
  "flashcard",
  "mcq",
  "short",
  "pairs",
  "sequence",
  "blank",
];

const practiceQuestionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PracticeTopic",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: QUESTION_TYPES,
      required: true,
    },
    prompt: {
      type: String,
      required: true,
      trim: true,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    explanation: {
      type: String,
      default: "",
    },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },
    needsReview: {
      type: Boolean,
      default: false,
    },
    timesPracticed: {
      type: Number,
      default: 0,
      min: 0,
    },
    timesCorrect: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastPracticedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

practiceQuestionSchema.index({ userId: 1, topicId: 1, type: 1 });

export default mongoose.model("PracticeQuestion", practiceQuestionSchema);
