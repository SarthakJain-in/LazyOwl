import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getPrepQuestions,
  createPrepQuestion,
  updatePrepQuestion,
  deletePrepQuestion,
  recordQuestionAttempt,
  bulkImportQuestions,
} from "../controllers/practiceQuestionController.js";

const router = express.Router();

router.use(protect);

router.route("/").get(getPrepQuestions).post(createPrepQuestion);
router.post("/import", bulkImportQuestions);
router.route("/:id").put(updatePrepQuestion).delete(deletePrepQuestion);
router.patch("/:id/attempt", recordQuestionAttempt);

export default router;
