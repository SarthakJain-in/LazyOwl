import { useState, useEffect, useRef } from "react";
import {
  X,
  FileUp,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

const SAMPLE_QUESTIONS_TEMPLATE = {
  _instructions: {
    howToUse:
      "Replace or add items in the 'questions' array below (or pass a raw JSON array [...]). Supported types: flashcard, mcq, short, pairs, sequence, blank. difficulty is optional (easy | medium | hard, defaults to medium). explanation is optional.",
    types: {
      flashcard: "data: { front: string, back: string, hint?: string }",
      mcq: "data: { multiSelect?: boolean, options: [{ text: string, isCorrect: boolean }] }",
      short: "data: { sampleAnswer: string, keyPoints?: string[] }",
      pairs: "data: { pairs: [{ left: string, right: string }] }",
      sequence: "data: { items: string[] } (listed in the CORRECT order)",
      blank: "data: { template: string (use ___ for blanks), answers: string[] }",
    },
  },
  questions: [
    {
      type: "flashcard",
      difficulty: "easy",
      prompt: "Explain React useEffect cleanup",
      data: {
        front: "When does a useEffect cleanup function run?",
        back: "Before the component unmounts, and before re-running the effect when dependencies change.",
        hint: "Think about unmount + dependency re-runs",
      },
      explanation:
        "Cleanup prevents memory leaks from subscriptions, timers, or event listeners.",
    },
    {
      type: "mcq",
      difficulty: "medium",
      prompt: "Which HTTP status code indicates Unauthorized (missing/invalid auth)?",
      data: {
        multiSelect: false,
        options: [
          { text: "400 Bad Request", isCorrect: false },
          { text: "401 Unauthorized", isCorrect: true },
          { text: "403 Forbidden", isCorrect: false },
          { text: "404 Not Found", isCorrect: false },
        ],
      },
      explanation:
        "401 means authentication is required or failed; 403 means authenticated but lacking permission.",
    },
    {
      type: "short",
      difficulty: "medium",
      prompt: "What is the difference between let, const, and var in JavaScript?",
      data: {
        sampleAnswer:
          "var is function-scoped and hoisted with undefined. let and const are block-scoped and stay in the Temporal Dead Zone until declared. const cannot be reassigned.",
        keyPoints: [
          "Function vs block scope",
          "Hoisting and Temporal Dead Zone (TDZ)",
          "const prevents reassignment (not object mutation)",
        ],
      },
      explanation: "Prefer const by default and let when reassignment is needed.",
    },
    {
      type: "pairs",
      difficulty: "easy",
      prompt: "Match each React hook to its primary purpose",
      data: {
        pairs: [
          { left: "useState", right: "Manage local component state" },
          { left: "useMemo", right: "Cache expensive computed values" },
          { left: "useRef", right: "Hold mutable value or DOM reference" },
          { left: "useEffect", right: "Synchronize with external side effects" },
        ],
      },
      explanation: "Each hook targets a specific lifecycle or state need.",
    },
    {
      type: "sequence",
      difficulty: "medium",
      prompt: "Arrange the JWT authentication flow in the correct order",
      data: {
        items: [
          "User submits email and password to /api/auth/login",
          "Server verifies password hash and signs a JWT",
          "Client stores the token and sends it in Authorization: Bearer header",
          "Auth middleware verifies JWT signature and attaches req.user",
        ],
      },
      explanation: "Stateless JWT auth avoids server-side session lookups.",
    },
    {
      type: "blank",
      difficulty: "easy",
      prompt: "Complete the React state hook initialization",
      data: {
        template: "const [count, setCount] = ___(0);",
        answers: ["useState"],
      },
      explanation: "useState returns a stateful value and a setter function.",
    },
  ],
};

function parseQuestionsJson(rawText) {
  if (!rawText.trim()) return { questions: [], error: "" };
  try {
    const parsed = JSON.parse(rawText);
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.questions)
      ? parsed.questions
      : null;

    if (!list) {
      return {
        questions: [],
        error: 'JSON must be an array [...] or an object with a "questions" array.',
      };
    }
    return { questions: list, error: "" };
  } catch (err) {
    return { questions: [], error: `Invalid JSON: ${err.message}` };
  }
}

export default function ImportQuestionsModal({
  isOpen,
  onClose,
  onImport,
  topicId,
  topicName,
}) {
  const [rawJson, setRawJson] = useState("");
  const [fileName, setFileName] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setRawJson("");
    setFileName("");
    setServerError("");
    setSuccessMsg("");
  }, [isOpen]);

  if (!isOpen) return null;

  const { questions: parsedQuestions, error: parseError } =
    parseQuestionsJson(rawJson);

  const handleDownloadSample = () => {
    const blob = new Blob(
      [JSON.stringify(SAMPLE_QUESTIONS_TEMPLATE, null, 2)],
      { type: "application/json" }
    );
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "practice-questions-sample.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const handleFile = (file) => {
    if (!file) return;
    setServerError("");
    setSuccessMsg("");
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      setRawJson(String(e.target?.result || ""));
    };
    reader.readAsText(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!topicId || parsedQuestions.length === 0 || parseError || importing) {
      return;
    }
    setServerError("");
    setSuccessMsg("");
    setImporting(true);
    try {
      const res = await onImport(topicId, parsedQuestions);
      const msg =
        res.skippedCount > 0
          ? `Imported ${res.importedCount} question(s), skipped ${res.skippedCount}.`
          : `Imported ${res.importedCount} question(s)!`;
      setSuccessMsg(msg);
      setTimeout(() => {
        onClose();
      }, 1100);
    } catch (err) {
      setServerError(err.message || "Failed to import questions");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-forge-surface w-full max-w-xl max-h-[90vh] flex flex-col rounded-xl shadow-brand border border-forge-border overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-forge-border">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-forge-success/10 rounded-lg text-forge-success">
              <FileUp size={22} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-forge-textPrimary">
                Import Questions{topicName ? ` — ${topicName}` : ""}
              </h3>
              <p className="text-xs text-forge-textSecondary">
                Upload a JSON file or paste JSON generated from the sample template
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={importing}
            className="text-forge-textSecondary hover:text-forge-danger transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {/* Sample & Instructions banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-forge-bg border border-forge-border rounded-xl p-3.5">
            <div className="text-xs text-forge-textSecondary">
              Need the format &amp; instructions for all 6 question types?
            </div>
            <button
              type="button"
              onClick={handleDownloadSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-forge-surface border border-forge-border text-forge-accent hover:border-forge-accent transition-colors cursor-pointer"
            >
              <Download size={14} />
              Download Sample JSON
            </button>
          </div>

          {serverError && (
            <div className="flex items-center gap-2 text-xs text-forge-danger bg-forge-danger/10 border border-forge-danger/20 rounded-xl px-3.5 py-2.5">
              <AlertCircle size={15} className="shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-2 text-xs text-forge-success bg-forge-success/10 border border-forge-success/20 rounded-xl px-3.5 py-2.5 font-semibold">
              <CheckCircle2 size={15} className="shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Drag & Drop JSON file */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragging(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFile(e.dataTransfer.files[0]);
            }}
            onClick={() => !importing && fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${
              isDragging
                ? "border-forge-success bg-forge-success/10"
                : "border-forge-border hover:border-forge-accent bg-forge-bg/60"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => handleFile(e.target.files[0])}
              className="hidden"
            />
            <p className="text-xs font-semibold text-forge-textPrimary">
              {fileName
                ? `Loaded: ${fileName}`
                : "Click or drag & drop a .json file here"}
            </p>
          </div>

          {/* Or Paste JSON directly */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-forge-textSecondary">
                Or Paste JSON
              </label>
              {!parseError && parsedQuestions.length > 0 && (
                <span className="text-xs font-semibold text-forge-success">
                  {parsedQuestions.length} question(s) detected
                </span>
              )}
            </div>
            <textarea
              rows={6}
              value={rawJson}
              onChange={(e) => {
                setRawJson(e.target.value);
                setServerError("");
              }}
              placeholder='Paste { "questions": [...] } or [...] here...'
              className="w-full p-3 rounded-lg bg-forge-bg border border-forge-border text-xs font-mono text-forge-textPrimary placeholder:text-forge-textSecondary focus:outline-none focus:border-forge-accent"
            />
            {parseError && (
              <p className="text-xs text-forge-danger mt-1">{parseError}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={
              importing ||
              !topicId ||
              Boolean(parseError) ||
              parsedQuestions.length === 0
            }
            className="w-full py-2.5 bg-forge-accent text-white rounded-lg text-sm font-bold hover:bg-forge-accentHover disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {importing ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Importing...
              </>
            ) : (
              `Import ${parsedQuestions.length || ""} Question${
                parsedQuestions.length === 1 ? "" : "s"
              }`
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
