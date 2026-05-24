import { useState, useEffect } from "react";
import { useAppStore } from "../store/useAppStore";
import { Link } from "react-router-dom";
import TaskList from "../components/TaskList";
import AddTaskForm from "../components/AddTaskForm";
import TaskActivityGrid from "../components/TaskActivityGrid";
import {
  Flame,
  Clock,
  Map,
  ArrowRight,
  CheckCircle2,
  Check,
} from "lucide-react";

export default function Dashboard() {
  const { user, tasks, roadmaps, streak, fetchTasks, fetchRoadmaps, fetchStreak } =
    useAppStore();

  const [isActivityExpanded, setIsActivityExpanded] = useState(false);

  useEffect(() => {
    fetchTasks();
    fetchRoadmaps();
    fetchStreak();
  }, [fetchTasks, fetchRoadmaps, fetchStreak]);

  // 1. Find the active roadmaps
  const activeRoadmaps = roadmaps.filter((r) => r.isActive);
  const activeRoadmapIds = activeRoadmaps.map((r) => r._id);

  // 2. Filter tasks so we ONLY count ones inside your active journeys
  const activeTasks = tasks.filter((task) =>
    activeRoadmapIds.includes(task.roadmapId),
  );

  // 3. Calculate Lifetime Total Hours from Focus Tracker
  let totalFocusSeconds = user?.totalFocusSeconds;
  if (isNaN(totalFocusSeconds) || !totalFocusSeconds) totalFocusSeconds = 0;
  
  const hours = Math.floor(totalFocusSeconds / 3600);
  const minutes = Math.floor((totalFocusSeconds % 3600) / 60);
  const totalTimeDisplay = `${hours}h ${minutes}m`;

  // 1. Get current date and subtract 24 hours
  const oneDayAgo = new Date();
  oneDayAgo.setDate(oneDayAgo.getDate() - 1);

  // 2. Filter tasks completed in the last 24 hours
  const recentlyCompleted = tasks
    .filter(
      (task) =>
        task.isCompleted &&
        task.completedAt &&
        new Date(task.completedAt) > oneDayAgo,
    )
    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt)); // Fresh wins first

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      
      {/* Swaps parent grid template columns to animate column width transitions smoothly */}
      <div className={`grid grid-cols-1 gap-5 items-start transition-[grid-template-columns] duration-500 ease-in-out ${isActivityExpanded ? "lg:grid-cols-[1fr_2fr]" : "lg:grid-cols-[2fr_1fr]"}`}>
        
        {/* LEFT COLUMN: Stacked Stats, Up Next & Today's Wins */}
        <div className="w-full space-y-5">
          
          {/* Stats Group (Streak & Total Time: side-by-side at 2/3 width, vertically stacked at 1/3 width) */}
          <div className={`grid gap-4 transition-all duration-500 ease-in-out ${isActivityExpanded ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
            {/* Current Streak Card */}
            <div className="bg-forge-surface p-5 rounded-xl border border-forge-border shadow-brand flex items-center gap-4 transition-all duration-500 ease-in-out">
              <div className="p-3 rounded-lg bg-orange-500/10">
                <Flame
                  className={
                    streak > 0
                      ? "text-orange-500 animate-pulse"
                      : "text-forge-textSecondary"
                  }
                  size={24}
                />
              </div>
              <div>
                <p className="text-sm font-semibold text-forge-textSecondary uppercase tracking-wider">
                  Current Streak
                </p>
                <h3 className="text-2xl font-bold text-forge-textPrimary mt-0.5">
                  {streak}
                </h3>
              </div>
            </div>

            {/* Total Focus Time Card */}
            <div className="bg-forge-surface p-5 rounded-xl border border-forge-border shadow-brand flex items-center gap-4 transition-all duration-500 ease-in-out">
              <div className="p-3 rounded-lg bg-forge-accent/10">
                <Clock className="text-forge-accent" size={24} />
              </div>
              <div>
                <p className="text-sm font-semibold text-forge-textSecondary uppercase tracking-wider">
                  Total Time
                </p>
                <h3 className="text-2xl font-bold text-forge-textPrimary mt-0.5">
                  {totalTimeDisplay}
                </h3>
              </div>
            </div>
          </div>

          {/* Bottom section: Up Next & Today's Wins stacked vertically in the Left Column */}
          <div className="flex flex-col gap-5 w-full">
            {/* Up Next Section */}
            <div className="bg-forge-surface p-6 rounded-xl border border-forge-border shadow-brand transition-all duration-500 ease-in-out w-full">
              <h3 className="text-lg font-bold text-forge-textPrimary mb-4">
                Up Next
              </h3>
              <AddTaskForm />
              <TaskList />
            </div>

            {/* Recently Completed Section (Sitting directly at the bottom of Up Next) */}
            {recentlyCompleted.length > 0 && (
              <div className="bg-forge-surface p-6 rounded-xl border border-forge-border shadow-brand transition-all duration-500 ease-in-out w-full">
                <h3 className="text-lg font-bold text-forge-textPrimary mb-4 flex items-center gap-2">
                  <CheckCircle2 size={20} className="text-forge-success" /> Today's Wins
                </h3>
                <div className="space-y-3 max-h-[350px] overflow-y-auto pr-2">
                  {recentlyCompleted.map((task) => (
                    <div
                      key={task._id}
                      className="flex items-center gap-3 p-2.5 bg-forge-success/5 border border-forge-success/20 rounded-lg opacity-90 shrink-0"
                    >
                      <div className="bg-forge-success/20 text-forge-success p-1.5 rounded-full shrink-0">
                        <Check size={12} strokeWidth={3} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-forge-textPrimary truncate line-through decoration-forge-success/30">
                          {task.title}
                        </p>
                        <p className="text-[9px] font-bold text-forge-success uppercase tracking-tighter">
                          Completed{" "}
                          {new Date(task.completedAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Productivity Map (Compact or Expanded) & Active Journeys */}
        <div className="w-full space-y-5">
          {/* Productivity Map - Anchored permanently here, updates display internally based on state */}
          <TaskActivityGrid isExpanded={isActivityExpanded} onToggleExpand={setIsActivityExpanded} />

          {/* Active Journeys */}
          <div className="bg-forge-surface p-6 rounded-xl border border-forge-border shadow-brand">
            <h3 className="text-lg font-bold text-forge-textPrimary mb-4">
              Active Journeys
            </h3>

            {activeRoadmaps.length > 0 ? (
              <div className="flex-grow flex flex-col gap-4 max-h-[450px] overflow-y-auto pr-2">
                {activeRoadmaps.map((activeRoadmap) => {
                  // ---- THE MAGIC: DYNAMIC PROGRESS CALCULATION ----
                  const roadmapTasks = tasks.filter(
                    (t) => t.roadmapId === activeRoadmap._id,
                  );
                  const roadmapCompleted = roadmapTasks.filter(
                    (t) => t.isCompleted,
                  ).length;
                  const dynamicProgress =
                    roadmapTasks.length > 0
                      ? Math.round(
                          (roadmapCompleted / roadmapTasks.length) * 100,
                        )
                      : 0;
                  // ------------------------------------------------

                  return (
                    <div
                      key={activeRoadmap._id}
                      className="flex flex-col justify-between p-4 bg-forge-bg border border-forge-border rounded-lg shadow-sm"
                    >
                      <div>
                        <div className="flex items-start gap-3 mb-4">
                          <div className="p-2 bg-forge-accent/10 rounded-lg text-forge-accent shrink-0">
                            <Map size={24} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="text-base font-bold text-forge-textPrimary leading-tight truncate">
                              {activeRoadmap.title}
                            </h4>
                            <span className="text-[9px] font-bold text-forge-accent bg-forge-accent/5 px-2 py-0.5 rounded uppercase tracking-wider mt-1.5 inline-block border border-forge-accent/20">
                              {activeRoadmap.category || "General"}
                            </span>
                          </div>
                        </div>

                        <div className="mt-4">
                          <div className="flex justify-between text-xs font-semibold mb-2">
                            <span className="text-forge-textSecondary">
                              Overall Progress
                            </span>
                            <span className="text-forge-accent">
                              {dynamicProgress}%
                            </span>
                          </div>
                          <div className="w-full bg-forge-surface border border-forge-border rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-forge-accent h-2 rounded-full transition-all duration-1000"
                              style={{ width: `${dynamicProgress}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>

                      <Link
                        to={`/dashboard/roadmaps/${activeRoadmap._id}`}
                        className="mt-4 flex items-center justify-center gap-2 w-full py-1.5 bg-forge-surface border border-forge-border rounded-lg text-xs text-forge-textPrimary font-semibold hover:border-forge-accent hover:text-forge-accent hover:bg-forge-accent/5 transition-colors"
                      >
                        View Full Roadmap <ArrowRight size={14} />
                      </Link>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-center items-center text-center border border-dashed border-forge-border rounded-xl p-6 bg-forge-bg/50">
                <div className="p-3 bg-forge-surface rounded-full mb-3 shadow-sm border border-forge-border">
                  <Map className="text-forge-textSecondary" size={32} />
                </div>
                <h3 className="font-semibold text-forge-textPrimary">
                  No Active Roadmaps
                </h3>
                <p className="text-xs text-forge-textSecondary mt-1 mb-4 max-w-xs">
                  Go to the Roadmaps tab and click the Pin icon to set your
                  focus.
                </p>
                <Link
                  to="/dashboard/roadmaps"
                  className="text-xs font-semibold text-forge-accent bg-forge-accent/10 px-3 py-1.5 rounded-xl hover:bg-forge-accent/20 transition-colors"
                >
                  Go to Roadmaps
                </Link>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
