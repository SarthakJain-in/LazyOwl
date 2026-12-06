import { useState, useMemo, useEffect, useCallback } from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import {
  RotateCw,
  Lightbulb,
  CheckCircle2,
  XCircle,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Eye,
  Link2,
} from "lucide-react";

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Renders prose with fenced code blocks (```lang ... ```) formatted cleanly.
 */
function FormattedContent({ text, className = "" }) {
  if (!text) return null;
  const parts = String(text).split(/(```[\s\S]*?```)/g);
  return (
    <div className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith("```") && part.endsWith("```")) {
          const inner = part.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\r?\n/, "");
          return (
            <pre
              key={idx}
              className="my-2 p-3 rounded-lg bg-forge-surface border border-forge-border font-mono text-xs md:text-sm text-forge-textPrimary overflow-x-auto whitespace-pre"
            >
              <code>{inner}</code>
            </pre>
          );
        }
        if (!part) return null;
        return (
          <span key={idx} className="whitespace-pre-wrap">
            {part}
          </span>
        );
      })}
    </div>
  );
}

/**
 * Interactive player for all 6 question types.
 * - mode="practice": user submits/checks each card immediately and calls onComplete(isCorrect, userAnswer)
 * - mode="test": user interacts freely and calls onAnswerChange(isCorrect, userAnswer)
 */
export default function QuestionCardRenderer({
  question,
  mode = "practice",
  reviewMode = false,
  savedUserAnswer = null,
  onComplete,
  onAnswerChange,
}) {
  const { type, prompt, data = {}, explanation } = question;

  // Shared practice-mode check state
  const [checked, setChecked] = useState(false);
  const [practiceCorrect, setPracticeCorrect] = useState(null);

  // Flashcard state
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  // MCQ state
  const [selectedIndices, setSelectedIndices] = useState(() =>
    Array.isArray(savedUserAnswer) && type === "mcq" ? savedUserAnswer : []
  );

  // Short answer state
  const [shortText, setShortText] = useState(() =>
    typeof savedUserAnswer === "string" && type === "short"
      ? savedUserAnswer
      : ""
  );
  const [shortRevealed, setShortRevealed] = useState(false);

  // Pairs state: map leftIndex -> rightString
  const [selectedLeft, setSelectedLeft] = useState(null);
  const [pairMatches, setPairMatches] = useState(() =>
    savedUserAnswer && typeof savedUserAnswer === "object" && type === "pairs"
      ? savedUserAnswer
      : {}
  );

  // Sequence state
  const [seqItems, setSeqItems] = useState(() => {
    if (type !== "sequence" || !Array.isArray(data.items)) return [];
    if (Array.isArray(savedUserAnswer) && savedUserAnswer.length > 0) {
      return savedUserAnswer;
    }
    return shuffleArray(
      data.items.map((text, idx) => ({ id: `seq-${idx}`, text }))
    );
  });

  // Blank state
  const [blankInputs, setBlankInputs] = useState(() => {
    if (type !== "blank" || !Array.isArray(data.answers)) return [];
    if (Array.isArray(savedUserAnswer) && savedUserAnswer.length > 0) {
      return savedUserAnswer;
    }
    return data.answers.map(() => "");
  });

  const shuffledRightItems = useMemo(() => {
    if (type !== "pairs" || !Array.isArray(data.pairs)) return [];
    return shuffleArray(data.pairs.map((p) => p.right));
  }, [type, data.pairs]);

  const emitPracticeResult = useCallback(
    (isCorrect, userAnswer) => {
      setChecked(true);
      setPracticeCorrect(isCorrect);
      onComplete?.(isCorrect, userAnswer);
    },
    [onComplete]
  );

  // Keyboard shortcuts: Space (flip flashcard), 1-9 (MCQ option), Enter (check MCQ)
  useEffect(() => {
    if (reviewMode) return;
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        e.target?.isContentEditable
      ) {
        return;
      }

      if (type === "flashcard" && e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
        return;
      }

      if (type === "mcq" && !checked) {
        const options = data.options || [];
        const num = Number(e.key);
        if (num >= 1 && num <= options.length) {
          e.preventDefault();
          const idx = num - 1;
          const next = data.multiSelect
            ? selectedIndices.includes(idx)
              ? selectedIndices.filter((i) => i !== idx)
              : [...selectedIndices, idx]
            : [idx];
          setSelectedIndices(next);
          if (mode === "test") {
            const correctIndices = options
              .map((o, i) => (o.isCorrect ? i : -1))
              .filter((i) => i !== -1);
            const ok =
              next.length === correctIndices.length &&
              correctIndices.every((c) => next.includes(c));
            onAnswerChange?.(ok, next);
          }
          return;
        }
        if (
          e.key === "Enter" &&
          mode === "practice" &&
          selectedIndices.length > 0
        ) {
          e.preventDefault();
          const correctIndices = options
            .map((o, i) => (o.isCorrect ? i : -1))
            .filter((i) => i !== -1);
          const ok =
            selectedIndices.length === correctIndices.length &&
            correctIndices.every((c) => selectedIndices.includes(c));
          emitPracticeResult(ok, selectedIndices);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    reviewMode,
    type,
    checked,
    data.options,
    data.multiSelect,
    selectedIndices,
    mode,
    onAnswerChange,
    emitPracticeResult,
  ]);

  // --- Evaluation helpers ---
  const evaluateMcq = (indices) => {
    const options = data.options || [];
    const correctIndices = options
      .map((o, i) => (o.isCorrect ? i : -1))
      .filter((i) => i !== -1);
    return (
      indices.length === correctIndices.length &&
      correctIndices.every((idx) => indices.includes(idx))
    );
  };

  const evaluatePairs = (matches) => {
    const pairs = data.pairs || [];
    return (
      pairs.length > 0 &&
      pairs.every((p, idx) => matches[idx] && matches[idx] === p.right)
    );
  };

  const evaluateSequence = (items) => {
    const expected = data.items || [];
    return (
      items.length === expected.length &&
      items.every((item, idx) => item.text === expected[idx])
    );
  };

  const evaluateBlank = (inputs) => {
    const expected = data.answers || [];
    return (
      expected.length > 0 &&
      expected.every(
        (ans, idx) =>
          (inputs[idx] || "").trim().toLowerCase() === ans.trim().toLowerCase()
      )
    );
  };

  // --- Renderers per type ---
  const renderFlashcard = () => (
    <div className="space-y-4">
      <div
        onClick={() => !reviewMode && setFlipped((f) => !f)}
        className="bg-forge-bg border border-forge-border rounded-2xl p-6 min-h-[160px] flex flex-col justify-between cursor-pointer hover:border-forge-accent/50 transition-colors"
      >
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-forge-textSecondary mb-3">
          <span>{flipped || reviewMode ? "Back (Answer)" : "Front (Cue)"}</span>
          {!reviewMode && (
            <span className="inline-flex items-center gap-1 text-forge-accent">
              <RotateCw size={13} /> Click to flip
            </span>
          )}
        </div>

        <FormattedContent
          text={flipped || reviewMode ? data.back : data.front}
          className="text-base md:text-lg font-medium text-forge-textPrimary"
        />

        {data.hint && !flipped && !reviewMode && (
          <div className="mt-4">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowHint((h) => !h);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-500 hover:underline cursor-pointer"
            >
              <Lightbulb size={14} />
              {showHint ? "Hide Hint" : "Show Hint"}
            </button>
            {showHint && (
              <p className="text-xs text-forge-textSecondary mt-1.5 bg-forge-surface px-3 py-2 rounded-lg border border-forge-border">
                {data.hint}
              </p>
            )}
          </div>
        )}
      </div>

      {!reviewMode && (flipped || mode === "test") && !checked && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              mode === "practice"
                ? emitPracticeResult(true, "got_it")
                : onAnswerChange?.(true, "got_it")
            }
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-forge-success/15 text-forge-success border border-forge-success/30 hover:bg-forge-success/25 transition-colors cursor-pointer"
          >
            <CheckCircle2 size={16} /> Got It
          </button>
          <button
            type="button"
            onClick={() =>
              mode === "practice"
                ? emitPracticeResult(false, "needs_review")
                : onAnswerChange?.(false, "needs_review")
            }
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-forge-danger/15 text-forge-danger border border-forge-danger/30 hover:bg-forge-danger/25 transition-colors cursor-pointer"
          >
            <XCircle size={16} /> Needs Review
          </button>
        </div>
      )}
    </div>
  );

  const renderMcq = () => {
    const options = data.options || [];
    const showResult = checked || reviewMode;

    const toggleOption = (idx) => {
      if (showResult) return;
      let next;
      if (data.multiSelect) {
        next = selectedIndices.includes(idx)
          ? selectedIndices.filter((i) => i !== idx)
          : [...selectedIndices, idx];
      } else {
        next = [idx];
      }
      setSelectedIndices(next);
      if (mode === "test") {
        onAnswerChange?.(evaluateMcq(next), next);
      }
    };

    return (
      <div className="space-y-3">
        <p className="text-xs font-semibold text-forge-textSecondary">
          {data.multiSelect ? "Select all that apply" : "Select one option"}
        </p>
        <div className="space-y-2">
          {options.map((opt, idx) => {
            const isSelected = selectedIndices.includes(idx);
            let style =
              "bg-forge-bg border-forge-border text-forge-textPrimary hover:border-forge-accent/50";

            if (showResult) {
              if (opt.isCorrect) {
                style =
                  "bg-forge-success/15 border-forge-success text-forge-textPrimary";
              } else if (isSelected && !opt.isCorrect) {
                style =
                  "bg-forge-danger/15 border-forge-danger text-forge-textPrimary";
              }
            } else if (isSelected) {
              style =
                "bg-forge-accent/15 border-forge-accent text-forge-textPrimary font-semibold";
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => toggleOption(idx)}
                className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors flex items-center justify-between gap-3 cursor-pointer ${style}`}
              >
                <span>{opt.text}</span>
                {showResult && opt.isCorrect && (
                  <CheckCircle2 size={16} className="text-forge-success shrink-0" />
                )}
                {showResult && isSelected && !opt.isCorrect && (
                  <XCircle size={16} className="text-forge-danger shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {mode === "practice" && !checked && (
          <button
            type="button"
            disabled={selectedIndices.length === 0}
            onClick={() =>
              emitPracticeResult(evaluateMcq(selectedIndices), selectedIndices)
            }
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-forge-accent text-white hover:bg-forge-accentHover disabled:opacity-50 cursor-pointer"
          >
            Check Answer
          </button>
        )}
      </div>
    );
  };

  const renderShort = () => {
    const showSample = shortRevealed || checked || reviewMode;

    return (
      <div className="space-y-4">
        <textarea
          rows={4}
          value={shortText}
          disabled={reviewMode}
          onChange={(e) => {
            setShortText(e.target.value);
            if (mode === "test") {
              onAnswerChange?.(true, e.target.value);
            }
          }}
          placeholder="Type your answer here..."
          className="w-full px-4 py-3 rounded-xl bg-forge-bg border border-forge-border text-sm text-forge-textPrimary placeholder:text-forge-textSecondary focus:outline-none focus:border-forge-accent"
        />

        {!showSample && (
          <button
            type="button"
            onClick={() => setShortRevealed(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-forge-bg border border-forge-border text-forge-textPrimary hover:border-forge-accent cursor-pointer"
          >
            <Eye size={15} /> Reveal Ideal Answer
          </button>
        )}

        {showSample && (
          <div className="bg-forge-bg border border-forge-border rounded-xl p-4 space-y-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-forge-success">
                Ideal Answer
              </span>
              <p className="text-sm text-forge-textPrimary mt-1 whitespace-pre-wrap">
                {data.sampleAnswer}
              </p>
            </div>
            {Array.isArray(data.keyPoints) && data.keyPoints.length > 0 && (
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-forge-textSecondary">
                  Key Points Checklist
                </span>
                <ul className="mt-1.5 space-y-1 list-disc list-inside text-sm text-forge-textSecondary">
                  {data.keyPoints.map((kp, i) => (
                    <li key={i}>{kp}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {!reviewMode && showSample && !checked && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                mode === "practice"
                  ? emitPracticeResult(true, shortText)
                  : onAnswerChange?.(true, shortText)
              }
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-forge-success/15 text-forge-success border border-forge-success/30 hover:bg-forge-success/25 cursor-pointer"
            >
              <CheckCircle2 size={16} /> Mark Correct
            </button>
            <button
              type="button"
              onClick={() =>
                mode === "practice"
                  ? emitPracticeResult(false, shortText)
                  : onAnswerChange?.(false, shortText)
              }
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-forge-danger/15 text-forge-danger border border-forge-danger/30 hover:bg-forge-danger/25 cursor-pointer"
            >
              <XCircle size={16} /> Mark Missed
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderPairs = () => {
    const pairs = data.pairs || [];
    const showResult = checked || reviewMode;

    const handleRightClick = (rightVal) => {
      if (showResult || selectedLeft === null) return;
      const next = { ...pairMatches, [selectedLeft]: rightVal };
      setPairMatches(next);
      setSelectedLeft(null);
      if (mode === "test") {
        onAnswerChange?.(evaluatePairs(next), next);
      }
    };

    return (
      <div className="space-y-4">
        <p className="text-xs text-forge-textSecondary">
          Click a term on the left, then click its match on the right.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Left column */}
          <div className="space-y-2">
            {pairs.map((p, idx) => {
              const matchedRight = pairMatches[idx];
              const isCorrectMatch = matchedRight === p.right;
              const isSelected = selectedLeft === idx;

              let borderClass = "border-forge-border bg-forge-bg";
              if (showResult) {
                borderClass = isCorrectMatch
                  ? "border-forge-success bg-forge-success/10"
                  : "border-forge-danger bg-forge-danger/10";
              } else if (isSelected) {
                borderClass = "border-forge-accent bg-forge-accent/10";
              } else if (matchedRight) {
                borderClass = "border-forge-accent/40 bg-forge-bg";
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => !showResult && setSelectedLeft(idx)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm transition-colors cursor-pointer ${borderClass}`}
                >
                  <div className="font-semibold text-forge-textPrimary">
                    {p.left}
                  </div>
                  {matchedRight && (
                    <div className="text-xs text-forge-accent mt-1 flex items-center gap-1">
                      <Link2 size={12} /> {matchedRight}
                    </div>
                  )}
                  {showResult && !isCorrectMatch && (
                    <div className="text-xs text-forge-success mt-1">
                      Correct: {p.right}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right column (shuffled) */}
          <div className="space-y-2">
            {shuffledRightItems.map((rightVal, idx) => {
              const alreadyUsed = Object.values(pairMatches).includes(rightVal);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={showResult || selectedLeft === null}
                  onClick={() => handleRightClick(rightVal)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm transition-colors cursor-pointer ${
                    alreadyUsed
                      ? "border-forge-accent/30 bg-forge-accent/5 text-forge-textSecondary"
                      : "border-forge-border bg-forge-bg text-forge-textPrimary hover:border-forge-accent"
                  } disabled:cursor-default`}
                >
                  {rightVal}
                </button>
              );
            })}
          </div>
        </div>

        {mode === "practice" && !checked && (
          <button
            type="button"
            disabled={Object.keys(pairMatches).length < pairs.length}
            onClick={() =>
              emitPracticeResult(evaluatePairs(pairMatches), pairMatches)
            }
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-forge-accent text-white hover:bg-forge-accentHover disabled:opacity-50 cursor-pointer"
          >
            Check Pairs
          </button>
        )}
      </div>
    );
  };

  const renderSequence = () => {
    const showResult = checked || reviewMode;
    const expected = data.items || [];

    const updateOrder = (nextItems) => {
      setSeqItems(nextItems);
      if (mode === "test") {
        onAnswerChange?.(evaluateSequence(nextItems), nextItems);
      }
    };

    const handleDragEnd = (result) => {
      if (!result.destination || showResult) return;
      const copy = Array.from(seqItems);
      const [moved] = copy.splice(result.source.index, 1);
      copy.splice(result.destination.index, 0, moved);
      updateOrder(copy);
    };

    const moveItem = (idx, dir) => {
      if (showResult) return;
      const target = idx + dir;
      if (target < 0 || target >= seqItems.length) return;
      const copy = [...seqItems];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      updateOrder(copy);
    };

    return (
      <div className="space-y-4">
        <p className="text-xs text-forge-textSecondary">
          Drag and drop (or use arrows) to arrange in the correct sequence.
        </p>

        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId={`seq-${question._id}`}>
            {(provided) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className="space-y-2"
              >
                {seqItems.map((item, idx) => {
                  const isPosCorrect = item.text === expected[idx];
                  let borderStyle = "border-forge-border bg-forge-bg";
                  if (showResult) {
                    borderStyle = isPosCorrect
                      ? "border-forge-success bg-forge-success/10"
                      : "border-forge-danger bg-forge-danger/10";
                  }

                  return (
                    <Draggable
                      key={item.id}
                      draggableId={item.id}
                      index={idx}
                      isDragDisabled={showResult}
                    >
                      {(dragProvided) => (
                        <div
                          ref={dragProvided.innerRef}
                          {...dragProvided.draggableProps}
                          className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-sm ${borderStyle}`}
                        >
                          <span
                            {...dragProvided.dragHandleProps}
                            className="text-forge-textSecondary cursor-grab"
                          >
                            <GripVertical size={16} />
                          </span>
                          <span className="text-xs font-bold text-forge-textSecondary w-5">
                            {idx + 1}.
                          </span>
                          <span className="flex-1 font-mono text-forge-textPrimary">
                            {item.text}
                          </span>
                          {!showResult && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveItem(idx, -1)}
                                className="p-1 text-forge-textSecondary hover:text-forge-textPrimary disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp size={14} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === seqItems.length - 1}
                                onClick={() => moveItem(idx, 1)}
                                className="p-1 text-forge-textSecondary hover:text-forge-textPrimary disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </Draggable>
                  );
                })}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>

        {showResult && !evaluateSequence(seqItems) && (
          <div className="bg-forge-bg border border-forge-border rounded-xl p-3.5 text-xs space-y-1">
            <span className="font-bold text-forge-success uppercase">
              Correct Sequence:
            </span>
            {expected.map((step, i) => (
              <div key={i} className="font-mono text-forge-textPrimary">
                {i + 1}. {step}
              </div>
            ))}
          </div>
        )}

        {mode === "practice" && !checked && (
          <button
            type="button"
            onClick={() =>
              emitPracticeResult(evaluateSequence(seqItems), seqItems)
            }
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-forge-accent text-white hover:bg-forge-accentHover cursor-pointer"
          >
            Check Sequence
          </button>
        )}
      </div>
    );
  };

  const renderBlank = () => {
    const showResult = checked || reviewMode;
    const expected = data.answers || [];

    const handleInputChange = (idx, value) => {
      const next = blankInputs.map((v, i) => (i === idx ? value : v));
      setBlankInputs(next);
      if (mode === "test") {
        onAnswerChange?.(evaluateBlank(next), next);
      }
    };

    return (
      <div className="space-y-4">
        <pre className="bg-forge-bg border border-forge-border rounded-xl p-4 text-sm font-mono text-forge-textPrimary whitespace-pre-wrap overflow-x-auto">
          {data.template}
        </pre>

        <div className="space-y-2">
          {blankInputs.map((val, idx) => {
            const isMatch =
              val.trim().toLowerCase() ===
              (expected[idx] || "").trim().toLowerCase();

            return (
              <div key={idx} className="flex items-center gap-3">
                <span className="text-xs font-semibold text-forge-textSecondary w-16">
                  Blank {idx + 1}:
                </span>
                <input
                  type="text"
                  disabled={showResult}
                  value={val}
                  onChange={(e) => handleInputChange(idx, e.target.value)}
                  placeholder="Type answer..."
                  className={`flex-1 px-3 py-2 rounded-xl border text-sm font-mono focus:outline-none ${
                    showResult
                      ? isMatch
                        ? "border-forge-success bg-forge-success/10 text-forge-textPrimary"
                        : "border-forge-danger bg-forge-danger/10 text-forge-textPrimary"
                      : "border-forge-border bg-forge-bg text-forge-textPrimary focus:border-forge-accent"
                  }`}
                />
                {showResult && !isMatch && (
                  <span className="text-xs font-mono text-forge-success">
                    Ans: {expected[idx]}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {mode === "practice" && !checked && (
          <button
            type="button"
            disabled={blankInputs.some((v) => !v.trim())}
            onClick={() =>
              emitPracticeResult(evaluateBlank(blankInputs), blankInputs)
            }
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-forge-accent text-white hover:bg-forge-accentHover disabled:opacity-50 cursor-pointer"
          >
            Check Answer
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <FormattedContent
        text={prompt}
        className="text-base md:text-lg font-bold text-forge-textPrimary"
      />

      {type === "flashcard" && renderFlashcard()}
      {type === "mcq" && renderMcq()}
      {type === "short" && renderShort()}
      {type === "pairs" && renderPairs()}
      {type === "sequence" && renderSequence()}
      {type === "blank" && renderBlank()}

      {(checked || reviewMode) && explanation && (
        <div className="bg-forge-accent/5 border border-forge-accent/20 rounded-xl p-3.5 text-sm text-forge-textPrimary">
          <span className="text-xs font-bold uppercase tracking-wider text-forge-accent block mb-1">
            Explanation
          </span>
          <FormattedContent text={explanation} />
        </div>
      )}

      {mode === "practice" && checked && (
        <div
          className={`flex items-center gap-2 text-sm font-semibold ${
            practiceCorrect ? "text-forge-success" : "text-forge-danger"
          }`}
        >
          {practiceCorrect ? (
            <>
              <CheckCircle2 size={16} /> Nice! Marked as practiced.
            </>
          ) : (
            <>
              <XCircle size={16} /> Marked for review so it stays in your radar.
            </>
          )}
        </div>
      )}
    </div>
  );
}
