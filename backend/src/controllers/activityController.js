import DailyActivity from "../models/DailyActivity.js";
import Task from "../models/Task.js";
import Roadmap from "../models/Roadmap.js";

// @desc    Get daily task completion activity and focus minutes for a specific month
// @route   GET /api/activity
// @access  Private
export const getDailyActivity = async (req, res) => {
  try {
    const { month } = req.query; // Expects "YYYY-MM" format

    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({ message: "Invalid month format. Please use YYYY-MM." });
    }

    const userId = req.user._id;

    // 💡 QUALITY CHECK: One-time Historical Seeding
    // If the user has zero DailyActivity records at all, scan their existing tasks
    // to build their initial history so previous completions are preserved!
    const activityCount = await DailyActivity.countDocuments({ userId });
    
    if (activityCount === 0) {
      console.log(`Auto-seeding initial activity history for user ${userId}...`);
      
      const userRoadmaps = await Roadmap.find({ userId }).select("_id");
      const roadmapIds = userRoadmaps.map((r) => r._id);
      
      const completedTasks = await Task.find({
        roadmapId: { $in: roadmapIds },
        isCompleted: true,
        completedAt: { $ne: null },
      }).select("_id completedAt");

      if (completedTasks.length > 0) {
        const groups = {};
        completedTasks.forEach((task) => {
          // Fallback to split if completedAt isn't standard
          const dateStr = new Date(task.completedAt).toISOString().split("T")[0];
          if (!groups[dateStr]) {
            groups[dateStr] = [];
          }
          groups[dateStr].push(task._id);
        });

        const bulkOps = Object.keys(groups).map((dateStr) => ({
          insertOne: {
            document: {
              userId,
              date: dateStr,
              tasks: groups[dateStr],
              focusSeconds: 0,
            },
          },
        }));

        await DailyActivity.bulkWrite(bulkOps);
        console.log(`Successfully migrated ${completedTasks.length} completed tasks into daily activity records.`);
      }
    }

    // Fetch and populate activities matching the current month (prefix YYYY-MM)
    const activities = await DailyActivity.find({
      userId,
      date: { $regex: new RegExp(`^${month}`) },
    })
      .populate({
        path: "tasks",
        select: "title durationMinutes roadmapId",
        populate: {
          path: "roadmapId",
          select: "title",
        },
      })
      .sort({ date: 1 });

    res.status(200).json(activities);
  } catch (error) {
    console.error("Error fetching daily activity:", error);
    res.status(500).json({ message: "Error fetching daily activity", error: error.message });
  }
};
