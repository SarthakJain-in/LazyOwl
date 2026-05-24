import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { getDailyActivity } from "../controllers/activityController.js";

const router = express.Router();

// Enforce JWT token verification on all daily activity routes
router.use(protect);

router.get("/", getDailyActivity);

export default router;
