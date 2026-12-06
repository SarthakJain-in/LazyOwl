import { useState, useEffect } from "react";
import { X, Layers, AlertCircle } from "lucide-react";

const TOPIC_COLORS = [
  "#4361EE",
  "#05CD99",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#EE5D50",
];

export default function TopicFormModal({
  isOpen,
  onClose,
  onSave,
  editingTopic,
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(TOPIC_COLORS[0]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    if (editingTopic) {
      setName(editingTopic.name || "");
      setDescription(editingTopic.description || "");
      setColor(editingTopic.color || TOPIC_COLORS[0]);
    } else {
      setName("");
      setDescription("");
      setColor(TOPIC_COLORS[0]);
    }
  }, [isOpen, editingTopic]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setError("");
    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          description: description.trim(),
          color,
        },
        editingTopic?._id
      );
      onClose();
    } catch (err) {
      setError(err.message || "Failed to save topic");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-forge-surface w-full max-w-md rounded-xl shadow-brand border border-forge-border p-6 relative animate-in zoom-in-95 duration-200">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-forge-textSecondary hover:text-forge-danger transition-colors cursor-pointer"
        >
          <X size={20} />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-forge-accent/10 rounded-lg text-forge-accent">
            <Layers size={22} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-forge-textPrimary">
              {editingTopic ? "Edit Topic" : "New Practice Topic"}
            </h3>
            <p className="text-xs text-forge-textSecondary mt-0.5">
              Group your questions by subject or skill
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 text-xs text-forge-danger bg-forge-danger/10 border border-forge-danger/20 rounded-lg px-3 py-2">
            <AlertCircle size={14} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-forge-textPrimary mb-1.5">
              Topic Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., React, SQL, System Design..."
              autoFocus
              className="w-full p-3 bg-forge-bg border border-forge-border rounded-lg text-forge-textPrimary focus:outline-none focus:border-forge-accent transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-forge-textPrimary mb-1.5">
              Description (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Hooks, state management, rendering..."
              className="w-full p-3 bg-forge-bg border border-forge-border rounded-lg text-forge-textPrimary focus:outline-none focus:border-forge-accent transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-forge-textPrimary mb-2">
              Accent Color
            </label>
            <div className="flex items-center gap-2.5">
              {TOPIC_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                    color === c ? "scale-120 ring-2 ring-forge-textPrimary" : ""
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="w-full py-3 mt-2 bg-forge-accent text-white rounded-lg font-bold hover:bg-forge-accentHover transition-colors disabled:opacity-60 cursor-pointer shadow-sm"
          >
            {saving
              ? "Saving..."
              : editingTopic
              ? "Save Changes"
              : "Create Topic"}
          </button>
        </form>
      </div>
    </div>
  );
}
