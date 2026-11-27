import { z } from "zod";

// ============================================================================
// Helpers
// ============================================================================

export function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function todayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// ============================================================================
// Cloze Utilities
// ============================================================================

export const CLOZE_REGEX = /\{\{cloze::([^}]+)\}\}/g;

export interface ClozeSegment {
  index: number;
  answer: string;
  contextBefore: string;
  contextAfter: string;
  fullSentence: string;
}

export function extractClozesFromText(text: string): ClozeSegment[] {
  const results: ClozeSegment[] = [];
  const cleanText = text.replace(/\s+/g, " ").trim();
  let match: RegExpExecArray | null;
  const regex = new RegExp(CLOZE_REGEX.source, "g");
  let idx = 0;

  while ((match = regex.exec(cleanText)) !== null) {
    const answer = match[1].trim();
    if (!answer) continue;
    const start = match.index;
    const end = start + match[0].length;

    // Grab surrounding sentence or ~90 chars window
    const beforeSlice = cleanText.slice(Math.max(0, start - 110), start);
    const afterSlice = cleanText.slice(end, Math.min(cleanText.length, end + 110));

    const lastBoundary = Math.max(
      beforeSlice.lastIndexOf(". "),
      beforeSlice.lastIndexOf("! "),
      beforeSlice.lastIndexOf("? "),
      beforeSlice.lastIndexOf("\n")
    );
    const contextBefore =
      lastBoundary >= 0 ? beforeSlice.slice(lastBoundary + 2).trimStart() : beforeSlice.trimStart();

    const nextBoundaryMatches = [
      afterSlice.indexOf(". "),
      afterSlice.indexOf("! "),
      afterSlice.indexOf("? "),
      afterSlice.indexOf("\n"),
    ].filter((i) => i >= 0);
    const nextBoundary =
      nextBoundaryMatches.length > 0 ? Math.min(...nextBoundaryMatches) + 1 : afterSlice.length;
    const contextAfter = afterSlice.slice(0, nextBoundary).trimEnd();

    const cleanBefore = contextBefore.replace(CLOZE_REGEX, "$1");
    const cleanAfter = contextAfter.replace(CLOZE_REGEX, "$1");

    results.push({
      index: idx++,
      answer,
      contextBefore: cleanBefore,
      contextAfter: cleanAfter,
      fullSentence: `${cleanBefore} _____ ${cleanAfter}`.replace(/\s+/g, " ").trim(),
    });
  }

  return results;
}

// ============================================================================
// Note Schema
// ============================================================================

export const NoteStatusSchema = z.enum(["draft", "completed"]);
export type NoteStatus = z.infer<typeof NoteStatusSchema>;

export const RecallStatsSchema = z.object({
  attempts: z.number().int().min(0).default(0),
  lastScore: z.number().min(0).max(100).default(0),
  lastPracticedAt: z.string().nullable().default(null),
});

// 0 = None, 1 = Word, 2 = Concept, 3 = Formula
export const NoteEntryLabelSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);
export type NoteEntryLabel = z.infer<typeof NoteEntryLabelSchema>;

export const StructuredNoteEntrySchema = z.object({
  id: z.string().min(1),
  label: NoteEntryLabelSchema.default(0),
  term: z.string().default(""),
  meaning: z.string().default(""),
  phonetic: z.string().default(""),
  example: z.string().default(""),
});

export type StructuredNoteEntry = z.infer<typeof StructuredNoteEntrySchema>;

export const NoteSchema = z.object({
  id: z.string().min(1),
  subjectId: z.string().min(1),
  title: z.string().min(1, "Note title is required"),
  contentHtml: z.string().default(""),
  plainText: z.string().default(""),
  entries: z.array(StructuredNoteEntrySchema).default([]),
  status: NoteStatusSchema.default("draft"),
  tags: z.array(z.string()).default([]),
  clozeCount: z.number().int().min(0).default(0),
  recallStats: RecallStatsSchema.default({
    attempts: 0,
    lastScore: 0,
    lastPracticedAt: null,
  }),
  createdAt: z.string(),
  updatedAt: z.string(),
  completedAt: z.string().nullable().default(null),
});

export type Note = z.infer<typeof NoteSchema>;

// ============================================================================
// Flashcard & SM-2 SRS Schemas
// ============================================================================

export const FlashcardTypeSchema = z.enum(["vocabulary", "sentence"]);
export type FlashcardType = z.infer<typeof FlashcardTypeSchema>;

export const FlashcardBaseSchema = z.object({
  id: z.string().min(1),
  type: FlashcardTypeSchema,
  // Vocabulary fields
  word: z.string().optional(),
  phonetic: z.string().optional(),
  meaning: z.string().optional(),
  exampleSentence: z.string().optional(),
  usageNotes: z.string().optional(),
  // Sentence & Explanation fields
  sentence: z.string().optional(),
  grammarStructure: z.string().optional(),
  explanation: z.string().optional(),
  translation: z.string().optional(),
  // Metadata
  tags: z.array(z.string()).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
  // SM-2 Spaced Repetition fields stored directly in each card JSON object
  interval: z.number().min(0).default(0),
  repetition: z.number().int().min(0).default(0),
  easeFactor: z.number().min(1.3).default(2.5),
  nextReview: z.string(),
  lastReviewedAt: z.string().nullable().default(null),
});

export const FlashcardSchema = FlashcardBaseSchema.superRefine((card, ctx) => {
  if (card.type === "vocabulary") {
    if (!card.word || !card.word.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["word"],
        message: "Vocabulary card requires a non-empty 'word'.",
      });
    }
    if (!card.meaning || !card.meaning.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["meaning"],
        message: "Vocabulary card requires a non-empty 'meaning'.",
      });
    }
  } else {
    if (!card.sentence || !card.sentence.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sentence"],
        message: "Sentence card requires a non-empty 'sentence'.",
      });
    }
    if (!card.explanation || !card.explanation.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["explanation"],
        message: "Sentence card requires a non-empty 'explanation'.",
      });
    }
  }
});

export type Flashcard = z.infer<typeof FlashcardSchema>;

// Raw JSON Importer Schema: allows omitting id, timestamps, and SM-2 defaults
export const RawImportCardSchema = z
  .object({
    id: z.string().min(1).optional(),
    type: FlashcardTypeSchema.optional(),
    word: z.string().optional(),
    phonetic: z.string().optional(),
    meaning: z.string().optional(),
    exampleSentence: z.string().optional(),
    usageNotes: z.string().optional(),
    sentence: z.string().optional(),
    grammarStructure: z.string().optional(),
    explanation: z.string().optional(),
    translation: z.string().optional(),
    tags: z.array(z.string()).optional(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
    interval: z.number().min(0).optional(),
    repetition: z.number().int().min(0).optional(),
    easeFactor: z.number().min(1.3).optional(),
    nextReview: z.string().optional(),
    lastReviewedAt: z.string().nullable().optional(),
  })
  .transform((raw): Flashcard => {
    const now = nowIso();
    const inferredType: FlashcardType =
      raw.type ?? (raw.word ? "vocabulary" : "sentence");

    return {
      id: raw.id || generateId(),
      type: inferredType,
      word: raw.word?.trim(),
      phonetic: raw.phonetic?.trim(),
      meaning: raw.meaning?.trim(),
      exampleSentence: raw.exampleSentence?.trim(),
      usageNotes: raw.usageNotes?.trim(),
      sentence: raw.sentence?.trim(),
      grammarStructure: raw.grammarStructure?.trim(),
      explanation: raw.explanation?.trim(),
      translation: raw.translation?.trim(),
      tags: raw.tags ?? [],
      createdAt: raw.createdAt || now,
      updatedAt: raw.updatedAt || now,
      interval: raw.interval ?? 0,
      repetition: raw.repetition ?? 0,
      easeFactor: raw.easeFactor ?? 2.5,
      nextReview: raw.nextReview || now,
      lastReviewedAt: raw.lastReviewedAt ?? null,
    };
  })
  .pipe(FlashcardSchema);

export const JsonImportPayloadSchema = z.union([
  z.array(RawImportCardSchema).min(1, "Import JSON must contain at least one flashcard."),
  z.object({
    deckName: z.string().optional(),
    description: z.string().optional(),
    cards: z.array(RawImportCardSchema).min(1, "The 'cards' array must contain at least one flashcard."),
  }),
]);

export const FlashcardDeckSchema = z.object({
  id: z.string().min(1),
  subjectId: z.string().min(1),
  name: z.string().min(1, "Deck name is required"),
  description: z.string().default(""),
  cards: z.array(FlashcardSchema).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type FlashcardDeck = z.infer<typeof FlashcardDeckSchema>;

// ============================================================================
// App Config & Activity Analytics Schemas
// ============================================================================

export const ThemeModeSchema = z.enum(["light", "dark"]);
export type ThemeMode = z.infer<typeof ThemeModeSchema>;

export const AppLanguageSchema = z.enum(["en", "ru", "zh"]);
export type AppLanguage = z.infer<typeof AppLanguageSchema>;

export const AppConfigSchema = z.object({
  version: z.string().default("1.0.0"),
  vaultRoot: z.string().min(1),
  theme: ThemeModeSchema.default("dark"),
  language: AppLanguageSchema.default("en"),
  lastOpenedSubjectId: z.string().nullable().default(null),
  subjectOrder: z.array(z.string()).default([]),
  noteOrder: z.record(z.string(), z.array(z.string())).default({}),
  dailyGoalCards: z.number().int().min(1).default(20),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type AppConfig = z.infer<typeof AppConfigSchema>;

export const ActivityDaySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notesEdited: z.number().int().min(0).default(0),
  notesCompleted: z.number().int().min(0).default(0),
  cardsReviewed: z.number().int().min(0).default(0),
  quizzesTaken: z.number().int().min(0).default(0),
});

export type ActivityDay = z.infer<typeof ActivityDaySchema>;

export const ActivityLogSchema = z.object({
  version: z.string().default("1.0.0"),
  days: z.record(z.string(), ActivityDaySchema).default({}),
});

export type ActivityLog = z.infer<typeof ActivityLogSchema>;

// ============================================================================
// Exam / Test Builder & Attempt History Schemas
// ============================================================================

export const ExamQuestionTypeSchema = z.enum([
  "mcq",
  "true_false",
  "fill_blank",
  "scramble",
  "short_answer",
]);
export type ExamQuestionType = z.infer<typeof ExamQuestionTypeSchema>;

export const ExamQuestionBaseSchema = z.object({
  id: z.string().min(1),
  type: ExamQuestionTypeSchema,
  prompt: z.string().min(1, "Question prompt is required"),
  points: z.number().min(0.5).default(1),
  // MCQ
  options: z.array(z.string()).optional(),
  correctOptionIndex: z.number().int().min(0).optional(),
  // True / False
  correctBoolean: z.boolean().optional(),
  // Fill-in-the-blank
  acceptedAnswers: z.array(z.string()).optional(),
  // Sentence Scramble
  targetSentence: z.string().optional(),
  // Short Answer
  modelAnswer: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  // Metadata
  explanation: z.string().optional(),
  sourceTag: z.string().optional(),
});

export const ExamQuestionSchema = ExamQuestionBaseSchema.superRefine((q, ctx) => {
  if (q.type === "mcq") {
    const cleanOpts = (q.options ?? []).map((o) => o.trim()).filter(Boolean);
    if (cleanOpts.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "Multiple choice question requires at least 2 options.",
      });
    }
    if (
      q.correctOptionIndex === undefined ||
      q.correctOptionIndex < 0 ||
      q.correctOptionIndex >= (q.options?.length ?? 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["correctOptionIndex"],
        message: "Multiple choice question requires a valid correctOptionIndex.",
      });
    }
  } else if (q.type === "true_false") {
    if (typeof q.correctBoolean !== "boolean") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["correctBoolean"],
        message: "True/False question requires correctBoolean (true or false).",
      });
    }
  } else if (q.type === "fill_blank") {
    const valid = (q.acceptedAnswers ?? []).map((a) => a.trim()).filter(Boolean);
    if (valid.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["acceptedAnswers"],
        message: "Fill-in-the-blank question requires at least one accepted answer.",
      });
    }
  } else if (q.type === "scramble") {
    const tokens = (q.targetSentence ?? "").trim().split(/\s+/).filter(Boolean);
    if (tokens.length < 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetSentence"],
        message: "Sentence scramble requires a targetSentence with at least 3 words.",
      });
    }
  } else if (q.type === "short_answer") {
    if (!q.modelAnswer || !q.modelAnswer.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["modelAnswer"],
        message: "Short answer question requires a modelAnswer for grading.",
      });
    }
  }
});

export type ExamQuestion = z.infer<typeof ExamQuestionSchema>;

export const ExamAttemptAnswerSchema = z.object({
  questionId: z.string(),
  response: z.string(),
  isCorrect: z.boolean(),
  earnedPoints: z.number().min(0),
  maxPoints: z.number().min(0),
});

export type ExamAttemptAnswer = z.infer<typeof ExamAttemptAnswerSchema>;

export const ExamAttemptSchema = z.object({
  id: z.string().min(1),
  completedAt: z.string(),
  durationSeconds: z.number().int().min(0).default(0),
  earnedPoints: z.number().min(0),
  totalPoints: z.number().min(0),
  scorePct: z.number().min(0).max(100),
  passed: z.boolean(),
  answers: z.array(ExamAttemptAnswerSchema).default([]),
});

export type ExamAttempt = z.infer<typeof ExamAttemptSchema>;

export const ExamTestSchema = z.object({
  id: z.string().min(1),
  subjectId: z.string().min(1),
  title: z.string().min(1, "Test title is required"),
  description: z.string().default(""),
  timeLimitMinutes: z.number().int().min(0).default(15),
  passingScorePct: z.number().int().min(1).max(100).default(70),
  shuffleQuestions: z.boolean().default(false),
  questions: z.array(ExamQuestionSchema).default([]),
  attempts: z.array(ExamAttemptSchema).default([]),
  tags: z.array(z.string()).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type ExamTest = z.infer<typeof ExamTestSchema>;

export const RawImportExamQuestionSchema = z
  .object({
    id: z.string().min(1).optional(),
    type: ExamQuestionTypeSchema,
    prompt: z.string(),
    points: z.number().min(0.5).optional(),
    options: z.array(z.string()).optional(),
    correctOptionIndex: z.number().int().min(0).optional(),
    correctBoolean: z.boolean().optional(),
    acceptedAnswers: z.array(z.string()).optional(),
    targetSentence: z.string().optional(),
    modelAnswer: z.string().optional(),
    keywords: z.array(z.string()).optional(),
    explanation: z.string().optional(),
    sourceTag: z.string().optional(),
  })
  .transform((raw): ExamQuestion => ({
    id: raw.id || generateId(),
    type: raw.type,
    prompt: raw.prompt.trim(),
    points: raw.points ?? 1,
    options: raw.options?.map((o) => o.trim()),
    correctOptionIndex: raw.correctOptionIndex,
    correctBoolean: raw.correctBoolean,
    acceptedAnswers: raw.acceptedAnswers?.map((a) => a.trim()).filter(Boolean),
    targetSentence: raw.targetSentence?.trim(),
    modelAnswer: raw.modelAnswer?.trim(),
    keywords: raw.keywords?.map((k) => k.trim()).filter(Boolean),
    explanation: raw.explanation?.trim(),
    sourceTag: raw.sourceTag || "Imported JSON",
  }))
  .pipe(ExamQuestionSchema);

export const JsonImportExamSchema = z.object({
  title: z.string().min(1, "Exam JSON requires a 'title'."),
  description: z.string().optional(),
  timeLimitMinutes: z.number().int().min(0).optional(),
  passingScorePct: z.number().int().min(1).max(100).optional(),
  shuffleQuestions: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
  questions: z
    .array(RawImportExamQuestionSchema)
    .min(1, "Exam JSON must contain at least one question."),
});

// ============================================================================
// Domain / In-Memory Index Types
// ============================================================================

export interface SubjectNotebook {
  id: string;
  name: string;
  folderName: string;
  path: string;
  notes: Note[];
  decks: FlashcardDeck[];
  tests: ExamTest[];
}

export type AppMode = "overview" | "notes" | "flashcards" | "quiz" | "tests";
export type CardMasteryLevel = "new" | "learning" | "mastered";

export interface QuizQuestionBase {
  id: string;
  subjectId: string;
  sourceLabel: string;
}

export interface McqQuestion extends QuizQuestionBase {
  kind: "mcq";
  prompt: string;
  phonetic?: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
}

export interface FillBlankQuestion extends QuizQuestionBase {
  kind: "fill_blank";
  contextBefore: string;
  contextAfter: string;
  correctAnswer: string;
}

export interface SentenceScrambleQuestion extends QuizQuestionBase {
  kind: "scramble";
  promptHint: string;
  tokens: string[];
  correctSentence: string;
}

export type QuizQuestion = McqQuestion | FillBlankQuestion | SentenceScrambleQuestion;
