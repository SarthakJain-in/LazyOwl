import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  generatePrepTest,
  submitPrepTest,
  getPrepTests,
  getPrepTestById,
  deletePrepTest,
} from "../controllers/practiceTestController.js";

const router = express.Router();

router.use(protect);

router.post("/generate", generatePrepTest);
router.route("/").get(getPrepTests).post(submitPrepTest);
router.route("/:id").get(getPrepTestById).delete(deletePrepTest);

export default router;
