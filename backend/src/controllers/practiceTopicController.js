import PrepTopic from "../models/PracticeTopic.js";
import PrepQuestion from "../models/PracticeQuestion.js";

// @desc    Get all prep topics with question & review counts
// @route   GET /api/prep-topics
export const getPrepTopics = async (req, res) => {
  try {
    const topics = await PrepTopic.find({ userId: req.user._id })
      .sort({ name: 1 })
      .lean();

    const stats = await PrepQuestion.aggregate([
      { $match: { userId: req.user._id } },
      {
        $group: {
          _id: "$topicId",
          questionCount: { $sum: 1 },
          needsReviewCount: {
            $sum: { $cond: [{ $eq: ["$needsReview", true] }, 1, 0] },
          },
        },
      },
    ]);

    const statsMap = new Map(
      stats.map((s) => [
        s._id.toString(),
        {
          questionCount: s.questionCount,
          needsReviewCount: s.needsReviewCount,
        },
      ])
    );

    const enrichedTopics = topics.map((topic) => {
      const counts = statsMap.get(topic._id.toString()) || {
        questionCount: 0,
        needsReviewCount: 0,
      };
      return { ...topic, ...counts };
    });

    res.status(200).json(enrichedTopics);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching prep topics", error: error.message });
  }
};

// @desc    Create a new prep topic
// @route   POST /api/prep-topics
export const createPrepTopic = async (req, res) => {
  try {
    const { name, description, color } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Topic name is required" });
    }

    const trimmedName = name.trim();
    const existing = await PrepTopic.findOne({
      userId: req.user._id,
      name: trimmedName,
    });
    if (existing) {
      return res
        .status(400)
        .json({ message: "A topic with this name already exists" });
    }

    const topic = await PrepTopic.create({
      userId: req.user._id,
      name: trimmedName,
      description: description?.trim() || "",
      color: color || "#4361EE",
    });

    res.status(201).json({
      ...topic.toObject(),
      questionCount: 0,
      needsReviewCount: 0,
    });
  } catch (error) {
    res
      .status(400)
      .json({ message: "Error creating prep topic", error: error.message });
  }
};

// @desc    Update a prep topic
// @route   PUT /api/prep-topics/:id
export const updatePrepTopic = async (req, res) => {
  try {
    const { name, description, color } = req.body;
    const topic = await PrepTopic.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!topic) {
      return res.status(404).json({ message: "Prep topic not found" });
    }

    if (name !== undefined) {
      const trimmedName = name.trim();
      if (!trimmedName) {
        return res.status(400).json({ message: "Topic name cannot be empty" });
      }
      topic.name = trimmedName;
    }
    if (description !== undefined) topic.description = description.trim();
    if (color !== undefined) topic.color = color;

    const updated = await topic.save();
    res.status(200).json(updated);
  } catch (error) {
    res
      .status(400)
      .json({ message: "Error updating prep topic", error: error.message });
  }
};

// @desc    Delete a prep topic and cascade delete its questions
// @route   DELETE /api/prep-topics/:id
export const deletePrepTopic = async (req, res) => {
  try {
    const topic = await PrepTopic.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!topic) {
      return res.status(404).json({ message: "Prep topic not found" });
    }

    await topic.deleteOne();
    await PrepQuestion.deleteMany({
      userId: req.user._id,
      topicId: topic._id,
    });

    res.status(200).json({
      message: "Topic and all its questions successfully deleted",
    });
  } catch (error) {
    res
      .status(400)
      .json({ message: "Error deleting prep topic", error: error.message });
  }
};
