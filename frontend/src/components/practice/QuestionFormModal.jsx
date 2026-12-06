import { useState, useEffect } from "react";
import { X, Plus, Trash2, ArrowUp, ArrowDown, AlertCircle } from "lucide-react";
import { QUESTION_TYPE_META } from "./questionMeta";

function getDefaultData(type) {
  switch (type) {
    case "flashcard":
      return { front: "", back: "", hint: "" };
    case "mcq":
      return {
        multiSelect: false,
        options: [
          { text: "", isCorrect: true },
          { text: "", isCorrect: false },
        ],
      };
    case "short":
      return { sampleAnswer: "", keyPoints: [""] };
    case "pairs":
      return {
        pairs: [
          { left: "", right: "" },
          { left: "", right: "" },
        ],
      };
    case "sequence":
      return { items: ["", ""] };
    case "blank":
      return { template: "", answers: [""] };
    default:
      return {};
  }
}

export default function QuestionFormModal({
  isOpen,
  onClose,
  onSave,
  topics,
  defaultTopicId,
  editingQuestion,
}) {
  const [topicId, setTopicId] = useState("");
  const [type, setType] = useState("flashcard");
  const [difficulty, setDifficulty] = useState("medium");
  const [prompt, setPrompt] = useState("");
  const [explanation, setExplanation] = useState("");
  const [data, setData] = useState(() => getDefaultData("flashcard"));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    if (editingQuestion) {
      setTopicId(editingQuestion.topicId?._id || editingQuestion.topicId || "");
      setType(editingQuestion.type);
      setDifficulty(editingQuestion.difficulty || "medium");
      setPrompt(editingQuestion.prompt || "");
      setExplanation(editingQuestion.explanation || "");
      setData(
        editingQuestion.data
          ? JSON.parse(JSON.stringify(editingQuestion.data))
          : getDefaultData(editingQuestion.type)
      );
    } else {
      setTopicId(defaultTopicId || topics[0]?._id || "");
      setType("flashcard");
      setDifficulty("medium");
      setPrompt("");
      setExplanation("");
      setData(getDefaultData("flashcard"));
    }
  }, [isOpen, editingQuestion, defaultTopicId, topics]);

  if (!isOpen) return null;

  const handleTypeChange = (nextType) => {
    setType(nextType);
    setData(getDefaultData(nextType));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!topicId) {
      setError("Please select a topic.");
      return;
    }
    if (!prompt.trim()) {
      setError("Question prompt is required.");
      return;
    }

    // Clean up array fields before sending
    let cleanedData = data;
    if (type === "short") {
      cleanedData = {
        ...data,
        keyPoints: (data.keyPoints || []).map((k) => k.trim()).filter(Boolean),
      };
    } else if (type === "blank") {
      cleanedData = {
        ...data,
        answers: (data.answers || []).map((a) => a.trim()).filter(Boolean),
      };
    } else if (type === "sequence") {
      cleanedData = {
        items: (data.items || []).map((i) => i.trim()).filter(Boolean),
      };
    }

    setSaving(true);
    try {
      await onSave(
        {
          topicId,
          type,
          difficulty,
          prompt: prompt.trim(),
          explanation: explanation.trim(),
          data: cleanedData,
        },
        editingQuestion?._id
      );
      onClose();
    } catch (err) {
      setError(err.message || "Failed to save question");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-forge-surface border border-forge-border rounded-2xl shadow-brand w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-forge-border">
          <h3 className="text-lg font-bold text-forge-textPrimary">
            {editingQuestion ? "Edit Question" : "Add Prep Question"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-forge-textSecondary hover:bg-forge-surfaceHover hover:text-forge-textPrimary cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {error && (
            <div className="flex items-center gap-2 text-sm text-forge-danger bg-forge-danger/10 border border-forge-danger/20 rounded-xl px-4 py-3">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Topic & Difficulty */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-1.5">
                Topic
              </label>
              <select
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-forge-bg border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
              >
                <option value="">Select topic...</option>
                {topics.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-1.5">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-forge-bg border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          {/* Question Type Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-2">
              Question Type
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {QUESTION_TYPE_META.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleTypeChange(item.key)}
                  className={`px-2.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    type === item.key
                      ? "bg-forge-accent text-white border-forge-accent"
                      : "bg-forge-bg text-forge-textSecondary border-forge-border hover:text-forge-textPrimary"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Prompt */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-1.5">
              Question / Prompt
            </label>
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Explain how React's useEffect cleanup works"
              className="w-full px-3.5 py-2.5 rounded-xl bg-forge-bg border border-forge-border text-sm text-forge-textPrimary placeholder:text-forge-textSecondary focus:outline-none focus:border-forge-accent"
            />
          </div>

          {/* Dynamic Type Fields */}
          {type === "flashcard" && (
            <div className="space-y-3 bg-forge-bg/60 border border-forge-border rounded-xl p-4">
              <div>
                <label className="block text-xs font-semibold text-forge-textSecondary mb-1">
                  Front (Cue / Question)
                </label>
                <textarea
                  rows={2}
                  value={data.front || ""}
                  onChange={(e) => setData({ ...data, front: e.target.value })}
                  placeholder="What triggers a useEffect cleanup?"
                  className="w-full px-3 py-2 rounded-lg bg-forge-surface border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-forge-textSecondary mb-1">
                  Back (Answer)
                </label>
                <textarea
                  rows={3}
                  value={data.back || ""}
                  onChange={(e) => setData({ ...data, back: e.target.value })}
                  placeholder="Runs before the component unmounts and before re-running the effect."
                  className="w-full px-3 py-2 rounded-lg bg-forge-surface border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-forge-textSecondary mb-1">
                  Hint (Optional)
                </label>
                <input
                  type="text"
                  value={data.hint || ""}
                  onChange={(e) => setData({ ...data, hint: e.target.value })}
                  placeholder="Think about unmount + dependency changes"
                  className="w-full px-3 py-2 rounded-lg bg-forge-surface border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
                />
              </div>
            </div>
          )}

          {type === "mcq" && (
            <div className="space-y-3 bg-forge-bg/60 border border-forge-border rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-forge-textSecondary">
                  Options (check correct answer{data.multiSelect ? "s" : ""})
                </span>
                <label className="inline-flex items-center gap-2 text-xs text-forge-textPrimary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(data.multiSelect)}
                    onChange={(e) =>
                      setData({ ...data, multiSelect: e.target.checked })
                    }
                    className="accent-forge-accent"
                  />
                  Allow multiple correct
                </label>
              </div>
              {(data.options || []).map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type={data.multiSelect ? "checkbox" : "radio"}
                    name="mcq-correct"
                    checked={Boolean(opt.isCorrect)}
                    onChange={() => {
                      const next = data.options.map((o, i) => {
                        if (data.multiSelect) {
                          return i === idx ? { ...o, isCorrect: !o.isCorrect } : o;
                        }
                        return { ...o, isCorrect: i === idx };
                      });
                      setData({ ...data, options: next });
                    }}
                    className="accent-forge-success cursor-pointer"
                    title="Mark as correct"
                  />
                  <input
                    type="text"
                    value={opt.text}
                    onChange={(e) => {
                      const next = data.options.map((o, i) =>
                        i === idx ? { ...o, text: e.target.value } : o
                      );
                      setData({ ...data, options: next });
                    }}
                    placeholder={`Option ${idx + 1}`}
                    className="flex-1 px-3 py-2 rounded-lg bg-forge-surface border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
                  />
                  {data.options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = data.options.filter((_, i) => i !== idx);
                        setData({ ...data, options: next });
                      }}
                      className="p-1.5 text-forge-textSecondary hover:text-forge-danger cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    options: [...(data.options || []), { text: "", isCorrect: false }],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-forge-accent hover:underline cursor-pointer"
              >
                <Plus size={14} /> Add Option
              </button>
            </div>
          )}

          {type === "short" && (
            <div className="space-y-3 bg-forge-bg/60 border border-forge-border rounded-xl p-4">
              <div>
                <label className="block text-xs font-semibold text-forge-textSecondary mb-1">
                  Ideal / Sample Answer
                </label>
                <textarea
                  rows={3}
                  value={data.sampleAnswer || ""}
                  onChange={(e) =>
                    setData({ ...data, sampleAnswer: e.target.value })
                  }
                  placeholder="Write the ideal answer you want to compare against..."
                  className="w-full px-3 py-2 rounded-lg bg-forge-surface border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-forge-textSecondary">
                  Key Points Checklist (Optional)
                </label>
                {(data.keyPoints || []).map((kp, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={kp}
                      onChange={(e) => {
                        const next = data.keyPoints.map((item, i) =>
                          i === idx ? e.target.value : item
                        );
                        setData({ ...data, keyPoints: next });
                      }}
                      placeholder={`Key point ${idx + 1}`}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-forge-surface border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = data.keyPoints.filter((_, i) => i !== idx);
                        setData({ ...data, keyPoints: next });
                      }}
                      className="p-1.5 text-forge-textSecondary hover:text-forge-danger cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setData({
                      ...data,
                      keyPoints: [...(data.keyPoints || []), ""],
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-forge-accent hover:underline cursor-pointer"
                >
                  <Plus size={14} /> Add Key Point
                </button>
              </div>
            </div>
          )}

          {type === "pairs" && (
            <div className="space-y-3 bg-forge-bg/60 border border-forge-border rounded-xl p-4">
              <span className="block text-xs font-semibold text-forge-textSecondary">
                Pairs (Right side will be shuffled during practice)
              </span>
              {(data.pairs || []).map((pair, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                  <input
                    type="text"
                    value={pair.left}
                    onChange={(e) => {
                      const next = data.pairs.map((p, i) =>
                        i === idx ? { ...p, left: e.target.value } : p
                      );
                      setData({ ...data, pairs: next });
                    }}
                    placeholder="Left (e.g. 401)"
                    className="px-3 py-2 rounded-lg bg-forge-surface border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
                  />
                  <input
                    type="text"
                    value={pair.right}
                    onChange={(e) => {
                      const next = data.pairs.map((p, i) =>
                        i === idx ? { ...p, right: e.target.value } : p
                      );
                      setData({ ...data, pairs: next });
                    }}
                    placeholder="Right (e.g. Unauthorized)"
                    className="px-3 py-2 rounded-lg bg-forge-surface border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
                  />
                  {data.pairs.length > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        setData({
                          ...data,
                          pairs: data.pairs.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1.5 text-forge-textSecondary hover:text-forge-danger cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    pairs: [...(data.pairs || []), { left: "", right: "" }],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-forge-accent hover:underline cursor-pointer"
              >
                <Plus size={14} /> Add Pair
              </button>
            </div>
          )}

          {type === "sequence" && (
            <div className="space-y-3 bg-forge-bg/60 border border-forge-border rounded-xl p-4">
              <span className="block text-xs font-semibold text-forge-textSecondary">
                Steps / Code Lines in Correct Order (shuffled during practice)
              </span>
              {(data.items || []).map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="text-xs font-bold text-forge-textSecondary w-5 text-center">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => {
                      const next = data.items.map((v, i) =>
                        i === idx ? e.target.value : v
                      );
                      setData({ ...data, items: next });
                    }}
                    placeholder={`Step or code line ${idx + 1}`}
                    className="flex-1 px-3 py-2 rounded-lg bg-forge-surface border border-forge-border text-sm font-mono text-forge-textPrimary focus:outline-none focus:border-forge-accent"
                  />
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      const next = [...data.items];
                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                      setData({ ...data, items: next });
                    }}
                    className="p-1 text-forge-textSecondary hover:text-forge-textPrimary disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === data.items.length - 1}
                    onClick={() => {
                      const next = [...data.items];
                      [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                      setData({ ...data, items: next });
                    }}
                    className="p-1 text-forge-textSecondary hover:text-forge-textPrimary disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown size={14} />
                  </button>
                  {data.items.length > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        setData({
                          ...data,
                          items: data.items.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1 text-forge-textSecondary hover:text-forge-danger cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setData({ ...data, items: [...(data.items || []), ""] })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-forge-accent hover:underline cursor-pointer"
              >
                <Plus size={14} /> Add Step
              </button>
            </div>
          )}

          {type === "blank" && (
            <div className="space-y-3 bg-forge-bg/60 border border-forge-border rounded-xl p-4">
              <div>
                <label className="block text-xs font-semibold text-forge-textSecondary mb-1">
                  Code / Statement Template (use ___ for blanks)
                </label>
                <textarea
                  rows={3}
                  value={data.template || ""}
                  onChange={(e) => setData({ ...data, template: e.target.value })}
                  placeholder="const [count, setCount] = ___(0);"
                  className="w-full px-3 py-2 rounded-lg bg-forge-surface border border-forge-border text-sm font-mono text-forge-textPrimary focus:outline-none focus:border-forge-accent"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-forge-textSecondary">
                  Accepted Answer(s) in Order
                </label>
                {(data.answers || []).map((ans, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={ans}
                      onChange={(e) => {
                        const next = data.answers.map((a, i) =>
                          i === idx ? e.target.value : a
                        );
                        setData({ ...data, answers: next });
                      }}
                      placeholder={`Blank ${idx + 1} answer (e.g. useState)`}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-forge-surface border border-forge-border text-sm font-mono text-forge-textPrimary focus:outline-none focus:border-forge-accent"
                    />
                    {data.answers.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setData({
                            ...data,
                            answers: data.answers.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1.5 text-forge-textSecondary hover:text-forge-danger cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setData({ ...data, answers: [...(data.answers || []), ""] })
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-forge-accent hover:underline cursor-pointer"
                >
                  <Plus size={14} /> Add Blank Answer
                </button>
              </div>
            </div>
          )}

          {/* Explanation */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-1.5">
              Explanation / Notes (Optional, shown after answering)
            </label>
            <textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Why is this the right answer? Any gotchas to remember?"
              className="w-full px-3.5 py-2 rounded-xl bg-forge-bg border border-forge-border text-sm text-forge-textPrimary placeholder:text-forge-textSecondary focus:outline-none focus:border-forge-accent"
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-forge-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-forge-textSecondary hover:bg-forge-surfaceHover cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-forge-accent text-white hover:bg-forge-accentHover disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving..." : editingQuestion ? "Save Changes" : "Add Question"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
