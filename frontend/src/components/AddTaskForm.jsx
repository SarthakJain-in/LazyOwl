import { useState, useEffect } from "react";
import { useAppStore } from "../store/useAppStore";
import { Plus, X } from "lucide-react";

export default function AddTaskForm() {
  const { addTask, roadmaps, fetchRoadmaps, modules, fetchModules } =
    useAppStore();
  const [isExpanded, setIsExpanded] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    durationMinutes: "",
    roadmapId: "",
    selectedModule: "", // Can be an existing moduleId, or "__NEW_MODULE__"
    customModuleName: "", // Filled if selectedModule === "__NEW_MODULE__"
  });

  // Make sure we have the roadmaps and modules fully loaded in memory
  useEffect(() => {
    if (roadmaps.length === 0) fetchRoadmaps();
    if (modules.length === 0) fetchModules();
  }, [roadmaps.length, fetchRoadmaps, modules.length, fetchModules]);

  // When the form opens, default to the first roadmap in the list
  useEffect(() => {
    if (isExpanded && roadmaps.length > 0 && !formData.roadmapId) {
      setFormData((prev) => ({ ...prev, roadmapId: roadmaps[0]._id }));
    }
  }, [isExpanded, roadmaps]);

  // Dynamically filter modules that belong to the currently selected roadmap
  const currentRoadmapModules = modules.filter(
    (m) => m.roadmapId === formData.roadmapId,
  );

  // Automatically update the selected module dropdown default whenever selected roadmapId changes
  useEffect(() => {
    if (formData.roadmapId) {
      const roadmapMods = modules.filter(
        (m) => m.roadmapId === formData.roadmapId,
      );
      if (roadmapMods.length > 0) {
        setFormData((prev) => ({
          ...prev,
          selectedModule: roadmapMods[0]._id,
          customModuleName: "",
        }));
      } else {
        setFormData((prev) => ({
          ...prev,
          selectedModule: "__NEW_MODULE__",
          customModuleName: "",
        }));
      }
    }
  }, [formData.roadmapId, modules]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const isNew = formData.selectedModule === "__NEW_MODULE__";
    const moduleVal = isNew
      ? formData.customModuleName.trim()
      : formData.selectedModule;

    if (
      !formData.title ||
      !moduleVal ||
      !formData.durationMinutes ||
      !formData.roadmapId
    )
      return;

    const payload = {
      roadmapId: formData.roadmapId,
      title: formData.title,
      durationMinutes: Number(formData.durationMinutes),
    };

    if (isNew) {
      payload.moduleName = moduleVal;
    } else {
      payload.moduleId = moduleVal;
    }

    await addTask(payload);

    // Reset and close form
    setFormData({
      title: "",
      durationMinutes: "",
      roadmapId: roadmaps[0]?._id || "",
      selectedModule: "",
      customModuleName: "",
    });
    setIsExpanded(false);
  };

  if (!isExpanded) {
    return (
      <button
        onClick={() => setIsExpanded(true)}
        className="w-full flex items-center justify-center gap-2 py-3 mb-4 rounded-xl border border-dashed border-forge-border text-forge-textSecondary hover:text-forge-accent hover:border-forge-accent hover:bg-forge-accent/5 transition-all font-medium shadow-sm cursor-pointer"
        aria-label="Add new task"
      >
        <Plus size={20} /> Add New Task
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-6 p-4 bg-forge-bg rounded-xl border border-forge-border shadow-inner space-y-3 animate-in fade-in slide-in-from-top-2 duration-200"
    >
      <div className="flex justify-between items-center mb-1">
        <h4 className="text-sm font-bold text-forge-textPrimary uppercase tracking-wider">
          New Task
        </h4>
        <button
          type="button"
          onClick={() => setIsExpanded(false)}
          className="text-forge-textSecondary hover:text-red-500 transition-colors cursor-pointer"
          aria-label="Cancel task creation"
        >
          <X size={18} />
        </button>
      </div>

      {/* Roadmap Dropdown */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-bold text-forge-textSecondary uppercase tracking-wider">
          Journey / Roadmap
        </label>
        <select
          className="w-full p-2.5 bg-forge-surface border border-forge-border rounded-lg text-forge-textPrimary focus:outline-none focus:border-forge-accent text-sm transition-colors cursor-pointer"
          value={formData.roadmapId}
          onChange={(e) =>
            setFormData({ ...formData, roadmapId: e.target.value })
          }
        >
          {roadmaps.length === 0 ? (
            <option value="" disabled>
              No Roadmaps found. Create one first!
            </option>
          ) : (
            roadmaps.map((rm) => (
              <option key={rm._id} value={rm._id}>
                {rm.title}
              </option>
            ))
          )}
        </select>
      </div>

      {/* Task Title */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-bold text-forge-textSecondary uppercase tracking-wider">
          Task Title
        </label>
        <input
          type="text"
          placeholder="e.g., Build Auth Middleware"
          className="w-full p-2.5 bg-forge-surface border border-forge-border rounded-lg text-forge-textPrimary focus:outline-none focus:border-forge-accent text-sm transition-colors"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          autoFocus
          required
        />
      </div>

      {/* Module Dropdown / Custom Field */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-forge-textSecondary uppercase tracking-wider">
            Module
          </label>
          <select
            className="w-full p-2.5 bg-forge-surface border border-forge-border rounded-lg text-forge-textPrimary focus:outline-none focus:border-forge-accent text-sm transition-colors cursor-pointer"
            value={formData.selectedModule}
            onChange={(e) =>
              setFormData({ ...formData, selectedModule: e.target.value })
            }
          >
            {currentRoadmapModules.map((mod) => (
              <option key={mod._id} value={mod._id}>
                {mod.title}
              </option>
            ))}
            <option value="__NEW_MODULE__">New Module...</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-forge-textSecondary uppercase tracking-wider">
            Duration (Minutes)
          </label>
          <input
            type="number"
            placeholder="Mins (e.g., 30)"
            className="w-full p-2.5 bg-forge-surface border border-forge-border rounded-lg text-forge-textPrimary focus:outline-none focus:border-forge-accent text-sm transition-colors"
            value={formData.durationMinutes}
            onChange={(e) =>
              setFormData({ ...formData, durationMinutes: e.target.value })
            }
            required
          />
        </div>
      </div>

      {/* Custom Module Input (Slides open only when Create New is chosen) */}
      {formData.selectedModule === "__NEW_MODULE__" && (
        <div className="flex flex-col gap-1 animate-in fade-in slide-in-from-top-1 duration-200">
          <label className="text-xs font-bold text-forge-textSecondary uppercase tracking-wider">
            New Module Name
          </label>
          <input
            type="text"
            placeholder="e.g., Express.js"
            className="w-full p-2.5 bg-forge-surface border border-forge-border rounded-lg text-forge-textPrimary focus:outline-none focus:border-forge-accent text-sm transition-colors"
            value={formData.customModuleName}
            onChange={(e) =>
              setFormData({ ...formData, customModuleName: e.target.value })
            }
            required
          />
        </div>
      )}

      <button
        type="submit"
        className="w-full py-2.5 bg-forge-accent text-white rounded-lg font-semibold hover:bg-forge-accentHover transition-colors mt-2 cursor-pointer shadow-sm"
        disabled={!formData.roadmapId}
      >
        Save Task
      </button>
    </form>
  );
}
