import mongoose from "mongoose";
import PrepQuestion from "../models/PracticeQuestion.js";
import PrepTest from "../models/PracticeTest.js";

// @desc    Generate a custom test from stored questions across selected topics
// @route   POST /api/prep-tests/generate
export const generatePrepTest = async (req, res) => {
  try {
    const {
      topicIds = [],
      count = 10,
      types = [],
      difficulty,
      onlyNeedsReview = false,
    } = req.body;

    const matchStage = {
      userId: new mongoose.Types.ObjectId(req.user._id),
    };

    if (Array.isArray(topicIds) && topicIds.length > 0) {
      matchStage.topicId = {
        $in: topicIds.map((id) => new mongoose.Types.ObjectId(id)),
      };
    }

    const allowedTypes = Array.isArray(types)
      ? types.filter((t) => t !== "flashcard")
      : [];

    if (allowedTypes.length > 0) {
      matchStage.type = { $in: allowedTypes };
    } else {
      matchStage.type = { $ne: "flashcard" };
    }

    if (Array.isArray(difficulty) && difficulty.length > 0) {
      matchStage.difficulty = { $in: difficulty };
    } else if (typeof difficulty === "string" && difficulty) {
      matchStage.difficulty = difficulty;
    }

    if (onlyNeedsReview) {
      matchStage.needsReview = true;
    }

    const parsedCount = Math.max(1, Math.min(Number(count) || 10, 100));

    const sampled = await PrepQuestion.aggregate([
      { $match: matchStage },
      { $sample: { size: parsedCount } },
    ]);

    const populated = await PrepQuestion.populate(sampled, {
      path: "topicId",
      select: "name color",
    });

    res.status(200).json({
      totalAvailable: populated.length,
      questions: populated,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error generating prep test",
      error: error.message,
    });
  }
};

// @desc    Save a completed test attempt and update question practice stats
// @route   POST /api/prep-tests
export const submitPrepTest = async (req, res) => {
  try {
    const {
      title,
      topicIds = [],
      questionTypes = [],
      durationSeconds = 0,
      results = [],
    } = req.body;

    if (!Array.isArray(results) || results.length === 0) {
      return res
        .status(400)
        .json({ message: "Test results array is required" });
    }

    const totalQuestions = results.length;
    const score = results.filter((r) => Boolean(r.isCorrect)).length;

    const test = await PrepTest.create({
      userId: req.user._id,
      title: title?.trim() || "Custom Practice Test",
      topicIds,
      questionTypes,
      totalQuestions,
      score,
      durationSeconds,
      results,
    });

    // Update each practiced question's stats & needsReview flag
    const now = new Date();
    const bulkOps = results.map((r) => ({
      updateOne: {
        filter: { _id: r.questionId, userId: req.user._id },
        update: {
          $inc: {
            timesPracticed: 1,
            timesCorrect: r.isCorrect ? 1 : 0,
          },
          $set: {
            lastPracticedAt: now,
            needsReview: !r.isCorrect,
          },
        },
      },
    }));

    if (bulkOps.length > 0) {
      await PrepQuestion.bulkWrite(bulkOps);
    }

    const populated = await test.populate("topicIds", "name color");
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({
      message: "Error saving prep test",
      error: error.message,
    });
  }
};

// @desc    Get past prep test attempts
// @route   GET /api/prep-tests
export const getPrepTests = async (req, res) => {
  try {
    const tests = await PrepTest.find({ userId: req.user._id })
      .populate("topicIds", "name color")
      .select("-results")
      .sort({ createdAt: -1 })
      .limit(30);

    res.status(200).json(tests);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching prep tests",
      error: error.message,
    });
  }
};

// @desc    Get full details of a past prep test for review
// @route   GET /api/prep-tests/:id
export const getPrepTestById = async (req, res) => {
  try {
    const test = await PrepTest.findOne({
      _id: req.params.id,
      userId: req.user._id,
    })
      .populate("topicIds", "name color")
      .populate("results.questionId")
      .populate("results.topicId", "name color");

    if (!test) {
      return res.status(404).json({ message: "Prep test not found" });
    }

    res.status(200).json(test);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching prep test details",
      error: error.message,
    });
  }
};

// @desc    Delete a past practice test
// @route   DELETE /api/practice-tests/:id
export const deletePrepTest = async (req, res) => {
  try {
    const test = await PrepTest.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!test) {
      return res.status(404).json({ message: "Practice test not found" });
    }
    res.status(200).json({ message: "Practice test deleted" });
  } catch (error) {
    res.status(400).json({
      message: "Error deleting practice test",
      error: error.message,
    });
  }
};
