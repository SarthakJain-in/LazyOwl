export const QUESTION_TYPE_META = [
  { key: "flashcard", label: "Flashcard" },
  { key: "mcq", label: "MCQ" },
  { key: "short", label: "Short Answer" },
  { key: "pairs", label: "Match Pairs" },
  { key: "sequence", label: "Sequence" },
  { key: "blank", label: "Fill Blank" },
];

export const TYPE_LABEL_MAP = Object.fromEntries(
  QUESTION_TYPE_META.map((t) => [t.key, t.label])
);
