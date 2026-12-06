import { useState, useEffect, useCallback, useMemo } from "react";
import {
  ClipboardList,
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  History,
  Loader2,
  Eraser,
  ArrowLeft,
  Trash2,
} from "lucide-react";
import { practiceTestService } from "../../services/practiceTestService";
import ConfirmDialog from "../ConfirmDialog";
import QuestionCardRenderer from "./QuestionCardRenderer";
import { QUESTION_TYPE_META, TYPE_LABEL_MAP } from "./questionMeta";

const TEST_QUESTION_TYPES = QUESTION_TYPE_META.filter(
  (t) => t.key !== "flashcard"
);

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function TestGeneratorView({
  topics,
  onRefreshTopics,
  onTestActiveChange,
}) {
  const [phase, setPhase] = useState("config"); // config | active | results

  // Config state
  const [title, setTitle] = useState("Custom Practice Test");
  const [selectedTopicIds, setSelectedTopicIds] = useState([]);
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [selectedDifficulties, setSelectedDifficulties] = useState([]);
  const [count, setCount] = useState(10);
  const [onlyNeedsReview, setOnlyNeedsReview] = useState(false);
  const [timerMinutes, setTimerMinutes] = useState(0); // 0 = untimed

  // Active test state
  const [questions, setQuestions] = useState([]);
  const [activeTypeTab, setActiveTypeTab] = useState("all");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({}); // { [questionId]: { isCorrect, userAnswer } }
  const [markedIds, setMarkedIds] = useState([]); // question IDs marked for review
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  // Results & History state
  const [completedTest, setCompletedTest] = useState(null);
  const [pastTests, setPastTests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    try {
      const data = await practiceTestService.getTests();
      setPastTests(data);
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    onTestActiveChange?.(phase === "active" || phase === "results");
    return () => onTestActiveChange?.(false);
  }, [phase, onTestActiveChange]);

  const submitCurrentTest = useCallback(async () => {
    setLoading(true);
    try {
      const results = questions.map((q) => {
        const ans = answers[q._id];
        return {
          questionId: q._id,
          topicId: q.topicId?._id || q.topicId,
          isCorrect: Boolean(ans?.isCorrect),
          userAnswer: ans?.userAnswer ?? null,
        };
      });

      const saved = await practiceTestService.submitTest({
        title,
        topicIds: [
          ...new Set(
            questions.map((q) => q.topicId?._id || q.topicId).filter(Boolean)
          ),
        ],
        questionTypes: selectedTypes,
        durationSeconds: elapsedSeconds,
        results,
      });

      const full = await practiceTestService.getTestById(saved._id);
      setCompletedTest(full);
      setPhase("results");
      onRefreshTopics?.();
      loadHistory();
    } catch (err) {
      setError(err.message || "Failed to submit test");
    } finally {
      setLoading(false);
    }
  }, [
    questions,
    answers,
    title,
    selectedTypes,
    elapsedSeconds,
    onRefreshTopics,
    loadHistory,
  ]);

  // Countdown + elapsed timer during active test
  useEffect(() => {
    if (phase !== "active") return;
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
      if (secondsLeft !== null) {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            submitCurrentTest();
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, secondsLeft, submitCurrentTest]);

  // Group questions by type for section tabs in active test
  const typeSections = useMemo(() => {
    const counts = {};
    questions.forEach((q) => {
      counts[q.type] = (counts[q.type] || 0) + 1;
    });
    return QUESTION_TYPE_META.filter((t) => counts[t.key] > 0).map((t) => ({
      ...t,
      count: counts[t.key],
    }));
  }, [questions]);

  const visibleIndices = useMemo(() => {
    if (activeTypeTab === "all") {
      return questions.map((_, idx) => idx);
    }
    return questions
      .map((q, idx) => (q.type === activeTypeTab ? idx : -1))
      .filter((idx) => idx !== -1);
  }, [questions, activeTypeTab]);

  const toggleTopic = (id) => {
    setSelectedTopicIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleType = (key) => {
    setSelectedTypes((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]
    );
  };

  const toggleDifficulty = (level) => {
    setSelectedDifficulties((prev) =>
      prev.includes(level) ? prev.filter((d) => d !== level) : [...prev, level]
    );
  };

  const handleGenerate = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await practiceTestService.generateTest({
        topicIds: selectedTopicIds,
        count,
        types: selectedTypes,
        difficulty:
          selectedDifficulties.length > 0 ? selectedDifficulties : undefined,
        onlyNeedsReview,
      });
      if (!res.questions || res.questions.length === 0) {
        setError("No questions matched your test criteria.");
        return;
      }
      // Sort questions by type order so sections are naturally grouped
      const typeOrder = QUESTION_TYPE_META.map((t) => t.key);
      const sorted = [...res.questions].sort(
        (a, b) => typeOrder.indexOf(a.type) - typeOrder.indexOf(b.type)
      );
      setQuestions(sorted);
      setActiveTypeTab("all");
      setCurrentIdx(0);
      setAnswers({});
      setMarkedIds([]);
      setElapsedSeconds(0);
      setSecondsLeft(timerMinutes > 0 ? timerMinutes * 60 : null);
      setPhase("active");
    } catch (err) {
      setError(err.message || "Failed to generate test");
    } finally {
      setLoading(false);
    }
  };

  const handleViewPastTest = async (id) => {
    setLoading(true);
    try {
      const full = await practiceTestService.getTestById(id);
      setCompletedTest(full);
      setPhase("results");
    } catch (err) {
      setError(err.message || "Failed to load test details");
    } finally {
      setLoading(false);
    }
  };

  const handleRetryMissed = () => {
    if (!completedTest?.results) return;
    const missedQuestions = completedTest.results
      .filter((r) => !r.isCorrect && r.questionId)
      .map((r) => ({
        ...r.questionId,
        topicId: r.topicId || r.questionId.topicId,
      }));
    if (!missedQuestions.length) return;
    setQuestions(missedQuestions);
    setActiveTypeTab("all");
    setCurrentIdx(0);
    setAnswers({});
    setMarkedIds([]);
    setElapsedSeconds(0);
    setSecondsLeft(null);
      setTitle(`${completedTest.title} (Retry Missed)`);
    setPhase("active");
  };

  const handleDeletePastTest = (id, e) => {
    e.stopPropagation();
    setDeleteTargetId(id);
  };

  const confirmDeletePastTest = async () => {
    if (!deleteTargetId) return;
    const id = deleteTargetId;
    setDeleteTargetId(null);
    try {
      await practiceTestService.deleteTest(id);
      setPastTests((prev) => prev.filter((t) => t._id !== id));
    } catch (err) {
      setError(err.message || "Failed to delete test");
    }
  };

  // --- CONFIG VIEW ---
  if (phase === "config") {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start">
        <div className="bg-forge-surface border border-forge-border rounded-xl p-6 shadow-brand space-y-5">
          <div>
            <h2 className="text-lg font-bold text-forge-textPrimary">
              Generate Custom Test
            </h2>
          </div>

          {error && (
            <div className="text-sm text-forge-danger bg-forge-danger/10 border border-forge-danger/20 rounded-xl px-4 py-2.5">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-1.5">
              Test Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-forge-bg border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
            />
          </div>

          {/* Topics multi-select */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-forge-textSecondary">
                Topics (leave empty for all)
              </label>
              {selectedTopicIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTopicIds([])}
                  className="text-xs text-forge-accent hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {topics.map((t) => {
                const selected = selectedTopicIds.includes(t._id);
                return (
                  <button
                    key={t._id}
                    type="button"
                    onClick={() => toggleTopic(t._id)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      selected
                        ? "bg-forge-accent text-white border-forge-accent"
                        : "bg-forge-bg text-forge-textPrimary border-forge-border hover:border-forge-accent/50"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{
                        backgroundColor: selected ? "#fff" : t.color || "#4361EE",
                      }}
                    />
                    {t.name} ({t.questionCount || 0})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question types */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-2">
              Question Types (leave empty for all)
            </label>
            <div className="flex flex-wrap gap-2">
              {TEST_QUESTION_TYPES.map((item) => {
                const selected = selectedTypes.includes(item.key);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleType(item.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      selected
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

          {/* Difficulty multi-select */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-2">
              Difficulty (leave empty for all)
            </label>
            <div className="flex flex-wrap gap-2">
              {["easy", "medium", "hard"].map((level) => {
                const selected = selectedDifficulties.includes(level);
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => toggleDifficulty(level)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border transition-colors cursor-pointer ${
                      selected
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

          {/* Count & Timer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-1.5">
                Questions
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={count}
                onChange={(e) => setCount(Number(e.target.value) || 1)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-forge-bg border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-1.5">
                Timer
              </label>
              <select
                value={timerMinutes}
                onChange={(e) => setTimerMinutes(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-lg bg-forge-bg border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
              >
                <option value={0}>Untimed</option>
                <option value={5}>5 Minutes</option>
                <option value={10}>10 Minutes</option>
                <option value={15}>15 Minutes</option>
                <option value={30}>30 Minutes</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOnlyNeedsReview((v) => !v)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              onlyNeedsReview
                ? "bg-amber-500/15 text-amber-500 border-amber-500/30"
                : "bg-forge-bg text-forge-textSecondary border-forge-border"
            }`}
          >
            <Flag size={14} /> Prioritize Needs Review Only
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold bg-forge-accent text-white hover:bg-forge-accentHover disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <ClipboardList size={16} />
            )}
            Generate & Start Test
          </button>
        </div>

        {/* Past Tests History */}
        <div className="bg-forge-surface border border-forge-border rounded-xl p-5 shadow-brand space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-forge-textPrimary">
            <History size={16} className="text-forge-accent" />
            Recent Tests
          </div>

          {pastTests.length === 0 ? (
            <p className="text-xs text-forge-textSecondary py-4 text-center">
              No tests taken yet. Generate your first test!
            </p>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {pastTests.map((t) => {
                const pct =
                  t.totalQuestions > 0
                    ? Math.round((t.score / t.totalQuestions) * 100)
                    : 0;
                return (
                  <div
                    key={t._id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleViewPastTest(t._id)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && handleViewPastTest(t._id)
                    }
                    className="group w-full text-left p-3 rounded-xl bg-forge-bg border border-forge-border hover:border-forge-accent/50 transition-colors cursor-pointer relative"
                  >
                    <div className="flex items-center justify-between gap-2 pr-6">
                      <span className="text-xs font-semibold text-forge-textPrimary truncate">
                        {t.title}
                      </span>
                      <span className="text-xs font-bold text-forge-accent shrink-0">
                        {t.score}/{t.totalQuestions} ({pct}%)
                      </span>
                    </div>
                    <div className="text-[11px] text-forge-textSecondary mt-1">
                      {new Date(t.createdAt).toLocaleDateString()} •{" "}
                      {formatTime(t.durationSeconds || 0)}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeletePastTest(t._id, e)}
                      className="absolute right-2.5 bottom-2.5 p-1 rounded text-forge-textSecondary hover:text-forge-danger opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      aria-label="Delete test"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <ConfirmDialog
          isOpen={Boolean(deleteTargetId)}
          title="Delete Test History?"
          message="This saved test attempt will be permanently removed."
          confirmLabel="Delete"
          variant="danger"
          onConfirm={confirmDeletePastTest}
          onClose={() => setDeleteTargetId(null)}
        />
      </div>
    );
  }

  // --- ACTIVE TEST VIEW (Online Coding/Exam Layout) ---
  if (phase === "active") {
    const currentQ = questions[currentIdx];
    const answeredCount = Object.keys(answers).length;
    const markedCount = markedIds.length;
    const isCurrentMarked = markedIds.includes(currentQ._id);
    const currentVisiblePos = visibleIndices.indexOf(currentIdx);

    const requestSubmitTest = () => {
      const unanswered = questions.length - answeredCount;
      if (unanswered > 0 || markedCount > 0) {
        setShowSubmitConfirm(true);
      } else {
        submitCurrentTest();
      }
    };

    const handleSectionChange = (tabKey) => {
      setActiveTypeTab(tabKey);
      if (tabKey === "all") return;
      const firstInType = questions.findIndex((q) => q.type === tabKey);
      if (firstInType !== -1) setCurrentIdx(firstInType);
    };

    const toggleMarkForReview = () => {
      setMarkedIds((prev) =>
        prev.includes(currentQ._id)
          ? prev.filter((id) => id !== currentQ._id)
          : [...prev, currentQ._id]
      );
    };

    const clearCurrentAnswer = () => {
      setAnswers((prev) => {
        const copy = { ...prev };
        delete copy[currentQ._id];
        return copy;
      });
    };

    return (
      <div className="space-y-4">
        {/* Top Exam Bar */}
        <div className="bg-forge-surface border border-forge-border rounded-xl p-4 shadow-brand flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-forge-textPrimary">{title}</h3>
            <p className="text-xs text-forge-textSecondary">
              Answered {answeredCount} / {questions.length} • Elapsed{" "}
              {formatTime(elapsedSeconds)}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {secondsLeft !== null && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
                  secondsLeft < 60
                    ? "bg-forge-danger/15 text-forge-danger"
                    : "bg-forge-bg text-forge-textPrimary border border-forge-border"
                }`}
              >
                <Clock size={14} /> {formatTime(secondsLeft)}
              </span>
            )}
            <button
              type="button"
              onClick={() => setPhase("config")}
              className="px-3 py-2 rounded-lg text-xs font-semibold text-forge-textSecondary hover:text-forge-danger cursor-pointer"
            >
              Exit
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={requestSubmitTest}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-forge-success text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Submitting..." : "Submit Test"}
            </button>
          </div>
        </div>

        {/* Section Tabs by Question Type */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSectionChange("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              activeTypeTab === "all"
                ? "bg-forge-accent text-white border-forge-accent"
                : "bg-forge-surface text-forge-textSecondary border-forge-border hover:text-forge-textPrimary"
            }`}
          >
            All Sections ({questions.length})
          </button>
          {typeSections.map((sec) => (
            <button
              key={sec.key}
              type="button"
              onClick={() => handleSectionChange(sec.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                activeTypeTab === sec.key
                  ? "bg-forge-accent text-white border-forge-accent"
                  : "bg-forge-surface text-forge-textSecondary border-forge-border hover:text-forge-textPrimary"
              }`}
            >
              {sec.label} ({sec.count})
            </button>
          ))}
        </div>

        {/* 2-Column Exam Layout: Question on Left, Palette on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-5 items-start">
          {/* Left: Active Question */}
          <div className="bg-forge-surface border border-forge-border rounded-xl p-6 shadow-brand space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-forge-border">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-forge-textSecondary">
                  Q{currentIdx + 1} of {questions.length}
                </span>
                {currentQ.topicId && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-forge-bg border border-forge-border text-forge-textPrimary">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{
                        backgroundColor: currentQ.topicId.color || "#4361EE",
                      }}
                    />
                    {currentQ.topicId.name}
                  </span>
                )}
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-forge-accent/10 text-forge-accent">
                  {TYPE_LABEL_MAP[currentQ.type] || currentQ.type}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMarkForReview}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    isCurrentMarked
                      ? "bg-amber-500/15 text-amber-500 border-amber-500/30"
                      : "bg-forge-bg text-forge-textSecondary border-forge-border hover:text-forge-textPrimary"
                  }`}
                >
                  <Flag size={12} />
                  {isCurrentMarked ? "Marked" : "Mark for Review"}
                </button>
                {answers[currentQ._id] !== undefined && (
                  <button
                    type="button"
                    onClick={clearCurrentAnswer}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-forge-bg text-forge-textSecondary border border-forge-border hover:text-forge-danger cursor-pointer"
                  >
                    <Eraser size={12} /> Clear
                  </button>
                )}
              </div>
            </div>

            <QuestionCardRenderer
              key={`${currentQ._id}-${answers[currentQ._id] === undefined ? "empty" : "filled"}`}
              question={currentQ}
              mode="test"
              savedUserAnswer={answers[currentQ._id]?.userAnswer ?? null}
              onAnswerChange={(isCorrect, userAnswer) =>
                setAnswers((prev) => ({
                  ...prev,
                  [currentQ._id]: { isCorrect, userAnswer },
                }))
              }
            />

            {/* Prev / Next Navigation */}
            <div className="flex items-center justify-between pt-3 border-t border-forge-border">
              <button
                type="button"
                disabled={currentVisiblePos <= 0}
                onClick={() =>
                  setCurrentIdx(visibleIndices[currentVisiblePos - 1])
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-forge-bg border border-forge-border text-forge-textPrimary disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft size={16} /> Previous
              </button>

              {currentVisiblePos < visibleIndices.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIdx(visibleIndices[currentVisiblePos + 1])
                  }
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-semibold bg-forge-accent text-white hover:bg-forge-accentHover cursor-pointer"
                >
                  Next <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={loading}
                  onClick={requestSubmitTest}
                  className="px-5 py-2 rounded-lg text-sm font-semibold bg-forge-success text-white hover:opacity-90 cursor-pointer"
                >
                  Finish & Submit
                </button>
              )}
            </div>
          </div>

          {/* Right: Question Status Palette */}
          <aside className="bg-forge-surface border border-forge-border rounded-xl p-4 shadow-brand space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-forge-textSecondary">
                Question Palette
              </h4>
              <span className="text-xs font-semibold text-forge-textPrimary">
                {answeredCount}/{questions.length}
              </span>
            </div>

            {/* Status Legend */}
            <div className="grid grid-cols-2 gap-2 text-[11px] text-forge-textSecondary">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-forge-success/20 border border-forge-success/50" />
                Answered ({answeredCount})
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-500/20 border border-amber-500/50" />
                Review ({markedCount})
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-forge-bg border border-forge-border" />
                Unanswered ({questions.length - answeredCount})
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded ring-2 ring-forge-accent bg-forge-bg" />
                Current
              </div>
            </div>

            {/* Question Grid */}
            <div className="grid grid-cols-5 gap-2 pt-2 border-t border-forge-border">
              {visibleIndices.map((idx) => {
                const q = questions[idx];
                const isCurrent = idx === currentIdx;
                const isAnswered = answers[q._id] !== undefined;
                const isMarked = markedIds.includes(q._id);

                let statusClass =
                  "bg-forge-bg text-forge-textSecondary border-forge-border hover:border-forge-accent/50";
                if (isMarked) {
                  statusClass =
                    "bg-amber-500/20 text-amber-500 border-amber-500/40";
                } else if (isAnswered) {
                  statusClass =
                    "bg-forge-success/20 text-forge-success border-forge-success/40";
                }

                return (
                  <button
                    key={q._id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-lg text-xs font-bold border transition-all cursor-pointer ${statusClass} ${
                      isCurrent ? "ring-2 ring-forge-accent scale-105" : ""
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={requestSubmitTest}
              className="w-full py-2.5 rounded-lg text-xs font-bold bg-forge-success text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Submitting..." : "Submit Test"}
            </button>
          </aside>
        </div>

        <ConfirmDialog
          isOpen={showSubmitConfirm}
          title="Submit Test?"
          message={[
            questions.length - answeredCount > 0
              ? `${questions.length - answeredCount} unanswered`
              : "",
            markedCount > 0 ? `${markedCount} marked for review` : "",
          ]
            .filter(Boolean)
            .join(" • ")}
          confirmLabel="Submit Anyway"
          cancelLabel="Review Questions"
          variant="warning"
          loading={loading}
          onConfirm={() => {
            setShowSubmitConfirm(false);
            submitCurrentTest();
          }}
          onClose={() => setShowSubmitConfirm(false)}
        />
      </div>
    );
  }

  // --- RESULTS & REVIEW VIEW ---
  const results = completedTest?.results || [];
  const pct =
    completedTest?.totalQuestions > 0
      ? Math.round((completedTest.score / completedTest.totalQuestions) * 100)
      : 0;
  const missedCount = results.filter((r) => !r.isCorrect).length;

  const topicBreakdown = Object.values(
    results.reduce((acc, r) => {
      const tName = r.topicId?.name || "Topic";
      const tColor = r.topicId?.color || "#4361EE";
      if (!acc[tName]) {
        acc[tName] = { name: tName, color: tColor, correct: 0, total: 0 };
      }
      acc[tName].total += 1;
      if (r.isCorrect) acc[tName].correct += 1;
      return acc;
    }, {})
  );

  const typeBreakdown = Object.values(
    results.reduce((acc, r) => {
      const qType = r.questionId?.type;
      if (!qType) return acc;
      const label = TYPE_LABEL_MAP[qType] || qType;
      if (!acc[qType]) {
        acc[qType] = { key: qType, label, correct: 0, total: 0 };
      }
      acc[qType].total += 1;
      if (r.isCorrect) acc[qType].correct += 1;
      return acc;
    }, {})
  );

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-500">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setPhase("config")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-forge-textSecondary hover:text-forge-accent transition-colors cursor-pointer"
        >
          <ArrowLeft size={16} /> Back to Test Generator
        </button>

        <div className="flex items-center gap-2.5">
          {missedCount > 0 && (
            <button
              type="button"
              onClick={handleRetryMissed}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/30 hover:bg-amber-500/25 cursor-pointer"
            >
              <RotateCcw size={14} /> Retry Missed ({missedCount})
            </button>
          )}
          <button
            type="button"
            onClick={() => setPhase("config")}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-forge-accent text-white hover:bg-forge-accentHover cursor-pointer"
          >
            New Test
          </button>
        </div>
      </div>

      <div className="bg-forge-surface border border-forge-border rounded-xl p-6 shadow-brand space-y-4">
        <div>
          <h2 className="text-xl font-extrabold text-forge-textPrimary">
            {completedTest?.title}
          </h2>
          <p className="text-sm text-forge-textSecondary mt-1">
            Score:{" "}
            <span className="font-bold text-forge-textPrimary">
              {completedTest?.score} / {completedTest?.totalQuestions} ({pct}%)
            </span>{" "}
            • Time: {formatTime(completedTest?.durationSeconds || 0)}
          </p>
        </div>

        {(topicBreakdown.length > 0 || typeBreakdown.length > 0) && (
          <div className="space-y-2.5 pt-3 border-t border-forge-border">
            {topicBreakdown.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-forge-textSecondary mr-1">
                  By Topic:
                </span>
                {topicBreakdown.map((tb) => (
                  <span
                    key={tb.name}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-semibold bg-forge-bg border border-forge-border text-forge-textPrimary"
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: tb.color }}
                    />
                    {tb.name}: {tb.correct}/{tb.total}
                  </span>
                ))}
              </div>
            )}

            {typeBreakdown.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-forge-textSecondary mr-1">
                  By Type:
                </span>
                {typeBreakdown.map((tb) => (
                  <span
                    key={tb.key}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-forge-accent/10 text-forge-accent"
                  >
                    {tb.label}: {tb.correct}/{tb.total}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Question-by-question review */}
      <div className="space-y-4">
        {results.map((r, idx) => {
          if (!r.questionId) return null;
          return (
            <div
              key={idx}
              className="bg-forge-surface border border-forge-border rounded-xl p-5 shadow-brand space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-forge-textSecondary">
                  Question {idx + 1} • {r.topicId?.name || "Topic"}
                </span>
                {r.isCorrect ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-forge-success">
                    <CheckCircle2 size={14} /> Correct
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-forge-danger">
                    <XCircle size={14} /> Missed
                  </span>
                )}
              </div>

              <QuestionCardRenderer
                question={r.questionId}
                mode="test"
                reviewMode={true}
                savedUserAnswer={r.userAnswer}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
