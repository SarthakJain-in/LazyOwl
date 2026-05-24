import mongoose from "mongoose";

const dailyActivitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: String, // Format: YYYY-MM-DD (local client date string)
      required: true,
    },
    tasks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Task",
      },
    ],
    focusSeconds: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

// High-performance compound unique index to prevent duplicate records per day for any user
dailyActivitySchema.index({ userId: 1, date: 1 }, { unique: true });

export default mongoose.model("DailyActivity", dailyActivitySchema);
