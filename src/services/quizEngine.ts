import {
  ExamQuestion,
  FillBlankQuestion,
  Flashcard,
  McqQuestion,
  NoteEntryLabel,
  QuizQuestion,
  SentenceScrambleQuestion,
  StructuredNoteEntry,
  SubjectNotebook,
  extractClozesFromText,
  generateId,
} from "@/types/schema";
import { shuffleArray } from "@/lib/utils";

export interface QuizGeneratorOptions {
  subjectIds: string[]; // empty => all subjects
  includeMcq: boolean;
  includeFillBlank: boolean;
  includeScramble: boolean;
  maxQuestions: number;
}

export interface QuizPoolStats {
  mcqAvailable: number;
  fillBlankAvailable: number;
  scrambleAvailable: number;
}

function stripHtmlToPlainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, ". ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizeSentence(sentence: string): string[] {
  return sentence
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0);
}

function guaranteedShuffle(tokens: string[]): string[] {
  if (tokens.length <= 1) return [...tokens];
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = shuffleArray(tokens);
    const same = candidate.every((t, i) => t === tokens[i]);
    if (!same) return candidate;
  }
  return [...tokens.slice(1), tokens[0]];
}

export function computeQuizPoolStats(
  allSubjects: SubjectNotebook[],
  subjectIds: string[]
): QuizPoolStats {
  const selected =
    subjectIds.length === 0
      ? allSubjects
      : allSubjects.filter((s) => subjectIds.includes(s.id));

  let mcqAvailable = 0;
  let fillBlankAvailable = 0;
  let scrambleAvailable = 0;

  const allVocabMeanings = new Set<string>();
  for (const sub of allSubjects) {
    for (const deck of sub.decks) {
      for (const card of deck.cards) {
        if (card.type === "vocabulary" && card.meaning?.trim()) {
          allVocabMeanings.add(card.meaning.trim());
        }
      }
    }
  }

  for (const subject of selected) {
    // Cloze Fill-in-the-blank from notes
    for (const note of subject.notes) {
      const sourceText = note.plainText?.trim() || stripHtmlToPlainText(note.contentHtml);
      fillBlankAvailable += extractClozesFromText(sourceText).length;
    }

    // Vocab MCQ + Sentence Scramble from decks
    const subjectVocabCards: Flashcard[] = [];
    for (const deck of subject.decks) {
      for (const card of deck.cards) {
        if (card.type === "vocabulary" && card.word && card.meaning) {
          subjectVocabCards.push(card);
        }
        const sentenceText =
          card.type === "sentence" ? card.sentence : card.exampleSentence;
        if (sentenceText && tokenizeSentence(sentenceText).length >= 4) {
          scrambleAvailable += 1;
        }
      }
    }

    if (allVocabMeanings.size >= 2) {
      mcqAvailable += subjectVocabCards.length;
    }
  }

  return { mcqAvailable, fillBlankAvailable, scrambleAvailable };
}

export function generateOfflineQuiz(
  allSubjects: SubjectNotebook[],
  options: QuizGeneratorOptions
): QuizQuestion[] {
  const selectedSubjects =
    options.subjectIds.length === 0
      ? allSubjects
      : allSubjects.filter((s) => options.subjectIds.includes(s.id));

  const globalVocabMeanings: string[] = [];
  for (const sub of allSubjects) {
    for (const deck of sub.decks) {
      for (const card of deck.cards) {
        if (card.type === "vocabulary" && card.meaning?.trim()) {
          globalVocabMeanings.push(card.meaning.trim());
        }
      }
    }
  }

  const mcqPool: McqQuestion[] = [];
  const fillBlankPool: FillBlankQuestion[] = [];
  const scramblePool: SentenceScrambleQuestion[] = [];

  for (const subject of selectedSubjects) {
    // 1. Multiple Choice Questions (1 correct meaning + 3 random distractors from same subject)
    if (options.includeMcq) {
      const subjectVocab: { card: Flashcard; deckName: string }[] = [];
      for (const deck of subject.decks) {
        for (const card of deck.cards) {
          if (card.type === "vocabulary" && card.word?.trim() && card.meaning?.trim()) {
            subjectVocab.push({ card, deckName: deck.name });
          }
        }
      }

      const subjectMeanings = Array.from(
        new Set(subjectVocab.map((v) => v.card.meaning!.trim()))
      );

      for (const { card, deckName } of subjectVocab) {
        const correct = card.meaning!.trim();
        let distractorCandidates = subjectMeanings.filter((m) => m !== correct);

        // If fewer than 3 distractors in the same subject, supplement from other subjects
        if (distractorCandidates.length < 3) {
          const extras = Array.from(new Set(globalVocabMeanings)).filter(
            (m) => m !== correct && !distractorCandidates.includes(m)
          );
          distractorCandidates = [...distractorCandidates, ...shuffleArray(extras)];
        }

        const distractors = shuffleArray(distractorCandidates).slice(0, 3);
        if (distractors.length === 0) continue; // Need at least 2 options

        mcqPool.push({
          id: generateId(),
          kind: "mcq",
          subjectId: subject.id,
          sourceLabel: `${subject.name} • ${deckName}`,
          prompt: card.word!.trim(),
          phonetic: card.phonetic,
          options: shuffleArray([correct, ...distractors]),
          correctAnswer: correct,
          explanation: card.exampleSentence
            ? `Example: "${card.exampleSentence}"`
            : card.usageNotes,
        });
      }
    }

    // 2. Fill-in-the-Blank from {{cloze::...}} inside notes/
    if (options.includeFillBlank) {
      for (const note of subject.notes) {
        const sourceText = note.plainText?.trim() || stripHtmlToPlainText(note.contentHtml);
        const clozes = extractClozesFromText(sourceText);
        for (const seg of clozes) {
          fillBlankPool.push({
            id: generateId(),
            kind: "fill_blank",
            subjectId: subject.id,
            sourceLabel: `${subject.name} • ${note.title}`,
            contextBefore: seg.contextBefore,
            contextAfter: seg.contextAfter,
            correctAnswer: seg.answer,
          });
        }
      }
    }

    // 3. Sentence Scramble from example sentences & sentence cards inside decks/
    if (options.includeScramble) {
      for (const deck of subject.decks) {
        for (const card of deck.cards) {
          const sentence =
            card.type === "sentence"
              ? card.sentence?.trim()
              : card.exampleSentence?.trim();
          if (!sentence) continue;

          const tokens = tokenizeSentence(sentence);
          if (tokens.length < 4 || tokens.length > 26) continue;

          const promptHint =
            card.type === "sentence"
              ? card.grammarStructure || card.translation || card.explanation || "Arrange the words into a grammatically correct sentence."
              : `Use "${card.word}" (${card.meaning})`;

          scramblePool.push({
            id: generateId(),
            kind: "scramble",
            subjectId: subject.id,
            sourceLabel: `${subject.name} • ${deck.name}`,
            promptHint,
            tokens: guaranteedShuffle(tokens),
            correctSentence: tokens.join(" "),
          });
        }
      }
    }
  }

  // Balance question types fairly when building the quiz
  const buckets = [
    shuffleArray(mcqPool),
    shuffleArray(fillBlankPool),
    shuffleArray(scramblePool),
  ].filter((b) => b.length > 0);

  const selected: QuizQuestion[] = [];
  let cursor = 0;
  while (selected.length < options.maxQuestions && buckets.some((b) => b.length > 0)) {
    const bucket = buckets[cursor % buckets.length];
    if (bucket.length > 0) {
      const next = bucket.pop();
      if (next) selected.push(next);
    }
    cursor++;
  }

  return shuffleArray(selected);
}

export function tokenizeAndShuffleSentence(sentence: string): string[] {
  return guaranteedShuffle(tokenizeSentence(sentence));
}

export interface AutoExamGenConfig {
  includeMcq: boolean;
  includeTrueFalse: boolean;
  includeFillBlank: boolean;
  includeScramble: boolean;
  maxQuestions: number;
  pointsPerQuestion: number;
}

/**
 * Generates editable ExamQuestion objects from a subject's notes/ and decks/
 * so users can review, customize, mix with manual questions, and save to tests/.
 */
export function generateExamQuestionsFromSubject(
  allSubjects: SubjectNotebook[],
  subject: SubjectNotebook,
  config: AutoExamGenConfig
): ExamQuestion[] {
  const results: ExamQuestion[] = [];
  const baseQuiz = generateOfflineQuiz(allSubjects, {
    subjectIds: [subject.id],
    includeMcq: config.includeMcq,
    includeFillBlank: config.includeFillBlank,
    includeScramble: config.includeScramble,
    maxQuestions: Math.max(config.maxQuestions * 2, 24),
  });

  for (const q of baseQuiz) {
    if (q.kind === "mcq") {
      const correctIdx = q.options.findIndex((o) => o === q.correctAnswer);
      results.push({
        id: generateId(),
        type: "mcq",
        prompt: q.phonetic
          ? `What is the meaning of "${q.prompt}" (${q.phonetic})?`
          : `What is the meaning of "${q.prompt}"?`,
        points: config.pointsPerQuestion,
        options: q.options,
        correctOptionIndex: Math.max(0, correctIdx),
        explanation: q.explanation,
        sourceTag: "Auto • Deck",
      });
    } else if (q.kind === "fill_blank") {
      results.push({
        id: generateId(),
        type: "fill_blank",
        prompt: `${q.contextBefore} _____ ${q.contextAfter}`.replace(/\s+/g, " ").trim(),
        points: config.pointsPerQuestion,
        acceptedAnswers: [q.correctAnswer],
        explanation: `Extracted from ${q.sourceLabel}`,
        sourceTag: "Auto • Notes",
      });
    } else if (q.kind === "scramble") {
      results.push({
        id: generateId(),
        type: "scramble",
        prompt: q.promptHint,
        points: config.pointsPerQuestion,
        targetSentence: q.correctSentence,
        explanation: `Correct sentence: "${q.correctSentence}"`,
        sourceTag: "Auto • Deck",
      });
    }
  }

  // Generate True/False statements from vocabulary definitions
  if (config.includeTrueFalse) {
    const vocabCards: Flashcard[] = [];
    for (const deck of subject.decks) {
      for (const card of deck.cards) {
        if (card.type === "vocabulary" && card.word?.trim() && card.meaning?.trim()) {
          vocabCards.push(card);
        }
      }
    }
    const shuffledVocab = shuffleArray(vocabCards);
    for (let i = 0; i < shuffledVocab.length; i++) {
      const card = shuffledVocab[i];
      const makeTrue = i % 2 === 0 || vocabCards.length < 2;
      if (makeTrue) {
        results.push({
          id: generateId(),
          type: "true_false",
          prompt: `"${card.word}" means: ${card.meaning}`,
          points: config.pointsPerQuestion,
          correctBoolean: true,
          explanation: card.exampleSentence
            ? `True. Example: "${card.exampleSentence}"`
            : `True definition of "${card.word}".`,
          sourceTag: "Auto • Deck",
        });
      } else {
        const other = vocabCards.find((c) => c.id !== card.id && c.meaning !== card.meaning);
        if (!other) continue;
        results.push({
          id: generateId(),
          type: "true_false",
          prompt: `"${card.word}" means: ${other.meaning}`,
          points: config.pointsPerQuestion,
          correctBoolean: false,
          explanation: `False. "${card.word}" actually means: ${card.meaning}`,
          sourceTag: "Auto • Deck",
        });
      }
    }
  }

  return shuffleArray(results).slice(0, config.maxQuestions);
}

// ============================================================================
// Structured-Note Multiple Choice Engine (for Quiz & Timed Test)
// ============================================================================

export interface NoteMcqItem {
  id: string;
  noteId: string;
  noteTitle: string;
  label: NoteEntryLabel;
  prompt: string;
  phonetic?: string;
  options: string[];
  correctAnswer: string;
  example?: string;
}

export function getEligibleNoteEntries(
  subject: SubjectNotebook,
  noteIds: string[],
  labelFilter: "all" | NoteEntryLabel = "all"
): { entry: StructuredNoteEntry; noteId: string; noteTitle: string }[] {
  const targetNotes =
    noteIds.length === 0
      ? subject.notes
      : subject.notes.filter((n) => noteIds.includes(n.id));

  const items: { entry: StructuredNoteEntry; noteId: string; noteTitle: string }[] = [];
  for (const note of targetNotes) {
    for (const entry of note.entries ?? []) {
      if (!entry.term.trim() || !entry.meaning.trim()) continue;
      if (labelFilter !== "all" && entry.label !== labelFilter) continue;
      items.push({ entry, noteId: note.id, noteTitle: note.title });
    }
  }
  return items;
}

export function generateNoteMcqQuestions(
  allSubjects: SubjectNotebook[],
  subject: SubjectNotebook,
  options: {
    noteIds: string[]; // empty => all notes in subject
    labelFilter?: "all" | NoteEntryLabel;
    maxQuestions: number | "all";
  }
): NoteMcqItem[] {
  const eligible = getEligibleNoteEntries(
    subject,
    options.noteIds,
    options.labelFilter ?? "all"
  );
  if (eligible.length === 0) return [];

  // Pool of distractor meanings: prioritize selected notes -> same subject -> all subjects -> decks fallback
  const selectedMeanings = Array.from(
    new Set(eligible.map((item) => item.entry.meaning.trim()))
  );

  const subjectMeanings = Array.from(
    new Set(
      subject.notes.flatMap((n) =>
        (n.entries ?? [])
          .map((e) => e.meaning.trim())
          .filter(Boolean)
      )
    )
  );

  const globalMeanings = Array.from(
    new Set(
      allSubjects.flatMap((s) => [
        ...s.notes.flatMap((n) =>
          (n.entries ?? []).map((e) => e.meaning.trim()).filter(Boolean)
        ),
        ...s.decks.flatMap((d) =>
          d.cards.map((c) => (c.meaning || c.explanation || "").trim()).filter(Boolean)
        ),
      ])
    )
  );

  const shuffled = shuffleArray(eligible);
  const limit =
    options.maxQuestions === "all"
      ? shuffled.length
      : Math.min(options.maxQuestions, shuffled.length);

  const questions: NoteMcqItem[] = [];

  for (const { entry, noteId, noteTitle } of shuffled.slice(0, limit)) {
    const correct = entry.meaning.trim();
    const distractorSet: string[] = [];

    const addFromPool = (pool: string[]) => {
      for (const candidate of shuffleArray(pool)) {
        if (distractorSet.length >= 3) break;
        if (candidate !== correct && !distractorSet.includes(candidate)) {
          distractorSet.push(candidate);
        }
      }
    };

    addFromPool(selectedMeanings);
    if (distractorSet.length < 3) addFromPool(subjectMeanings);
    if (distractorSet.length < 3) addFromPool(globalMeanings);

    // Need at least 2 total options for a multiple-choice question
    if (distractorSet.length === 0) continue;

    questions.push({
      id: generateId(),
      noteId,
      noteTitle,
      label: entry.label,
      prompt: entry.term.trim(),
      phonetic: entry.phonetic.trim() || undefined,
      options: shuffleArray([correct, ...distractorSet]),
      correctAnswer: correct,
      example: entry.example.trim() || undefined,
    });
  }

  return questions;
}

