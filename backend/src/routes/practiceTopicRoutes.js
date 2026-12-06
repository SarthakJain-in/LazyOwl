import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getPrepTopics,
  createPrepTopic,
  updatePrepTopic,
  deletePrepTopic,
} from "../controllers/practiceTopicController.js";

const router = express.Router();

router.use(protect);

router.route("/").get(getPrepTopics).post(createPrepTopic);
router.route("/:id").put(updatePrepTopic).delete(deletePrepTopic);

export default router;
