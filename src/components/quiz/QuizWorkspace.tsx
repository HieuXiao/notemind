import React from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Keyboard,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
  Zap,
} from "lucide-react";
import { NoteEntryLabel, SubjectNotebook } from "@/types/schema";
import { Translations } from "@/lib/i18n";
import {
  NoteMcqItem,
  generateNoteMcqQuestions,
  getEligibleNoteEntries,
} from "@/services/quizEngine";
import { cn, getDigitFromKeyEvent } from "@/lib/utils";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface QuizWorkspaceProps {
  allSubjects: SubjectNotebook[];
  subject: SubjectNotebook;
  t: Translations;
  onRecordQuizCompleted: () => Promise<void>;
}

type NoteSelectionMode = "single" | "custom" | "all";
type QuizCountOption = 15 | 30 | 60 | "all";

interface AnswerRecord {
  question: NoteMcqItem;
  chosen: string;
  correct: boolean;
}

const QUIZ_COUNTS: QuizCountOption[] = [15, 30, 60, "all"];

const LABEL_BADGE: Record<NoteEntryLabel, { name: string; cls: string }> = {
  0: { name: "None", cls: "bg-slate-500/15 text-slate-600 dark:text-slate-300" },
  1: { name: "Word", cls: "bg-primary/15 text-primary" },
  2: { name: "Concept", cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  3: { name: "Formula", cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
};

export const QuizWorkspace: React.FC<QuizWorkspaceProps> = ({
  allSubjects,
  subject,
  t,
  onRecordQuizCompleted,
}) => {
  const [selectionMode, setSelectionMode] = React.useState<NoteSelectionMode>("all");
  const [singleNoteId, setSingleNoteId] = React.useState<string>(
    subject.notes[0]?.id ?? ""
  );
  const [customNoteIds, setCustomNoteIds] = React.useState<string[]>(() =>
    subject.notes.map((n) => n.id)
  );
  const [labelFilter, setLabelFilter] = React.useState<"all" | NoteEntryLabel>("all");
  const [questionCount, setQuestionCount] = React.useState<QuizCountOption>(15);

  const [questions, setQuestions] = React.useState<NoteMcqItem[] | null>(null);
  const [currentIdx, setCurrentIdx] = React.useState(0);
  const [selectedOption, setSelectedOption] = React.useState<string | null>(null);
  const [checked, setChecked] = React.useState(false);
  const [records, setRecords] = React.useState<AnswerRecord[]>([]);

  React.useEffect(() => {
    setQuestions(null);
    setSingleNoteId(subject.notes[0]?.id ?? "");
    setCustomNoteIds(subject.notes.map((n) => n.id));
  }, [subject.id, subject.notes]);

  const effectiveNoteIds = React.useMemo(() => {
    if (selectionMode === "all") return [];
    if (selectionMode === "single") return singleNoteId ? [singleNoteId] : [];
    return customNoteIds;
  }, [selectionMode, singleNoteId, customNoteIds]);

  const eligibleEntries = React.useMemo(() => {
    if (selectionMode === "single" && !singleNoteId) return [];
    if (selectionMode === "custom" && customNoteIds.length === 0) return [];
    return getEligibleNoteEntries(subject, effectiveNoteIds, labelFilter);
  }, [selectionMode, singleNoteId, customNoteIds, subject, effectiveNoteIds, labelFilter]);

  const entryStats = React.useMemo(() => {
    let word = 0;
    let concept = 0;
    let formula = 0;
    for (const item of eligibleEntries) {
      if (item.entry.label === 1) word++;
      else if (item.entry.label === 2) concept++;
      else if (item.entry.label === 3) formula++;
    }
    return { word, concept, formula };
  }, [eligibleEntries]);

  const actualQuestionCount =
    questionCount === "all"
      ? eligibleEntries.length
      : Math.min(questionCount, eligibleEntries.length);

  const toggleCustomNote = (id: string) => {
    setCustomNoteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleStartQuiz = () => {
    if (eligibleEntries.length === 0) return;
    const generated = generateNoteMcqQuestions(allSubjects, subject, {
      noteIds: effectiveNoteIds,
      labelFilter,
      maxQuestions: questionCount,
    });
    if (generated.length === 0) return;
    setQuestions(generated);
    setCurrentIdx(0);
    setSelectedOption(null);
    setChecked(false);
    setRecords([]);
  };

  const currentQuestion = questions ? questions[currentIdx] ?? null : null;

  const handleCheckAnswer = React.useCallback(() => {
    if (!currentQuestion || !selectedOption || checked) return;
    const isCorrect = selectedOption === currentQuestion.correctAnswer;
    setChecked(true);
    setRecords((prev) => [
      ...prev,
      { question: currentQuestion, chosen: selectedOption, correct: isCorrect },
    ]);
  }, [currentQuestion, selectedOption, checked]);

  const handleNext = React.useCallback(async () => {
    if (!questions) return;
    const nextIdx = currentIdx + 1;
    if (nextIdx >= questions.length) {
      setCurrentIdx(nextIdx);
      await onRecordQuizCompleted();
    } else {
      setCurrentIdx(nextIdx);
      setSelectedOption(null);
      setChecked(false);
    }
  }, [questions, currentIdx, onRecordQuizCompleted]);

  React.useEffect(() => {
    if (!currentQuestion) return;
    const onKey = (e: KeyboardEvent) => {
      const digit = getDigitFromKeyEvent(e);
      if (!checked && digit !== null && digit >= 1 && digit <= 4) {
        const opt = currentQuestion.options[digit - 1];
        if (opt) {
          e.preventDefault();
          setSelectedOption(opt);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (!checked && selectedOption) {
          handleCheckAnswer();
        } else if (checked) {
          void handleNext();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [currentQuestion, checked, selectedOption, handleCheckAnswer, handleNext]);

  if (!questions) {
    return (
      <div className="flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden bg-background">
        <div className="flex-1 overflow-y-auto stable-scroll p-6">
          <div className="w-full h-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="rounded-xl border border-primary/25 bg-gradient-to-r from-primary/12 via-accent/60 to-card p-5 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-primary" />
                    <h2 className="text-lg font-bold tracking-tight">
                      {t.quizTitle(subject.name)}
                    </h2>
                  </div>
                  <p className="text-xs text-muted-foreground">{t.quizSubtitle}</p>
                </div>
                <Badge variant="default" className="shrink-0 px-3 py-1 text-xs">
                  {t.quizReadyBadge(eligibleEntries.length)}
                </Badge>
              </div>

              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">{t.quizStep1Title}</h3>
                  <span className="text-xs text-muted-foreground">
                    {t.notesCountBadge(subject.notes.length)}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: "single", label: t.sourceSingleNote },
                      { id: "custom", label: t.sourceCustomNotes },
                      { id: "all", label: t.sourceAllNotes },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectionMode(m.id)}
                      className={cn(
                        "rounded-lg border px-3 py-2.5 text-sm font-semibold transition-all",
                        selectionMode === m.id
                          ? "border-primary bg-primary text-primary-foreground shadow-xs"
                          : "border-border bg-background text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                      )}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {subject.notes.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                    {t.noNotesInSubject(subject.name)}
                  </div>
                ) : selectionMode === "single" ? (
                  <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto stable-scroll pr-1">
                    {subject.notes.map((n) => {
                      const count = getEligibleNoteEntries(subject, [n.id], labelFilter).length;
                      const active = singleNoteId === n.id;
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => setSingleNoteId(n.id)}
                          className={cn(
                            "flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors",
                            active
                              ? "border-primary bg-accent text-accent-foreground font-semibold"
                              : "border-border hover:bg-secondary/50"
                          )}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <FileText className="h-4 w-4 text-primary shrink-0" />
                            <span className="truncate">{n.title}</span>
                          </span>
                          <Badge variant="secondary">{t.itemsCount(count)}</Badge>
                        </button>
                      );
                    })}
                  </div>
                ) : selectionMode === "custom" ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{t.selectedNotesCount(customNoteIds.length, subject.notes.length)}</span>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => setCustomNoteIds(subject.notes.map((n) => n.id))}
                          className="text-primary hover:underline font-medium"
                        >
                          {t.selectAll}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCustomNoteIds([])}
                          className="hover:underline"
                        >
                          {t.clearSelection}
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto stable-scroll pr-1">
                      {subject.notes.map((n) => {
                        const checkedNote = customNoteIds.includes(n.id);
                        const count = getEligibleNoteEntries(subject, [n.id], labelFilter).length;
                        return (
                          <label
                            key={n.id}
                            className={cn(
                              "flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm cursor-pointer transition-colors",
                              checkedNote
                                ? "border-primary/45 bg-accent/60"
                                : "border-border hover:bg-secondary/40"
                            )}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={checkedNote}
                                onChange={() => toggleCustomNote(n.id)}
                                className="h-4 w-4 rounded accent-primary"
                              />
                              <span className="truncate font-medium">{n.title}</span>
                            </span>
                            <Badge variant="secondary">{t.itemsCount(count)}</Badge>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-primary/20 bg-accent/40 px-4 py-3 text-xs text-foreground">
                    {t.usingAllNotesInfo(subject.notes.length, subject.name)}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border/70">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t.filterByLabel}
                  </span>
                  {(
                    [
                      { id: "all", label: t.filterAll },
                      { id: 1, label: `1 · ${t.labelWord}` },
                      { id: 2, label: `2 · ${t.labelConcept}` },
                      { id: 3, label: `3 · ${t.labelFormula}` },
                      { id: 0, label: `0 · ${t.labelNone}` },
                    ] as const
                  ).map((item) => (
                    <button
                      key={String(item.id)}
                      type="button"
                      onClick={() => setLabelFilter(item.id)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        labelFilter === item.id
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </Card>

              <Card className="p-5 space-y-3">
                <h3 className="text-sm font-bold">{t.quizStep2Title}</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {QUIZ_COUNTS.map((val) => (
                    <button
                      key={String(val)}
                      type="button"
                      onClick={() => setQuestionCount(val)}
                      className={cn(
                        "rounded-xl border py-3 text-sm font-bold transition-all",
                        questionCount === val
                          ? "border-primary bg-primary text-primary-foreground shadow-xs"
                          : "border-border bg-background text-foreground hover:bg-secondary/60"
                      )}
                    >
                      {t.quizCountLabel(val)}
                    </button>
                  ))}
                </div>
              </Card>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <Card className="p-5 space-y-4 border-primary/30 bg-card">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Layers className="h-4 w-4 text-primary" />
                    {t.quizSummaryTitle}
                  </h3>
                  <Badge variant="default">{t.quizQuestionsBadge(actualQuestionCount)}</Badge>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-lg border border-border bg-secondary/40 p-3 text-center">
                    <div className="text-lg font-bold text-primary tabular-nums">
                      {entryStats.word}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{t.labelWord}</div>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary/40 p-3 text-center">
                    <div className="text-lg font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                      {entryStats.concept}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{t.labelConcept}</div>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary/40 p-3 text-center">
                    <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {entryStats.formula}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{t.labelFormula}</div>
                  </div>
                </div>

                <Button
                  size="lg"
                  className="w-full"
                  disabled={actualQuestionCount === 0}
                  onClick={handleStartQuiz}
                >
                  <Play className="h-4 w-4" />
                  {t.quizStartBtn(actualQuestionCount)}
                </Button>

                {eligibleEntries.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center">
                    {t.quizNeedEntriesHint}
                  </p>
                )}
              </Card>

              <Card className="overflow-hidden">
                <div className="border-b border-border px-5 py-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-primary" />
                    {t.quizPreviewTitle(Math.min(6, eligibleEntries.length), eligibleEntries.length)}
                  </h3>
                </div>
                {eligibleEntries.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground">
                    {t.quizPreviewEmpty}
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {eligibleEntries.slice(0, 6).map(({ entry }) => (
                      <div
                        key={entry.id}
                        className="px-5 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-foreground truncate">
                            {entry.term}
                          </div>
                          <div className="text-muted-foreground truncate">
                            {entry.meaning}
                          </div>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium",
                            LABEL_BADGE[entry.label].cls
                          )}
                        >
                          {LABEL_BADGE[entry.label].name}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
        </div>

        <div className="h-12 shrink-0 border-t border-border bg-muted/40 px-5 flex items-center justify-between text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Keyboard className="h-3.5 w-3.5 text-primary" />
            {t.quizFooterHint}
          </span>
          <span className="hidden sm:inline font-medium text-primary">{subject.name}</span>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    const correctCount = records.filter((r) => r.correct).length;
    const scorePct = Math.round((correctCount / Math.max(1, records.length)) * 100);

    return (
      <div className="flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden bg-background">
        <div className="flex-1 overflow-y-auto stable-scroll p-6">
          <div className="w-full max-w-5xl mx-auto space-y-5">
            <Card className="p-6 flex flex-wrap items-center justify-between gap-4 border-primary/30">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                  <Trophy className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">
                    {t.quizDoneHeading(scorePct)}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {t.quizDoneSubtitle(correctCount, records.length, subject.name)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Button onClick={handleStartQuiz}>
                  <RotateCcw className="h-4 w-4" />
                  {t.quizRetryBtn}
                </Button>
                <Button variant="outline" onClick={() => setQuestions(null)}>
                  {t.quizChangeSettings}
                </Button>
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {records.map((rec, i) => (
                <Card
                  key={rec.question.id}
                  className={cn(
                    "p-4 border-l-4 space-y-1.5",
                    rec.correct ? "border-l-emerald-500" : "border-l-rose-500"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">
                        {t.quizQuestionNum(i + 1)}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-medium",
                          LABEL_BADGE[rec.question.label].cls
                        )}
                      >
                        {LABEL_BADGE[rec.question.label].name}
                      </span>
                    </div>
                    {rec.correct ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                    )}
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-base font-bold">{rec.question.prompt}</span>
                    {rec.question.phonetic && (
                      <span className="font-mono text-xs text-muted-foreground">
                        {rec.question.phonetic}
                      </span>
                    )}
                  </div>
                  <div className="text-xs space-y-0.5">
                    <div>
                      <span className="text-muted-foreground">{t.quizYourAnswer} </span>
                      <span
                        className={cn(
                          "font-medium",
                          rec.correct
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        )}
                      >
                        {rec.chosen}
                      </span>
                    </div>
                    {!rec.correct && (
                      <div>
                        <span className="text-muted-foreground">{t.quizCorrectAnswer} </span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {rec.question.correctAnswer}
                        </span>
                      </div>
                    )}
                    {rec.question.example && (
                      <div className="italic text-muted-foreground">
                        {t.quizExamplePrefix} {rec.question.example}
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const progressPct = Math.round(
    ((currentIdx + (checked ? 1 : 0)) / questions.length) * 100
  );

  return (
    <div className="flex flex-1 flex-col min-w-0 min-h-0">
      <div className="flex items-center justify-between border-b border-border px-6 py-3 bg-card/50">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setQuestions(null)}>
            {t.quizExit}
          </Button>
          <span className="text-border">|</span>
          <span className="text-xs font-medium text-muted-foreground">
            {t.quizQuestionProgress(currentIdx + 1, questions.length)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-44 h-2 rounded-full bg-secondary overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-xs font-mono text-primary font-semibold">
            {progressPct}%
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto stable-scroll flex flex-col items-center justify-center p-6">
        <Card className="w-full max-w-3xl p-6 md:p-8 space-y-6 shadow-md border-primary/20">
          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                LABEL_BADGE[currentQuestion.label].cls
              )}
            >
              {LABEL_BADGE[currentQuestion.label].name}
            </span>
            <span className="text-xs text-muted-foreground truncate">
              {currentQuestion.noteTitle}
            </span>
          </div>

          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
              {t.quizPromptHint}
            </p>
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h3 className="text-2xl font-bold tracking-tight">
                {currentQuestion.prompt}
              </h3>
              {currentQuestion.phonetic && (
                <span className="font-mono text-sm text-primary">
                  {currentQuestion.phonetic}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {currentQuestion.options.map((opt, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const chosen = selectedOption === opt;
              const isCorrectOpt = opt === currentQuestion.correctAnswer;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={checked}
                  onClick={() => setSelectedOption(opt)}
                  className={cn(
                    "w-full text-left rounded-xl border p-4 text-sm transition-all flex items-start gap-3",
                    !checked &&
                      chosen &&
                      "border-primary bg-accent ring-1 ring-primary",
                    !checked && !chosen && "border-border hover:bg-secondary/60",
                    checked &&
                      isCorrectOpt &&
                      "border-emerald-500 bg-emerald-500/12 text-foreground",
                    checked &&
                      chosen &&
                      !isCorrectOpt &&
                      "border-rose-500 bg-rose-500/12 text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold",
                      !checked && chosen
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground"
                    )}
                  >
                    {letter}
                  </span>
                  <span className="leading-relaxed">{opt}</span>
                </button>
              );
            })}
          </div>

          {checked && (
            <div
              className={cn(
                "rounded-xl border p-4 text-sm space-y-1",
                selectedOption === currentQuestion.correctAnswer
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              )}
            >
              <div className="flex items-center gap-2 font-semibold">
                {selectedOption === currentQuestion.correctAnswer ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    {t.quizCorrectMsg}
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4" />
                    {t.quizWrongMsg}
                  </>
                )}
              </div>
              {currentQuestion.example && (
                <p className="text-xs text-muted-foreground">
                  {t.quizExamplePrefix} <em>{currentQuestion.example}</em>
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-border">
            <span className="text-xs text-muted-foreground">{t.quizKeyHint}</span>
            {!checked ? (
              <Button disabled={!selectedOption} onClick={handleCheckAnswer}>
                <Sparkles className="h-4 w-4" />
                {t.quizCheckBtn}
              </Button>
            ) : (
              <Button onClick={() => void handleNext()}>
                {currentIdx + 1 >= questions.length
                  ? t.quizViewResultsBtn
                  : t.quizNextBtn}
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
