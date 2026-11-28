import React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  History,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Trophy,
  XCircle,
} from "lucide-react";
import {
  ExamAttempt,
  ExamQuestion,
  ExamTest,
  NoteEntryLabel,
  SubjectNotebook,
  generateId,
  nowIso,
} from "@/types/schema";
import { Translations } from "@/lib/i18n";
import {
  NoteMcqItem,
  generateNoteMcqQuestions,
  getEligibleNoteEntries,
} from "@/services/quizEngine";
import { cn } from "@/lib/utils";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface TestsWorkspaceProps {
  allSubjects: SubjectNotebook[];
  subject: SubjectNotebook;
  t: Translations;
  onSaveTest: (test: ExamTest) => Promise<void>;
  onRecordTestCompleted: () => Promise<void>;
}

const TIME_OPTIONS = [5, 15, 30, 60] as const;
const QUESTION_COUNT_OPTIONS = [10, 20, 40, 60] as const;

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const TestsWorkspace: React.FC<TestsWorkspaceProps> = ({
  allSubjects,
  subject,
  t,
  onSaveTest,
  onRecordTestCompleted,
}) => {
  const [timeMinutes, setTimeMinutes] = React.useState<(typeof TIME_OPTIONS)[number]>(15);
  const [questionCount, setQuestionCount] =
    React.useState<(typeof QUESTION_COUNT_OPTIONS)[number]>(20);
  const [selectedNoteIds, setSelectedNoteIds] = React.useState<string[]>(() =>
    subject.notes.map((n) => n.id)
  );
  const [labelFilter, setLabelFilter] = React.useState<"all" | NoteEntryLabel>("all");

  const [sessionQuestions, setSessionQuestions] = React.useState<NoteMcqItem[] | null>(
    null
  );
  const [currentIdx, setCurrentIdx] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [flagged, setFlagged] = React.useState<Record<string, boolean>>({});
  const [elapsedSeconds, setElapsedSeconds] = React.useState(0);
  const [result, setResult] = React.useState<{
    correctCount: number;
    totalCount: number;
    scorePct: number;
    passed: boolean;
    durationSeconds: number;
  } | null>(null);

  React.useEffect(() => {
    setSessionQuestions(null);
    setResult(null);
    setSelectedNoteIds(subject.notes.map((n) => n.id));
  }, [subject.id, subject.notes]);

  const eligibleEntries = React.useMemo(() => {
    if (selectedNoteIds.length === 0) return [];
    return getEligibleNoteEntries(subject, selectedNoteIds, labelFilter);
  }, [subject, selectedNoteIds, labelFilter]);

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

  const actualCount = Math.min(questionCount, eligibleEntries.length);
  const totalLimitSeconds = timeMinutes * 60;
  const remainingSeconds = Math.max(0, totalLimitSeconds - elapsedSeconds);

  const answersRef = React.useRef(answers);
  answersRef.current = answers;
  const elapsedRef = React.useRef(elapsedSeconds);
  elapsedRef.current = elapsedSeconds;
  const finalizedRef = React.useRef(false);

  const finalizeTest = React.useCallback(async () => {
    if (!sessionQuestions || finalizedRef.current) return;
    finalizedRef.current = true;

    let correctCount = 0;
    const examQuestions: ExamQuestion[] = [];
    const attemptAnswers = sessionQuestions.map((q) => {
      const chosen = answersRef.current[q.id] ?? "";
      const isCorrect = chosen === q.correctAnswer;
      if (isCorrect) correctCount++;

      const correctOptIdx = Math.max(
        0,
        q.options.findIndex((o) => o === q.correctAnswer)
      );
      examQuestions.push({
        id: q.id,
        type: "mcq",
        prompt: q.phonetic ? `${q.prompt} (${q.phonetic})` : q.prompt,
        points: 1,
        options: q.options,
        correctOptionIndex: correctOptIdx,
        explanation: q.example ? `${t.quizExamplePrefix} ${q.example}` : undefined,
        sourceTag: q.noteTitle,
      });

      return {
        questionId: q.id,
        response: chosen,
        isCorrect,
        earnedPoints: isCorrect ? 1 : 0,
        maxPoints: 1,
      };
    });

    const totalCount = sessionQuestions.length;
    const scorePct =
      totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
    const passed = scorePct >= 70;
    const durationSeconds = Math.min(totalLimitSeconds, elapsedRef.current);

    setResult({
      correctCount,
      totalCount,
      scorePct,
      passed,
      durationSeconds,
    });

    const now = nowIso();
    const attempt: ExamAttempt = {
      id: generateId(),
      completedAt: now,
      durationSeconds,
      earnedPoints: correctCount,
      totalPoints: totalCount,
      scorePct,
      passed,
      answers: attemptAnswers,
    };

    const recordedTest: ExamTest = {
      id: generateId(),
      subjectId: subject.id,
      title: `Test ${subject.name} (${timeMinutes}m · ${totalCount} Qs)`,
      description: `Timed test (${timeMinutes} min, ${totalCount} questions).`,
      timeLimitMinutes: timeMinutes,
      passingScorePct: 70,
      shuffleQuestions: true,
      questions: examQuestions,
      attempts: [attempt],
      tags: [`${timeMinutes}m`, `${totalCount}-qs`],
      createdAt: now,
      updatedAt: now,
    };

    await onSaveTest(recordedTest);
    await onRecordTestCompleted();
  }, [
    sessionQuestions,
    totalLimitSeconds,
    subject.id,
    subject.name,
    timeMinutes,
    onSaveTest,
    onRecordTestCompleted,
    t.quizExamplePrefix,
  ]);

  React.useEffect(() => {
    if (!sessionQuestions || result) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (next >= totalLimitSeconds) {
          window.clearInterval(timer);
          void finalizeTest();
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sessionQuestions, result, totalLimitSeconds, finalizeTest]);

  const handleStartTest = () => {
    if (eligibleEntries.length === 0) return;
    const generated = generateNoteMcqQuestions(allSubjects, subject, {
      noteIds: selectedNoteIds,
      labelFilter,
      maxQuestions: questionCount,
    });
    if (generated.length === 0) return;
    finalizedRef.current = false;
    setSessionQuestions(generated);
    setCurrentIdx(0);
    setAnswers({});
    setFlagged({});
    setElapsedSeconds(0);
    setResult(null);
  };

  const toggleNoteScope = (noteId: string) => {
    setSelectedNoteIds((prev) =>
      prev.includes(noteId) ? prev.filter((id) => id !== noteId) : [...prev, noteId]
    );
  };

  const recentHistory = React.useMemo(() => {
    return subject.tests.filter((item) => item.attempts.length > 0).slice(0, 8);
  }, [subject.tests]);

  if (!sessionQuestions) {
    return (
      <div className="flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden bg-background">
        <div className="flex-1 overflow-y-auto stable-scroll p-6">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">{t.quizStep1Title}</h3>
                  <span className="text-xs text-muted-foreground">
                    {t.notesCountBadge(subject.notes.length)}
                  </span>
                </div>

                {subject.notes.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                    {t.noNotesInSubject(subject.name)}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{t.selectedNotesCount(selectedNoteIds.length, subject.notes.length)}</span>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedNoteIds(subject.notes.map((n) => n.id))}
                          className="text-primary hover:underline font-medium"
                        >
                          {t.selectAll}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedNoteIds([])}
                          className="hover:underline"
                        >
                          {t.clearSelection}
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto stable-scroll pr-1">
                      {subject.notes.map((n) => {
                        const checkedNote = selectedNoteIds.includes(n.id);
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
                                onChange={() => toggleNoteScope(n.id)}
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

              <Card className="p-5 space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <Clock className="h-4 w-4 text-primary" />
                    {t.testDurationLabel}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {TIME_OPTIONS.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setTimeMinutes(mins)}
                        className={cn(
                          "rounded-xl border py-2.5 text-sm font-bold transition-all",
                          timeMinutes === mins
                            ? "border-primary bg-primary text-primary-foreground shadow-xs"
                            : "border-border bg-background text-foreground hover:bg-secondary/60"
                        )}
                      >
                        {t.testMinutesLabel(mins)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-border/70">
                  <div className="text-sm font-bold">{t.quizStep2Title}</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {QUESTION_COUNT_OPTIONS.map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setQuestionCount(cnt)}
                        className={cn(
                          "rounded-xl border py-2.5 text-sm font-bold transition-all",
                          questionCount === cnt
                            ? "border-primary bg-primary text-primary-foreground shadow-xs"
                            : "border-border bg-background text-foreground hover:bg-secondary/60"
                        )}
                      >
                        {t.testQuestionsLabel(cnt)}
                      </button>
                    ))}
                  </div>
                </div>
              </Card>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <Card className="p-5 space-y-4 border-primary/30 bg-card">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    {t.testInfoTitle}
                  </h3>
                  <Badge variant="default">{t.testPassBadge}</Badge>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg border border-border bg-secondary/40 p-3">
                    <div className="text-[11px] text-muted-foreground">
                      {t.testDurationLabel}
                    </div>
                    <div className="mt-0.5 text-lg font-bold text-primary">
                      {t.testMinutesLabel(timeMinutes)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary/40 p-3">
                    <div className="text-[11px] text-muted-foreground">
                      {t.testActualQuestionsLabel}
                    </div>
                    <div className="mt-0.5 text-lg font-bold text-foreground">
                      {t.testQuestionsLabel(actualCount)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-lg border border-border bg-secondary/40 p-2.5 text-center">
                    <div className="text-base font-bold text-primary tabular-nums">
                      {entryStats.word}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{t.labelWord}</div>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary/40 p-2.5 text-center">
                    <div className="text-base font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                      {entryStats.concept}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{t.labelConcept}</div>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary/40 p-2.5 text-center">
                    <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {entryStats.formula}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{t.labelFormula}</div>
                  </div>
                </div>

                <Button
                  size="lg"
                  className="w-full"
                  disabled={actualCount === 0}
                  onClick={handleStartTest}
                >
                  <Play className="h-4 w-4" />
                  {t.testStartBtn}
                </Button>

                {eligibleEntries.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center">
                    {t.testNeedEntriesHint}
                  </p>
                )}
              </Card>

              <Card className="overflow-hidden">
                <div className="border-b border-border px-5 py-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <History className="h-4 w-4 text-primary" />
                    {t.testHistoryTitle(recentHistory.length)}
                  </h3>
                </div>
                {recentHistory.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground">
                    {t.testHistoryEmpty(subject.name)}
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {recentHistory.map((item) => {
                      const last = item.attempts[0];
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 px-5 py-3 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Badge variant={last.passed ? "success" : "destructive"}>
                              {last.scorePct}%
                            </Badge>
                            <span className="font-medium truncate">{item.title}</span>
                          </div>
                          <div className="flex items-center gap-2.5 text-muted-foreground shrink-0 font-mono">
                            <span>
                              {last.earnedPoints}/{last.totalPoints}
                            </span>
                            <span>{formatClock(last.durationSeconds)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          </div>
        </div>

        <div className="h-12 shrink-0 border-t border-border bg-muted/40 px-5 flex items-center justify-between text-xs text-muted-foreground">
          <span>{t.testFooterSummary(timeMinutes, actualCount)}</span>
          <span className="hidden sm:inline font-medium text-primary">{subject.name}</span>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden bg-background">
        <div className="flex-1 overflow-y-auto stable-scroll p-6">
          <div className="w-full max-w-5xl mx-auto space-y-5">
            <Card className="p-6 flex flex-wrap items-center justify-between gap-4 border-primary/30">
              <div className="flex items-center gap-4">
                <div
                  className={cn(
                    "flex h-14 w-14 items-center justify-center rounded-2xl",
                    result.passed
                      ? "bg-emerald-500/15 text-emerald-500"
                      : "bg-amber-500/15 text-amber-500"
                  )}
                >
                  <Trophy className="h-7 w-7" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-2xl font-bold tracking-tight">
                      {t.testResultHeading(
                        result.scorePct,
                        result.correctCount,
                        result.totalCount
                      )}
                    </h2>
                    <Badge variant={result.passed ? "success" : "destructive"}>
                      {result.passed ? t.testPassed : t.testFailed}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {t.testTimeTaken(formatClock(result.durationSeconds), timeMinutes)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Button onClick={handleStartTest}>
                  <RotateCcw className="h-4 w-4" />
                  {t.testNewBtn}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSessionQuestions(null);
                    setResult(null);
                  }}
                >
                  {t.testBackSetup}
                </Button>
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sessionQuestions.map((q, idx) => {
                const chosen = answers[q.id] ?? "";
                const isCorrect = chosen === q.correctAnswer;
                return (
                  <Card
                    key={q.id}
                    className={cn(
                      "p-4 border-l-4 space-y-1.5",
                      isCorrect ? "border-l-emerald-500" : "border-l-rose-500"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-muted-foreground">
                        {t.quizQuestionNum(idx + 1)} · {q.noteTitle}
                      </span>
                      {isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-500 shrink-0" />
                      )}
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-base font-bold">{q.prompt}</span>
                      {q.phonetic && (
                        <span className="font-mono text-xs text-muted-foreground">
                          {q.phonetic}
                        </span>
                      )}
                    </div>
                    <div className="text-xs space-y-0.5">
                      <div>
                        <span className="text-muted-foreground">{t.quizYourAnswer} </span>
                        <span
                          className={cn(
                            "font-medium",
                            isCorrect
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          )}
                        >
                          {chosen || t.testBlankAnswer}
                        </span>
                      </div>
                      {!isCorrect && (
                        <div>
                          <span className="text-muted-foreground">
                            {t.quizCorrectAnswer}{" "}
                          </span>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {q.correctAnswer}
                          </span>
                        </div>
                      )}
                      {q.example && (
                        <div className="italic text-muted-foreground">
                          {t.quizExamplePrefix} {q.example}
                        </div>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const q = sessionQuestions[currentIdx];
  const answeredCount = sessionQuestions.filter((item) => Boolean(answers[item.id])).length;
  const isLowTime = remainingSeconds <= Math.max(60, totalLimitSeconds * 0.2);

  const handleManualSubmit = () => {
    const remainingUnanswered = sessionQuestions.length - answeredCount;
    if (remainingUnanswered > 0) {
      const ok = window.confirm(
        t.testSubmitUnansweredConfirm(remainingUnanswered)
      );
      if (!ok) return;
    }
    void finalizeTest();
  };

  return (
    <div className="flex flex-1 flex-col min-w-0 min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card/60 px-6 py-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (window.confirm(t.testQuitConfirm)) {
                setSessionQuestions(null);
              }
            }}
          >
            <ArrowLeft className="h-4 w-4" />
            {t.testQuitBtn}
          </Button>
          <span className="text-border">|</span>
          <span className="text-xs font-medium text-muted-foreground">
            {t.testAnsweredProgress(answeredCount, sessionQuestions.length)}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-bold",
              isLowTime
                ? "border-rose-500/50 bg-rose-500/15 text-rose-600 dark:text-rose-400 animate-pulse"
                : "border-primary/40 bg-accent text-primary"
            )}
          >
            {isLowTime ? (
              <AlertTriangle className="h-4 w-4" />
            ) : (
              <Clock className="h-4 w-4" />
            )}
            <span>{formatClock(remainingSeconds)}</span>
          </div>

          <Button size="sm" onClick={handleManualSubmit}>
            <Send className="h-3.5 w-3.5" />
            {t.testSubmitBtn}
          </Button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto stable-scroll p-6 md:p-8 flex flex-col items-center">
          <Card className="w-full max-w-3xl p-6 md:p-8 space-y-6 shadow-md border-primary/20">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-primary">
                {t.quizQuestionProgress(currentIdx + 1, sessionQuestions.length)}
              </span>
              <Button
                variant={flagged[q.id] ? "secondary" : "ghost"}
                size="xs"
                onClick={() =>
                  setFlagged((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                }
                className={cn(flagged[q.id] && "text-amber-500")}
              >
                <Flag className="h-3.5 w-3.5" />
                {flagged[q.id] ? t.testFlagged : t.testFlag}
              </Button>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h3 className="text-2xl font-bold tracking-tight">{q.prompt}</h3>
                {q.phonetic && (
                  <span className="font-mono text-sm text-primary">
                    {q.phonetic}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{q.noteTitle}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {q.options.map((opt, idx) => {
                const chosen = answers[q.id] === opt;
                const letter = String.fromCharCode(65 + idx);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                    }
                    className={cn(
                      "w-full text-left rounded-xl border p-4 text-sm transition-all flex items-start gap-3",
                      chosen
                        ? "border-primary bg-accent ring-1 ring-primary"
                        : "border-border hover:bg-secondary/60"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold",
                        chosen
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

            <div className="flex items-center justify-between border-t border-border pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft className="h-4 w-4" />
                {t.testPrevBtn}
              </Button>
              {currentIdx < sessionQuestions.length - 1 ? (
                <Button
                  size="sm"
                  onClick={() =>
                    setCurrentIdx((i) => Math.min(sessionQuestions.length - 1, i + 1))
                  }
                >
                  {t.testNextBtn}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button size="sm" onClick={handleManualSubmit}>
                  <Send className="h-4 w-4" />
                  {t.testFinishSubmitBtn}
                </Button>
              )}
            </div>
          </Card>
        </div>

        <aside className="hidden lg:flex w-64 shrink-0 border-l border-border bg-card/40 flex-col p-4 space-y-4">
          <div className="text-xs font-bold uppercase tracking-wider text-primary">
            {t.testNavigatorTitle}
          </div>
          <div className="grid grid-cols-5 gap-2 overflow-y-auto stable-scroll pr-1">
            {sessionQuestions.map((item, idx) => {
              const isAnswered = Boolean(answers[item.id]);
              const isFlagged = Boolean(flagged[item.id]);
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={cn(
                    "relative h-9 rounded-lg border text-xs font-semibold transition-all",
                    isCurrent && "ring-2 ring-primary ring-offset-1 ring-offset-background",
                    isAnswered
                      ? "border-primary/45 bg-accent text-primary"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  )}
                >
                  {idx + 1}
                  {isFlagged && (
                    <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-500 border border-background" />
                  )}
                </button>
              );
            })}
          </div>
          <div className="space-y-1.5 pt-3 border-t border-border text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-accent border border-primary/50" />
              {t.testNavAnswered(answeredCount)}
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-background border border-border" />
              {t.testNavUnanswered(sessionQuestions.length - answeredCount)}
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              {t.testNavFlagged(Object.values(flagged).filter(Boolean).length)}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
