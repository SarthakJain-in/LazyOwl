import mongoose from "mongoose";

const practiceTestResultSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PracticeQuestion",
      required: true,
    },
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PracticeTopic",
      required: true,
    },
    isCorrect: {
      type: Boolean,
      required: true,
    },
    userAnswer: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { _id: false }
);

const practiceTestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      default: "Custom Practice Test",
      trim: true,
    },
    topicIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "PracticeTopic",
      },
    ],
    questionTypes: [
      {
        type: String,
      },
    ],
    totalQuestions: {
      type: Number,
      required: true,
      min: 0,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
    },
    durationSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    results: [practiceTestResultSchema],
  },
  { timestamps: true }
);

export default mongoose.model("PracticeTest", practiceTestSchema);
