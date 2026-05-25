import Task from "../models/Task.js";
import Roadmap from "../models/Roadmap.js";
import DailyActivity from "../models/DailyActivity.js";
import Module from "../models/Module.js";

// Helper function to recalculate and sync Roadmap progress
const syncRoadmapProgress = async (roadmapId) => {
  const allRoadmapTasks = await Task.find({ roadmapId });
  let progressPercentage = 0;

  if (allRoadmapTasks.length > 0) {
    const completedTasks = allRoadmapTasks.filter((t) => t.isCompleted).length;
    progressPercentage = Math.round(
      (completedTasks / allRoadmapTasks.length) * 100,
    );
  }

  await Roadmap.findByIdAndUpdate(roadmapId, {
    progress: progressPercentage,
    status:
      progressPercentage === 100 && allRoadmapTasks.length > 0
        ? "Completed"
        : "Active",
  });
};

// @desc    Get all tasks for the authenticated user's roadmaps
// @route   GET /api/tasks
export const getTasks = async (req, res) => {
  try {
    // Find all roadmaps belonging to this user, then find tasks for those roadmaps
    const userRoadmaps = await Roadmap.find({ userId: req.user._id }).select("_id");
    const roadmapIds = userRoadmaps.map((r) => r._id);
    const tasks = await Task.find({ roadmapId: { $in: roadmapIds } }).sort({ order: 1, createdAt: 1 });
    res.status(200).json(tasks);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching tasks", error: error.message });
  }
};

// @desc    Create a new task
// @route   POST /api/tasks
export const createTask = async (req, res) => {
  try {
    let { roadmapId, title, moduleId, moduleName, durationMinutes, description, order } = req.body;

    // If moduleId is not provided but moduleName is, find or create the Module dynamically
    if (!moduleId && moduleName) {
      const cleanModuleName = moduleName.trim();
      
      // Look for a case-insensitive name match under this roadmap to avoid casing duplicates
      let moduleObj = await Module.findOne({
        roadmapId,
        title: { $regex: new RegExp(`^${cleanModuleName}$`, "i") }
      });

      if (!moduleObj) {
        // Calculate sequence order for the new module
        const moduleCount = await Module.countDocuments({ roadmapId });
        moduleObj = await Module.create({
          roadmapId,
          title: cleanModuleName,
          order: moduleCount
        });
      }

      moduleId = moduleObj._id;
    }

    if (!moduleId) {
      return res.status(400).json({ message: "Either moduleId or moduleName is required" });
    }

    // Calculate sequence order dynamically to place the task at the very end of the module
    let taskOrder = order;
    if (taskOrder === undefined) {
      taskOrder = await Task.countDocuments({ moduleId });
    }

    const newTask = await Task.create({
      roadmapId,
      title,
      moduleId,
      order: taskOrder,
      durationMinutes: durationMinutes || 30,
      description: description || "",
    });

    // Recalculate roadmap progress (adding a task lowers the completion percentage)
    await syncRoadmapProgress(roadmapId);

    res.status(201).json(newTask);
  } catch (error) {
    res
      .status(400)
      .json({ message: "Error creating task", error: error.message });
  }
};

// @desc    Toggle task completion status & Update Roadmap Progress
// @route   PATCH /api/tasks/:id/status
export const updateTaskStatus = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const previousCompletedAt = task.completedAt;

    // 1. Toggle the task status
    task.isCompleted = !task.isCompleted;
    task.completedAt = task.isCompleted ? new Date() : null;
    const updatedTask = await task.save();

    // 2. Recalculate the new progress for the parent Roadmap
    await syncRoadmapProgress(task.roadmapId);

    // 3. Atomic DailyActivity Synchronisation
    const roadmap = await Roadmap.findById(task.roadmapId);
    if (roadmap) {
      const userId = roadmap.userId;

      if (task.isCompleted) {
        // completed -> add task reference to local client date
        const dateStr = req.body.localDate || new Date().toISOString().split("T")[0];
        await DailyActivity.findOneAndUpdate(
          { userId, date: dateStr },
          { $addToSet: { tasks: task._id } },
          { upsert: true, new: true }
        );
      } else if (previousCompletedAt) {
        // uncompleted -> remove task reference from completion date
        const dateStr = new Date(previousCompletedAt).toISOString().split("T")[0];
        const activity = await DailyActivity.findOneAndUpdate(
          { userId, date: dateStr },
          { $pull: { tasks: task._id } },
          { new: true }
        );

        // Delete the activity log if no tasks or focus seconds remain on that day
        if (activity && activity.tasks.length === 0 && activity.focusSeconds === 0) {
          await DailyActivity.deleteOne({ _id: activity._id });
        }
      }
    }

    res.status(200).json(updatedTask);
  } catch (error) {
    res
      .status(400)
      .json({ message: "Error updating task status", error: error.message });
  }
};

// @desc    Update a task's details (Title, Module, Duration)
// @route   PUT /api/tasks/:id
export const updateTask = async (req, res) => {
  try {
    const { title, moduleId, durationMinutes, description } = req.body;

    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      { $set: { title, moduleId, durationMinutes, description } },
      { new: true, runValidators: true },
    );

    if (!updatedTask) {
      return res.status(404).json({ message: "Task not found" });
    }

    res.status(200).json(updatedTask);
  } catch (error) {
    res
      .status(400)
      .json({ message: "Error updating task details", error: error.message });
  }
};

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
export const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const roadmapId = task.roadmapId;
    const wasCompleted = task.isCompleted;
    const completedAt = task.completedAt;

    await task.deleteOne();

    // Recalculate roadmap progress (removing a task might bump up the completion percentage)
    await syncRoadmapProgress(roadmapId);

    // If the task was completed, pull its reference from DailyActivity
    if (wasCompleted && completedAt) {
      const roadmap = await Roadmap.findById(roadmapId);
      if (roadmap) {
        const userId = roadmap.userId;
        const dateStr = new Date(completedAt).toISOString().split("T")[0];
        const activity = await DailyActivity.findOneAndUpdate(
          { userId, date: dateStr },
          { $pull: { tasks: task._id } },
          { new: true }
        );

        // Delete the activity log if no tasks or focus seconds remain on that day
        if (activity && activity.tasks.length === 0 && activity.focusSeconds === 0) {
          await DailyActivity.deleteOne({ _id: activity._id });
        }
      }
    }

    res.status(200).json({ message: "Task deleted successfully" });
  } catch (error) {
    res
      .status(400)
      .json({ message: "Error deleting task", error: error.message });
  }
};

// @desc    Calculate current daily completion streak
// @route   GET /api/tasks/streak
export const getTaskStreak = async (req, res) => {
  try {
    const todayStr = req.query.localDate || new Date().toISOString().split("T")[0];

    // Find all daily activities for this user where at least one task was completed
    const activities = await DailyActivity.find({
      userId: req.user._id,
      "tasks.0": { $exists: true }
    }).sort({ date: -1 });

    if (activities.length === 0) return res.status(200).json({ streak: 0 });

    const uniqueDates = activities.map((a) => a.date); // already sorted descending

    // Calculate yesterday relative to todayStr
    const [year, month, day] = todayStr.split("-").map(Number);
    const todayDate = new Date(year, month - 1, day);
    const yesterdayDate = new Date(todayDate);
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    
    const yesterdayStr = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, "0")}-${String(yesterdayDate.getDate()).padStart(2, "0")}`;

    // If the most recent completion is neither today nor yesterday, streak is 0
    if (uniqueDates[0] !== todayStr && uniqueDates[0] !== yesterdayStr) {
      return res.status(200).json({ streak: 0 });
    }

    let streak = 0;
    // Start counting backwards from the most recent active date that keeps the streak alive
    // (if they completed a task today, start from today; otherwise start from yesterday)
    let currentDateToCheck = uniqueDates.includes(todayStr) 
      ? new Date(todayDate) 
      : new Date(yesterdayDate);

    for (let i = 0; i < uniqueDates.length; i++) {
      const checkStr = `${currentDateToCheck.getFullYear()}-${String(currentDateToCheck.getMonth() + 1).padStart(2, "0")}-${String(currentDateToCheck.getDate()).padStart(2, "0")}`;

      if (uniqueDates.includes(checkStr)) {
        streak++;
        currentDateToCheck.setDate(currentDateToCheck.getDate() - 1);
      } else {
        break; // Chain broken
      }
    }

    res.status(200).json({ streak });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error calculating streak", error: error.message });
  }
};

// @desc    Bulk update task orders and modules
// @route   PATCH /api/tasks/reorder
export const reorderTasks = async (req, res) => {
  try {
    const { tasks } = req.body; // Array of { _id, order, moduleId }

    // Create bulk operations for MongoDB
    const bulkOps = tasks.map((task) => ({
      updateOne: {
        filter: { _id: task._id },
        update: { order: task.order, moduleId: task.moduleId },
      },
    }));

    if (bulkOps.length > 0) {
      await Task.bulkWrite(bulkOps);
    }

    res.status(200).json({ message: "Tasks reordered successfully" });
  } catch (error) {
    res
      .status(400)
      .json({ message: "Error reordering tasks", error: error.message });
  }
};
