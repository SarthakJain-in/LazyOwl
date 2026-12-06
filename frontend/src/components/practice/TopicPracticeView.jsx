import { useState, useEffect } from "react";
import {
  Play,
  Flag,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { practiceQuestionService } from "../../services/practiceQuestionService";
import QuestionCardRenderer from "./QuestionCardRenderer";
import { QUESTION_TYPE_META, TYPE_LABEL_MAP } from "./questionMeta";

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function sortWeakestFirst(arr) {
  return [...arr].sort((a, b) => {
    if (Boolean(a.needsReview) !== Boolean(b.needsReview)) {
      return a.needsReview ? -1 : 1;
    }
    const accA = a.timesPracticed > 0 ? a.timesCorrect / a.timesPracticed : -1;
    const accB = b.timesPracticed > 0 ? b.timesCorrect / b.timesPracticed : -1;
    if (accA !== accB) return accA - accB;

    const timeA = a.lastPracticedAt ? new Date(a.lastPracticedAt).getTime() : 0;
    const timeB = b.lastPracticedAt ? new Date(b.lastPracticedAt).getTime() : 0;
    return timeA - timeB;
  });
}

export default function TopicPracticeView({ topics, onRefreshTopics }) {
  const [topicId, setTopicId] = useState("");
  const [selectedDifficulties, setSelectedDifficulties] = useState([]);
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [onlyNeedsReview, setOnlyNeedsReview] = useState(false);
  const [orderMode, setOrderMode] = useState("weakest"); // weakest | shuffle | newest

  const [sessionQuestions, setSessionQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedMap, setCompletedMap] = useState({}); // { [id]: isCorrect }
  const [phase, setPhase] = useState("setup"); // setup | active | summary
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const toggleType = (key) => {
    setSelectedTypes((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleDifficulty = (level) => {
    setSelectedDifficulties((prev) =>
      prev.includes(level) ? prev.filter((d) => d !== level) : [...prev, level]
    );
  };

  // Keyboard navigation: Left / Right arrows
  useEffect(() => {
    if (phase !== "active") return;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        e.target?.isContentEditable
      ) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (currentIndex + 1 >= sessionQuestions.length) {
          setPhase("summary");
        } else {
          setCurrentIndex((i) => i + 1);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, currentIndex, sessionQuestions.length]);

  const applyOrdering = (list) => {
    if (orderMode === "shuffle") return shuffleArray(list);
    if (orderMode === "weakest") return sortWeakestFirst(list);
    return list;
  };

  const startPractice = async (customList = null) => {
    setError("");
    if (customList) {
      setSessionQuestions(applyOrdering(customList));
      setCurrentIndex(0);
      setCompletedMap({});
      setPhase("active");
      return;
    }

    setLoading(true);
    try {
      const fetched = await practiceQuestionService.getQuestions({
        topicId: topicId || undefined,
        needsReview: onlyNeedsReview ? true : undefined,
      });

      const filtered = fetched.filter((q) => {
        const typeOk =
          selectedTypes.length === 0 || selectedTypes.includes(q.type);
        const diffOk =
          selectedDifficulties.length === 0 ||
          selectedDifficulties.includes(q.difficulty || "medium");
        return typeOk && diffOk;
      });

      if (!filtered.length) {
        setError("No questions found for this selection.");
        return;
      }

      setSessionQuestions(applyOrdering(filtered));
      setCurrentIndex(0);
      setCompletedMap({});
      setPhase("active");
    } catch (err) {
      setError(err.message || "Failed to load practice questions");
    } finally {
      setLoading(false);
    }
  };

  const handleCardComplete = async (isCorrect) => {
    const currentQ = sessionQuestions[currentIndex];
    setCompletedMap((prev) => ({ ...prev, [currentQ._id]: isCorrect }));
    try {
      await practiceQuestionService.recordAttempt(currentQ._id, { isCorrect });
      onRefreshTopics?.();
    } catch {
      // Non-blocking stats update
    }
  };

  const answeredEntries = Object.entries(completedMap);
  const correctCount = answeredEntries.filter(([, ok]) => ok).length;
  const totalAnswered = answeredEntries.length;
  const missedIds = answeredEntries
    .filter(([, ok]) => !ok)
    .map(([id]) => id);

  if (phase === "setup") {
    return (
      <div className="max-w-2xl bg-forge-surface border border-forge-border rounded-xl p-6 shadow-brand space-y-5">
        <div>
          <h2 className="text-lg font-bold text-forge-textPrimary">
            Topic Focus Practice
          </h2>
        </div>

        {error && (
          <div className="text-sm text-forge-danger bg-forge-danger/10 border border-forge-danger/20 rounded-xl px-4 py-2.5">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-1.5">
            Topic
          </label>
          <select
            value={topicId}
            onChange={(e) => setTopicId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg bg-forge-bg border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
          >
            <option value="">All Topics</option>
            {topics.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name} ({t.questionCount || 0})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-2">
            Difficulty (leave empty for all)
          </label>
          <div className="flex flex-wrap gap-2">
            {["easy", "medium", "hard"].map((level) => {
              const active = selectedDifficulties.includes(level);
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => toggleDifficulty(level)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border transition-colors cursor-pointer ${
                    active
                      ? "bg-forge-accent/15 text-forge-accent border-forge-accent"
                      : "bg-forge-bg text-forge-textSecondary border-forge-border hover:text-forge-textPrimary"
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-2">
            Question Types (leave empty for all)
          </label>
          <div className="flex flex-wrap gap-2">
            {QUESTION_TYPE_META.map((item) => {
              const active = selectedTypes.includes(item.key);
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleType(item.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-forge-accent/15 text-forge-accent border-forge-accent"
                      : "bg-forge-bg text-forge-textSecondary border-forge-border hover:text-forge-textPrimary"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-2">
            Question Order
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "weakest", label: "Weakest First" },
              { id: "shuffle", label: "Shuffle" },
              { id: "newest", label: "Newest First" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOrderMode(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  orderMode === opt.id
                    ? "bg-forge-accent/15 text-forge-accent border-forge-accent"
                    : "bg-forge-bg text-forge-textSecondary border-forge-border hover:text-forge-textPrimary"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setOnlyNeedsReview((v) => !v)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              onlyNeedsReview
                ? "bg-amber-500/15 text-amber-500 border-amber-500/30"
                : "bg-forge-bg text-forge-textSecondary border-forge-border"
            }`}
          >
            <Flag size={14} /> Needs Review Only
          </button>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => startPractice()}
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold bg-forge-accent text-white hover:bg-forge-accentHover disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Play size={16} />
          )}
          Start Practice
        </button>
      </div>
    );
  }

  if (phase === "summary") {
    const missedQuestions = sessionQuestions.filter((q) =>
      missedIds.includes(q._id)
    );
    const pct =
      totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;

    return (
      <div className="max-w-xl mx-auto bg-forge-surface border border-forge-border rounded-xl p-8 text-center shadow-brand space-y-5">
        <CheckCircle2 size={40} className="mx-auto text-forge-success" />
        <div>
          <h2 className="text-xl font-extrabold text-forge-textPrimary">
            Practice Session Complete!
          </h2>
          <p className="text-sm text-forge-textSecondary mt-1">
            You got{" "}
            <span className="font-bold text-forge-textPrimary">
              {correctCount} / {totalAnswered}
            </span>{" "}
            ({pct}%) right across {sessionQuestions.length} question(s).
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {missedQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => startPractice(missedQuestions)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/30 hover:bg-amber-500/25 cursor-pointer"
            >
              <RotateCcw size={15} /> Retry Missed ({missedQuestions.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setPhase("setup")}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-forge-accent text-white hover:bg-forge-accentHover cursor-pointer"
          >
            Back to Setup
          </button>
        </div>
      </div>
    );
  }

  const currentQ = sessionQuestions[currentIndex];
  const progressPct = ((currentIndex + 1) / sessionQuestions.length) * 100;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Progress HUD */}
      <div className="bg-forge-surface border border-forge-border rounded-xl p-4 shadow-brand space-y-2.5">
        <div className="flex items-center justify-between text-xs font-semibold text-forge-textSecondary">
          <span>
            Question {currentIndex + 1} of {sessionQuestions.length}
          </span>
          <span>
            Score: {correctCount} / {totalAnswered}
          </span>
          <button
            type="button"
            onClick={() => setPhase("summary")}
            className="text-forge-textSecondary hover:text-forge-danger cursor-pointer"
          >
            End Session
          </button>
        </div>
        <div className="h-2 bg-forge-bg rounded-full overflow-hidden">
          <div
            className="h-full bg-forge-accent transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Active Question Card */}
      <div className="bg-forge-surface border border-forge-border rounded-xl p-6 shadow-brand space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          {currentQ.topicId && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-forge-bg border border-forge-border text-forge-textPrimary">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: currentQ.topicId.color || "#4361EE" }}
              />
              {currentQ.topicId.name}
            </span>
          )}
          <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-forge-accent/10 text-forge-accent">
            {TYPE_LABEL_MAP[currentQ.type] || currentQ.type}
          </span>
          <span className="px-2 py-0.5 rounded-lg text-xs font-semibold capitalize bg-forge-bg text-forge-textSecondary border border-forge-border">
            {currentQ.difficulty || "medium"}
          </span>
        </div>

        <QuestionCardRenderer
          key={currentQ._id}
          question={currentQ}
          mode="practice"
          onComplete={handleCardComplete}
        />

        <div className="flex items-center justify-between pt-3 border-t border-forge-border gap-3">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => i - 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-forge-bg border border-forge-border text-forge-textPrimary disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft size={16} /> Previous
          </button>

          <span className="hidden sm:inline text-[11px] text-forge-textSecondary">
            ← / → Navigate • Space Flip • 1–4 MCQ
          </span>

          <button
            type="button"
            onClick={() => {
              if (currentIndex + 1 >= sessionQuestions.length) {
                setPhase("summary");
              } else {
                setCurrentIndex((i) => i + 1);
              }
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-semibold bg-forge-accent text-white hover:bg-forge-accentHover cursor-pointer"
          >
            {currentIndex + 1 >= sessionQuestions.length
              ? "Finish Session"
              : "Next"}
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
