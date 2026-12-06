import mongoose from "mongoose";

const practiceTopicSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    color: {
      type: String,
      default: "#4361EE",
    },
  },
  { timestamps: true }
);

practiceTopicSchema.index({ userId: 1, name: 1 }, { unique: true });

export default mongoose.model("PracticeTopic", practiceTopicSchema);
