import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BookMarked,
  Play,
  ClipboardList,
  Plus,
  Search,
  Pencil,
  Trash2,
  Flag,
  AlertCircle,
  ArrowLeft,
  Layers,
  FileUp,
} from "lucide-react";
import { practiceTopicService } from "../services/practiceTopicService";
import { practiceQuestionService } from "../services/practiceQuestionService";
import { useAppStore } from "../store/useAppStore";
import PageLoader from "../components/PageLoader";
import ConfirmDialog from "../components/ConfirmDialog";
import TopicFormModal from "../components/practice/TopicFormModal";
import QuestionFormModal from "../components/practice/QuestionFormModal";
import ImportQuestionsModal from "../components/practice/ImportQuestionsModal";
import {
  QUESTION_TYPE_META,
  TYPE_LABEL_MAP,
} from "../components/practice/questionMeta";
import TopicPracticeView from "../components/practice/TopicPracticeView";
import TestGeneratorView from "../components/practice/TestGeneratorView";

const TABS = [
  { id: "bank", label: "Question Bank", icon: BookMarked },
  { id: "practice", label: "Topic Practice", icon: Play },
  { id: "test", label: "Test Generator", icon: ClipboardList },
];

const DIFFICULTY_BADGE = {
  easy: "bg-forge-success/15 text-forge-success",
  medium: "bg-amber-500/15 text-amber-500",
  hard: "bg-forge-danger/15 text-forge-danger",
};

const EditableText = ({ text, isEditMode, onSave, className, placeholder }) => {
  if (!isEditMode) {
    return text ? <div className={className}>{text}</div> : null;
  }
  return (
    <input
      key={text || ""}
      defaultValue={text || ""}
      onBlur={(e) => {
        const nextVal = e.target.value.trim();
        if (nextVal !== (text || "")) onSave(nextVal);
      }}
      className={`${className} bg-transparent border-b border-dashed border-forge-border hover:border-forge-textSecondary focus:border-forge-accent focus:outline-none transition-colors w-full`}
      placeholder={placeholder}
      onClick={(e) => e.stopPropagation()}
    />
  );
};

export default function Practice() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab = TABS.some((t) => t.id === tabParam) ? tabParam : "bank";

  const setActiveTab = (tabId) => {
    setSearchParams({ tab: tabId });
  };

  const topics = useAppStore((s) => s.practiceTopics);
  const practiceTopicsLoaded = useAppStore((s) => s.practiceTopicsLoaded);
  const fetchPracticeTopics = useAppStore((s) => s.fetchPracticeTopics);

  const [questions, setQuestions] = useState([]);
  const [error, setError] = useState("");

  // Selected topic opens its question list (single-section Roadmaps-style flow)
  const [selectedTopicId, setSelectedTopicId] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);

  // Filters inside a topic
  const [typeFilter, setTypeFilter] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("");
  const [onlyReview, setOnlyReview] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Modals state
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isTestActive, setIsTestActive] = useState(false);
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmLabel: "Delete",
    onConfirm: null,
  });

  const loadTopics = useCallback(async () => {
    await fetchPracticeTopics();
  }, [fetchPracticeTopics]);

  const loadQuestions = useCallback(async () => {
    if (!selectedTopicId) {
      setQuestions([]);
      return;
    }
    const data = await practiceQuestionService.getQuestions({
      topicId: selectedTopicId,
      type: typeFilter || undefined,
      difficulty: difficultyFilter || undefined,
      needsReview: onlyReview ? true : undefined,
      search: searchQuery.trim() || undefined,
    });
    setQuestions(data);
  }, [selectedTopicId, typeFilter, difficultyFilter, onlyReview, searchQuery]);

  useEffect(() => {
    let mounted = true;
    const fetchAll = async () => {
      try {
        await Promise.all([loadTopics(), loadQuestions()]);
      } catch (err) {
        if (mounted) setError(err.message || "Failed to load practice data");
      }
    };
    fetchAll();
    return () => {
      mounted = false;
    };
  }, [loadTopics, loadQuestions]);

  // Topic CRUD handlers
  const handleSaveTopic = async (topicData, topicId) => {
    if (topicId) {
      await practiceTopicService.updateTopic(topicId, topicData);
    } else {
      await practiceTopicService.createTopic(topicData);
    }
    await Promise.all([loadTopics(), loadQuestions()]);
  };

  const handleDeleteTopic = (topic, e) => {
    if (e) e.stopPropagation();
    const msg =
      topic.questionCount > 0
        ? `This will permanently delete "${topic.name}" and its ${topic.questionCount} question(s).`
        : `This will permanently delete the topic "${topic.name}".`;
    setConfirmState({
      isOpen: true,
      title: "Delete Topic?",
      message: msg,
      confirmLabel: "Delete Topic",
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, isOpen: false }));
        await practiceTopicService.deleteTopic(topic._id);
        if (selectedTopicId === topic._id) {
          setSelectedTopicId("");
          setIsEditMode(false);
        }
        await loadTopics();
      },
    });
  };

  const handleInlineTopicUpdate = async (field, val) => {
    if (!activeTopic) return;
    if (field === "name" && !val) return;
    await practiceTopicService.updateTopic(activeTopic._id, { [field]: val });
    await loadTopics();
  };

  // Question CRUD handlers
  const handleSaveQuestion = async (payload, questionId) => {
    if (questionId) {
      await practiceQuestionService.updateQuestion(questionId, payload);
    } else {
      await practiceQuestionService.createQuestion(payload);
    }
    await Promise.all([loadTopics(), loadQuestions()]);
  };

  const handleDeleteQuestion = (id) => {
    setConfirmState({
      isOpen: true,
      title: "Delete Question?",
      message: "This question will be permanently removed from your bank.",
      confirmLabel: "Delete",
      onConfirm: async () => {
        setConfirmState((prev) => ({ ...prev, isOpen: false }));
        await practiceQuestionService.deleteQuestion(id);
        await Promise.all([loadTopics(), loadQuestions()]);
      },
    });
  };

  const handleToggleReview = async (q) => {
    await practiceQuestionService.updateQuestion(q._id, {
      needsReview: !q.needsReview,
    });
    await Promise.all([loadTopics(), loadQuestions()]);
  };

  const handleImportQuestions = async (topicId, questionsList) => {
    const res = await practiceQuestionService.importQuestions(
      topicId,
      questionsList
    );
    await Promise.all([loadTopics(), loadQuestions()]);
    return res;
  };

  const activeTopic = topics.find((t) => t._id === selectedTopicId);

  if (!practiceTopicsLoaded && topics.length === 0) {
    return <PageLoader />;
  }

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* Top Action Bar (hidden inside Topic Detail or during an active full-page test) */}
      {!(activeTab === "bank" && selectedTopicId) &&
        !(activeTab === "test" && isTestActive) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex bg-forge-surface border border-forge-border rounded-xl p-1 shadow-brand">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-forge-accent text-white shadow-xs"
                      : "text-forge-textSecondary hover:text-forge-textPrimary"
                  }`}
                >
                  <Icon size={16} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "bank" && (
            <button
              type="button"
              onClick={() => {
                setEditingTopic(null);
                setIsTopicModalOpen(true);
              }}
              className="flex items-center gap-2 bg-forge-accent text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-forge-accentHover transition-colors shadow-brand cursor-pointer"
            >
              <Plus size={18} />
              New Topic
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-sm text-forge-danger bg-forge-danger/10 border border-forge-danger/20 rounded-xl px-4 py-3">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* TAB 1: QUESTION BANK (Single-section Roadmaps-style layout) */}
      {activeTab === "bank" && !selectedTopicId && (
        <>
          {topics.length === 0 ? (
            <div className="bg-forge-surface p-8 rounded-xl border border-forge-border shadow-brand text-center">
              <p className="text-forge-textSecondary">
                No topics found. Create your first topic (e.g., React, SQL, System Design) to start building your question bank!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5">
              {topics.map((topic) => {
                const total = topic.questionCount || 0;
                const review = topic.needsReviewCount || 0;
                const readyPct =
                  total > 0 ? Math.round(((total - review) / total) * 100) : 0;

                return (
                  <div key={topic._id} className="relative group">
                    {/* Hover Edit/Delete actions matching Roadmaps pin style */}
                    <div className="absolute top-4 right-4 z-10 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingTopic(topic);
                          setIsTopicModalOpen(true);
                        }}
                        className="p-2 rounded-lg bg-forge-surface border border-forge-border text-forge-textSecondary hover:text-forge-accent shadow-brand cursor-pointer"
                        title="Edit Topic"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteTopic(topic, e)}
                        className="p-2 rounded-lg bg-forge-surface border border-forge-border text-forge-textSecondary hover:text-forge-danger shadow-brand cursor-pointer"
                        title="Delete Topic"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setSelectedTopicId(topic._id);
                        setTypeFilter("");
                        setDifficultyFilter("");
                        setOnlyReview(false);
                        setSearchQuery("");
                      }}
                      onKeyDown={(e) =>
                        e.key === "Enter" && setSelectedTopicId(topic._id)
                      }
                      className="block bg-forge-surface border border-forge-border rounded-xl shadow-sm overflow-hidden transition-all hover:border-forge-accent hover:shadow-brand hover:-translate-y-0.5 cursor-pointer"
                    >
                      <div className="p-6 bg-forge-bg/50">
                        <div className="flex items-center justify-between gap-4 mb-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="p-2 rounded-lg shrink-0"
                              style={{
                                backgroundColor: `${topic.color || "#4361EE"}20`,
                                color: topic.color || "#4361EE",
                              }}
                            >
                              <Layers size={22} />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-xl font-bold text-forge-textPrimary truncate">
                                {topic.name}
                              </h3>
                              {topic.description && (
                                <p className="text-xs text-forge-textSecondary truncate mt-0.5">
                                  {topic.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 mr-20 shrink-0">
                            {review > 0 && (
                              <span className="text-xs font-bold bg-amber-500/15 text-amber-500 px-3 py-1 rounded-full">
                                {review} Review
                              </span>
                            )}
                            <span className="text-xs font-bold text-forge-accent bg-forge-accent/10 px-3 py-1 rounded-full uppercase tracking-wider">
                              {total} {total === 1 ? "Question" : "Questions"}
                            </span>
                          </div>
                        </div>

                        <div className="w-full bg-forge-border rounded-full h-2.5 overflow-hidden">
                          <div
                            className="h-2.5 rounded-full transition-all duration-700"
                            style={{
                              width: `${readyPct}%`,
                              backgroundColor: topic.color || "#4361EE",
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 1 DETAIL: ROADMAP-BUILDER STYLE TOPIC QUESTION BUILDER */}
      {activeTab === "bank" && selectedTopicId && (
        <div className="w-full space-y-5 animate-in fade-in duration-500 pb-12">
          {/* Header Actions matching RoadmapDetail */}
          <div className="flex flex-wrap justify-between items-center gap-3 mb-2">
            <button
              type="button"
              onClick={() => {
                setSelectedTopicId("");
                setIsEditMode(false);
              }}
              className="inline-flex items-center gap-2 text-sm font-semibold text-forge-textSecondary hover:text-forge-accent transition-colors cursor-pointer"
            >
              <ArrowLeft size={16} /> Back to Topics
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              {isEditMode && (
                <>
                  <button
                    type="button"
                    onClick={() => handleDeleteTopic(activeTopic)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-forge-danger hover:bg-forge-danger/10 transition-colors cursor-pointer"
                  >
                    <Trash2 size={16} /> Delete Topic
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditMode(false)}
                    className="px-4 py-2 rounded-xl text-sm font-bold bg-forge-bg text-forge-textPrimary border border-forge-border transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setIsImportModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-forge-surface border border-forge-border text-forge-textPrimary hover:border-forge-success hover:text-forge-success transition-colors cursor-pointer"
              >
                <FileUp size={15} />
                Import Questions
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingQuestion(null);
                  setIsQuestionModalOpen(true);
                }}
                className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold bg-forge-accent text-white hover:bg-forge-accentHover transition-colors shadow-brand cursor-pointer"
              >
                <Plus size={16} />
                Add Question
              </button>
            </div>
          </div>

          {/* Hero Section matching RoadmapDetail */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <div
                  className="p-2.5 rounded-xl shrink-0"
                  style={{
                    backgroundColor: `${activeTopic?.color || "#4361EE"}20`,
                    color: activeTopic?.color || "#4361EE",
                  }}
                >
                  <Layers size={24} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <div className={isEditMode ? "flex-1" : "min-w-0"}>
                      <EditableText
                        text={activeTopic?.name}
                        isEditMode={isEditMode}
                        onSave={(val) => handleInlineTopicUpdate("name", val)}
                        className="text-2xl font-extrabold text-forge-textPrimary"
                        placeholder="Topic Name"
                      />
                    </div>
                    {!isEditMode && (
                      <button
                        type="button"
                        onClick={() => setIsEditMode(true)}
                        title="Edit topic name & description"
                        className="p-1.5 rounded-lg text-forge-textSecondary hover:text-forge-accent hover:bg-forge-surfaceHover transition-colors cursor-pointer shrink-0"
                        aria-label="Edit topic"
                      >
                        <Pencil size={16} />
                      </button>
                    )}
                  </div>
                  <EditableText
                    text={activeTopic?.description}
                    isEditMode={isEditMode}
                    onSave={(val) => handleInlineTopicUpdate("description", val)}
                    className="text-sm text-forge-textSecondary mt-1"
                    placeholder="Add a short description..."
                  />
                </div>
                <span className="text-xs font-bold text-forge-accent bg-forge-accent/10 px-3 py-1 rounded-full uppercase tracking-wider shrink-0">
                  {activeTopic?.questionCount || questions.length}{" "}
                  {(activeTopic?.questionCount || questions.length) === 1
                    ? "Question"
                    : "Questions"}
                </span>
              </div>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="bg-forge-surface border border-forge-border rounded-xl p-3.5 shadow-brand flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[180px]">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-forge-textSecondary"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search questions..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-forge-bg border border-forge-border text-sm text-forge-textPrimary placeholder:text-forge-textSecondary focus:outline-none focus:border-forge-accent"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-forge-bg border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
            >
              <option value="">All Types</option>
              {QUESTION_TYPE_META.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>

            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-forge-bg border border-forge-border text-sm text-forge-textPrimary focus:outline-none focus:border-forge-accent"
            >
              <option value="">All Levels</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>

            <button
              type="button"
              onClick={() => setOnlyReview((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                onlyReview
                  ? "bg-amber-500/15 text-amber-500 border-amber-500/30"
                  : "bg-forge-bg text-forge-textSecondary border-forge-border hover:text-forge-textPrimary"
              }`}
            >
              <Flag size={13} />
              Needs Review
            </button>
          </div>

          {/* Question List */}
          {questions.length === 0 ? (
            <div className="bg-forge-surface border border-forge-border rounded-xl p-10 text-center shadow-brand">
              <p className="text-base font-semibold text-forge-textPrimary">
                No questions yet in {activeTopic?.name}
              </p>
              <p className="text-sm text-forge-textSecondary mt-1">
                Click &ldquo;Add Question&rdquo; above to add flashcards, MCQs, pairs, or code sequences.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {questions.map((q) => (
                <div
                  key={q._id}
                  className="bg-forge-surface border border-forge-border rounded-xl p-4 shadow-brand hover:border-forge-accent/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-forge-accent/10 text-forge-accent">
                          {TYPE_LABEL_MAP[q.type] || q.type}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-xs font-semibold capitalize ${
                            DIFFICULTY_BADGE[q.difficulty] || ""
                          }`}
                        >
                          {q.difficulty}
                        </span>
                        {q.timesPracticed > 0 && (
                          <span className="text-xs text-forge-textSecondary">
                            {q.timesCorrect}/{q.timesPracticed} correct
                          </span>
                        )}
                      </div>

                      <p className="text-sm md:text-base font-semibold text-forge-textPrimary">
                        {q.prompt}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleReview(q)}
                        title={
                          q.needsReview
                            ? "Marked for review (click to clear)"
                            : "Mark for review"
                        }
                        className={`p-2 rounded-xl transition-colors cursor-pointer ${
                          q.needsReview
                            ? "text-amber-500 bg-amber-500/15"
                            : "text-forge-textSecondary hover:bg-forge-surfaceHover"
                        }`}
                      >
                        <Flag size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingQuestion(q);
                          setIsQuestionModalOpen(true);
                        }}
                        className="p-2 rounded-xl text-forge-textSecondary hover:bg-forge-surfaceHover hover:text-forge-textPrimary transition-colors cursor-pointer"
                        aria-label="Edit question"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q._id)}
                        className="p-2 rounded-xl text-forge-textSecondary hover:bg-forge-surfaceHover hover:text-forge-danger transition-colors cursor-pointer"
                        aria-label="Delete question"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TOPIC PRACTICE */}
      {activeTab === "practice" && (
        <TopicPracticeView topics={topics} onRefreshTopics={loadTopics} />
      )}

      {/* TAB 3: TEST GENERATOR */}
      {activeTab === "test" && (
        <TestGeneratorView
          topics={topics}
          onRefreshTopics={loadTopics}
          onTestActiveChange={setIsTestActive}
        />
      )}

      <TopicFormModal
        isOpen={isTopicModalOpen}
        onClose={() => {
          setIsTopicModalOpen(false);
          setEditingTopic(null);
        }}
        onSave={handleSaveTopic}
        editingTopic={editingTopic}
      />

      <QuestionFormModal
        isOpen={isQuestionModalOpen}
        onClose={() => {
          setIsQuestionModalOpen(false);
          setEditingQuestion(null);
        }}
        onSave={handleSaveQuestion}
        topics={topics}
        defaultTopicId={selectedTopicId}
        editingQuestion={editingQuestion}
      />

      <ImportQuestionsModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportQuestions}
        topicId={selectedTopicId}
        topicName={activeTopic?.name}
      />

      <ConfirmDialog
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        variant="danger"
        onConfirm={confirmState.onConfirm}
        onClose={() => setConfirmState((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
