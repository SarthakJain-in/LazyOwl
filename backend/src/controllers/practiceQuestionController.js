import PrepQuestion, { QUESTION_TYPES } from "../models/PracticeQuestion.js";
import PrepTopic from "../models/PracticeTopic.js";

/**
 * Validates question payload shape based on question type.
 * Returns an error message string if invalid, or null if valid.
 */
function validateQuestionData(type, data) {
  if (!data || typeof data !== "object") {
    return "Question data payload is required";
  }

  switch (type) {
    case "flashcard":
      if (!data.front?.trim() || !data.back?.trim()) {
        return "Flashcard requires both front and back text";
      }
      return null;

    case "mcq":
      if (!Array.isArray(data.options) || data.options.length < 2) {
        return "MCQ requires at least 2 options";
      }
      if (!data.options.some((opt) => opt.isCorrect)) {
        return "MCQ requires at least 1 correct option";
      }
      return null;

    case "short":
      if (!data.sampleAnswer?.trim()) {
        return "Short answer requires a sampleAnswer";
      }
      return null;

    case "pairs":
      if (!Array.isArray(data.pairs) || data.pairs.length < 2) {
        return "Match the pairs requires at least 2 pairs";
      }
      if (data.pairs.some((p) => !p.left?.trim() || !p.right?.trim())) {
        return "Every pair must have both left and right values";
      }
      return null;

    case "sequence":
      if (!Array.isArray(data.items) || data.items.length < 2) {
        return "Arrange in sequence requires at least 2 items";
      }
      if (data.items.some((item) => !String(item).trim())) {
        return "Sequence items cannot be empty";
      }
      return null;

    case "blank":
      if (!data.template?.trim()) {
        return "Fill in the blank requires a template";
      }
      if (!Array.isArray(data.answers) || data.answers.length < 1) {
        return "Fill in the blank requires at least 1 answer";
      }
      return null;

    default:
      return `Unsupported question type: ${type}`;
  }
}

// @desc    Get prep questions with optional filters
// @route   GET /api/prep-questions
export const getPrepQuestions = async (req, res) => {
  try {
    const { topicId, type, difficulty, needsReview, search } = req.query;
    const filter = { userId: req.user._id };

    if (topicId) filter.topicId = topicId;
    if (type && QUESTION_TYPES.includes(type)) filter.type = type;
    if (difficulty) filter.difficulty = difficulty;
    if (needsReview === "true") filter.needsReview = true;
    if (needsReview === "false") filter.needsReview = false;
    if (search?.trim()) {
      filter.prompt = { $regex: search.trim(), $options: "i" };
    }

    const questions = await PrepQuestion.find(filter)
      .populate("topicId", "name color")
      .sort({ createdAt: -1 });

    res.status(200).json(questions);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching prep questions",
      error: error.message,
    });
  }
};

// @desc    Create a new prep question
// @route   POST /api/prep-questions
export const createPrepQuestion = async (req, res) => {
  try {
    const { topicId, type, prompt, data, explanation, difficulty } = req.body;

    if (!topicId || !type || !prompt?.trim()) {
      return res
        .status(400)
        .json({ message: "topicId, type, and prompt are required" });
    }

    if (!QUESTION_TYPES.includes(type)) {
      return res.status(400).json({ message: "Invalid question type" });
    }

    const topic = await PrepTopic.findOne({
      _id: topicId,
      userId: req.user._id,
    });
    if (!topic) {
      return res.status(404).json({ message: "Prep topic not found" });
    }

    const validationError = validateQuestionData(type, data);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const question = await PrepQuestion.create({
      userId: req.user._id,
      topicId,
      type,
      prompt: prompt.trim(),
      data,
      explanation: explanation?.trim() || "",
      difficulty: difficulty || "medium",
    });

    const populated = await question.populate("topicId", "name color");
    res.status(201).json(populated);
  } catch (error) {
    res.status(400).json({
      message: "Error creating prep question",
      error: error.message,
    });
  }
};

// @desc    Update a prep question
// @route   PUT /api/prep-questions/:id
export const updatePrepQuestion = async (req, res) => {
  try {
    const question = await PrepQuestion.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!question) {
      return res.status(404).json({ message: "Prep question not found" });
    }

    const nextType = req.body.type || question.type;
    const nextData = req.body.data !== undefined ? req.body.data : question.data;

    if (!QUESTION_TYPES.includes(nextType)) {
      return res.status(400).json({ message: "Invalid question type" });
    }

    const validationError = validateQuestionData(nextType, nextData);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    if (req.body.topicId) {
      const topic = await PrepTopic.findOne({
        _id: req.body.topicId,
        userId: req.user._id,
      });
      if (!topic) {
        return res.status(404).json({ message: "Target topic not found" });
      }
      question.topicId = req.body.topicId;
    }

    question.type = nextType;
    question.data = nextData;
    if (req.body.prompt !== undefined) question.prompt = req.body.prompt.trim();
    if (req.body.explanation !== undefined)
      question.explanation = req.body.explanation.trim();
    if (req.body.difficulty !== undefined)
      question.difficulty = req.body.difficulty;
    if (req.body.needsReview !== undefined)
      question.needsReview = Boolean(req.body.needsReview);

    const updated = await question.save();
    await updated.populate("topicId", "name color");
    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({
      message: "Error updating prep question",
      error: error.message,
    });
  }
};

// @desc    Delete a prep question
// @route   DELETE /api/prep-questions/:id
export const deletePrepQuestion = async (req, res) => {
  try {
    const question = await PrepQuestion.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!question) {
      return res.status(404).json({ message: "Prep question not found" });
    }

    res.status(200).json({ message: "Prep question deleted" });
  } catch (error) {
    res.status(400).json({
      message: "Error deleting prep question",
      error: error.message,
    });
  }
};

// @desc    Record a single practice attempt and update review status
// @route   PATCH /api/prep-questions/:id/attempt
export const recordQuestionAttempt = async (req, res) => {
  try {
    const { isCorrect, needsReview } = req.body;
    const question = await PrepQuestion.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!question) {
      return res.status(404).json({ message: "Prep question not found" });
    }

    question.timesPracticed += 1;
    if (isCorrect) {
      question.timesCorrect += 1;
    }
    question.lastPracticedAt = new Date();
    question.needsReview =
      needsReview !== undefined ? Boolean(needsReview) : !Boolean(isCorrect);

    const updated = await question.save();
    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({
      message: "Error recording question attempt",
      error: error.message,
    });
  }
};

// @desc    Bulk import questions into a topic from JSON
// @route   POST /api/practice-questions/import
export const bulkImportQuestions = async (req, res) => {
  try {
    const { topicId, questions } = req.body;

    if (!topicId) {
      return res.status(400).json({ message: "topicId is required" });
    }
    if (!Array.isArray(questions) || questions.length === 0) {
      return res
        .status(400)
        .json({ message: "questions must be a non-empty array" });
    }

    const topic = await PrepTopic.findOne({
      _id: topicId,
      userId: req.user._id,
    });
    if (!topic) {
      return res.status(404).json({ message: "Practice topic not found" });
    }

    const validDocs = [];
    const errors = [];

    questions.forEach((item, index) => {
      const { type, prompt, data, explanation, difficulty } = item || {};
      if (!type || !QUESTION_TYPES.includes(type)) {
        errors.push(`Item #${index + 1}: invalid or missing type`);
        return;
      }
      if (!prompt || !String(prompt).trim()) {
        errors.push(`Item #${index + 1}: prompt is required`);
        return;
      }
      const dataError = validateQuestionData(type, data);
      if (dataError) {
        errors.push(`Item #${index + 1} (${type}): ${dataError}`);
        return;
      }

      validDocs.push({
        userId: req.user._id,
        topicId,
        type,
        prompt: String(prompt).trim(),
        data,
        explanation: explanation ? String(explanation).trim() : "",
        difficulty: ["easy", "medium", "hard"].includes(difficulty)
          ? difficulty
          : "medium",
      });
    });

    if (validDocs.length === 0) {
      return res.status(400).json({
        message: errors[0] || "No valid questions found to import",
        errors,
      });
    }

    const inserted = await PrepQuestion.insertMany(validDocs);
    res.status(201).json({
      importedCount: inserted.length,
      skippedCount: errors.length,
      errors,
    });
  } catch (error) {
    res.status(400).json({
      message: "Error importing practice questions",
      error: error.message,
    });
  }
};
