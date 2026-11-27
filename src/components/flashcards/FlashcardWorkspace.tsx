import React from "react";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FileText,
  FlipHorizontal2,
  Keyboard,
  Layers,
  Play,
  RotateCcw,
  Shuffle,
  Trophy,
  XCircle,
} from "lucide-react";
import { NoteEntryLabel, StructuredNoteEntry, SubjectNotebook } from "@/types/schema";
import { Translations } from "@/lib/i18n";
import { getEligibleNoteEntries } from "@/services/quizEngine";
import { cn, getDigitFromKeyEvent, shuffleArray } from "@/lib/utils";
import { NOTE_LABEL_META } from "@/lib/noteLabels";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface FlashcardWorkspaceProps {
  subject: SubjectNotebook;
  t: Translations;
  onRecordStudyAction: () => Promise<void>;
}

type NoteSelectionMode = "single" | "custom" | "all";
type CardDirection = "term_first" | "meaning_first";

interface StudyCardItem {
  entry: StructuredNoteEntry;
  noteId: string;
  noteTitle: string;
}

export const FlashcardWorkspace: React.FC<FlashcardWorkspaceProps> = ({
  subject,
  t,
  onRecordStudyAction,
}) => {
  const [selectionMode, setSelectionMode] = React.useState<NoteSelectionMode>("all");
  const [singleNoteId, setSingleNoteId] = React.useState<string>(
    subject.notes[0]?.id ?? ""
  );
  const [customNoteIds, setCustomNoteIds] = React.useState<string[]>(() =>
    subject.notes.map((n) => n.id)
  );
  const [labelFilter, setLabelFilter] = React.useState<"all" | NoteEntryLabel>("all");
  const [shuffleCards, setShuffleCards] = React.useState(true);
  const [direction, setDirection] = React.useState<CardDirection>("term_first");

  const [queue, setQueue] = React.useState<StudyCardItem[] | null>(null);
  const [totalInitial, setTotalInitial] = React.useState(0);
  const [flipped, setFlipped] = React.useState(false);
  const [rememberedCount, setRememberedCount] = React.useState(0);
  const [missedIds, setMissedIds] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    setQueue(null);
    setSingleNoteId(subject.notes[0]?.id ?? "");
    setCustomNoteIds(subject.notes.map((n) => n.id));
  }, [subject.id, subject.notes]);

  const effectiveNoteIds = React.useMemo(() => {
    if (selectionMode === "all") return [];
    if (selectionMode === "single") return singleNoteId ? [singleNoteId] : [];
    return customNoteIds;
  }, [selectionMode, singleNoteId, customNoteIds]);

  const eligibleCards = React.useMemo(() => {
    if (selectionMode === "single" && !singleNoteId) return [];
    if (selectionMode === "custom" && customNoteIds.length === 0) return [];
    return getEligibleNoteEntries(subject, effectiveNoteIds, labelFilter);
  }, [selectionMode, singleNoteId, customNoteIds, subject, effectiveNoteIds, labelFilter]);

  const stats = React.useMemo(() => {
    let word = 0;
    let concept = 0;
    let formula = 0;
    for (const item of eligibleCards) {
      if (item.entry.label === 1) word++;
      else if (item.entry.label === 2) concept++;
      else if (item.entry.label === 3) formula++;
    }
    return { word, concept, formula };
  }, [eligibleCards]);

  const toggleCustomNote = (id: string) => {
    setCustomNoteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const startSession = (sourceList: StudyCardItem[]) => {
    if (sourceList.length === 0) return;
    const prepared = shuffleCards ? shuffleArray(sourceList) : [...sourceList];
    setQueue(prepared);
    setTotalInitial(prepared.length);
    setFlipped(false);
    setRememberedCount(0);
    setMissedIds(new Set());
  };

  const currentCard = queue ? queue[0] ?? null : null;

  const handleGrade = React.useCallback(
    async (remembered: boolean) => {
      if (!currentCard || !queue) return;
      await onRecordStudyAction();
      setFlipped(false);

      if (remembered) {
        setRememberedCount((c) => c + 1);
        setQueue((prev) => (prev ? prev.slice(1) : null));
      } else {
        setMissedIds((prev) => {
          const next = new Set(prev);
          next.add(currentCard.entry.id);
          return next;
        });
        setQueue((prev) => (prev ? [...prev.slice(1), currentCard] : null));
      }
    },
    [currentCard, queue, onRecordStudyAction]
  );

  React.useEffect(() => {
    if (!currentCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((v) => !v);
        return;
      }
      if (!flipped) return;
      const digit = getDigitFromKeyEvent(e);
      if (digit === 1 || e.key === "ArrowLeft") {
        e.preventDefault();
        void handleGrade(false);
      } else if (digit === 2 || e.key === "ArrowRight") {
        e.preventDefault();
        void handleGrade(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [currentCard, flipped, handleGrade]);

  if (!queue) {
    return (
      <div className="flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden bg-background">
        <div className="flex-1 overflow-y-auto stable-scroll p-6">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="rounded-xl border border-primary/25 bg-gradient-to-r from-primary/12 via-accent/60 to-card p-5 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Layers className="h-5 w-5 text-primary" />
                    <h2 className="text-lg font-bold tracking-tight">
                      {t.fcTitle(subject.name)}
                    </h2>
                  </div>
                  <p className="text-xs text-muted-foreground">{t.fcSubtitle}</p>
                </div>
                <Badge variant="default" className="shrink-0 px-3 py-1 text-xs">
                  {t.fcCardsBadge(eligibleCards.length)}
                </Badge>
              </div>

              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">{t.fcStep1Title}</h3>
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
                    {t.fcNoNotes(subject.name)}
                  </div>
                ) : selectionMode === "single" ? (
                  <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto stable-scroll pr-1">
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
                          <Badge variant="secondary">{t.fcCardsBadge(count)}</Badge>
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
                    <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto stable-scroll pr-1">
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
                            <Badge variant="secondary">{t.fcCardsBadge(count)}</Badge>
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

              <Card className="p-5 space-y-3.5">
                <h3 className="text-sm font-bold">{t.fcStep2Title}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDirection("term_first")}
                    className={cn(
                      "rounded-xl border p-3.5 text-left transition-all",
                      direction === "term_first"
                        ? "border-primary bg-accent text-accent-foreground"
                        : "border-border bg-background hover:bg-secondary/50"
                    )}
                  >
                    <div className="text-sm font-bold">{t.fcDirTermFirst}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {t.fcDirTermFirstDesc}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection("meaning_first")}
                    className={cn(
                      "rounded-xl border p-3.5 text-left transition-all",
                      direction === "meaning_first"
                        ? "border-primary bg-accent text-accent-foreground"
                        : "border-border bg-background hover:bg-secondary/50"
                    )}
                  >
                    <div className="text-sm font-bold">{t.fcDirMeaningFirst}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {t.fcDirMeaningFirstDesc}
                    </div>
                  </button>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={shuffleCards}
                    onChange={(e) => setShuffleCards(e.target.checked)}
                    className="h-4 w-4 rounded accent-primary"
                  />
                  <Shuffle className="h-3.5 w-3.5 text-primary" />
                  {t.fcShuffleOption}
                </label>
              </Card>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <Card className="p-5 space-y-4 border-primary/30 bg-card">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Layers className="h-4 w-4 text-primary" />
                    {t.fcDeckSummaryTitle}
                  </h3>
                  <Badge variant="default">{t.fcCardsBadge(eligibleCards.length)}</Badge>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-lg border border-border bg-secondary/40 p-3 text-center">
                    <div className="text-lg font-bold text-primary tabular-nums">
                      {stats.word}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{t.labelWord}</div>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary/40 p-3 text-center">
                    <div className="text-lg font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                      {stats.concept}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{t.labelConcept}</div>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary/40 p-3 text-center">
                    <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {stats.formula}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{t.labelFormula}</div>
                  </div>
                </div>

                <Button
                  size="lg"
                  className="w-full"
                  disabled={eligibleCards.length === 0}
                  onClick={() => startSession(eligibleCards)}
                >
                  <Play className="h-4 w-4" />
                  {t.fcStartBtn(eligibleCards.length)}
                </Button>

                {eligibleCards.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center">
                    {t.fcNeedEntriesHint}
                  </p>
                )}
              </Card>

              <Card className="overflow-hidden">
                <div className="border-b border-border px-5 py-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-primary" />
                    {t.fcPreviewTitle(Math.min(6, eligibleCards.length), eligibleCards.length)}
                  </h3>
                </div>
                {eligibleCards.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground">
                    {t.fcPreviewEmpty}
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {eligibleCards.slice(0, 6).map(({ entry }) => (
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
                            "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium",
                            NOTE_LABEL_META[entry.label].badgeClass
                          )}
                        >
                          {NOTE_LABEL_META[entry.label].name}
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
            {t.fcFooterHint}
          </span>
          <span className="hidden sm:inline font-medium text-primary">{subject.name}</span>
        </div>
      </div>
    );
  }

  if (!currentCard) {
    const missedCards = eligibleCards.filter((c) => missedIds.has(c.entry.id));

    return (
      <div className="flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden bg-background">
        <div className="flex-1 flex items-center justify-center p-6">
          <Card className="w-full max-w-lg p-8 text-center space-y-5 border-primary/30">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <Trophy className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight">{t.fcDoneHeading}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t.fcDoneSubtitle(totalInitial, subject.name)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-left">
              <div className="rounded-lg border border-border bg-secondary/40 p-3.5">
                <div className="text-xs text-muted-foreground">{t.fcRememberedStat}</div>
                <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {t.fcCardsBadge(rememberedCount)}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-secondary/40 p-3.5">
                <div className="text-xs text-muted-foreground">{t.fcMissedStat}</div>
                <div className="text-xl font-bold text-amber-600 dark:text-amber-400">
                  {t.fcCardsBadge(missedCards.length)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {missedCards.length > 0 && (
                <Button onClick={() => startSession(missedCards)}>
                  <RotateCcw className="h-4 w-4" />
                  {t.fcRetryMissedBtn(missedCards.length)}
                </Button>
              )}
              <Button
                variant={missedCards.length > 0 ? "outline" : "primary"}
                onClick={() => startSession(eligibleCards)}
              >
                {t.fcRestartBtn}
              </Button>
              <Button variant="ghost" onClick={() => setQueue(null)}>
                {t.fcBackToSetup}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const progressPct = Math.min(
    100,
    Math.round((rememberedCount / Math.max(1, totalInitial)) * 100)
  );
  const labelMeta = NOTE_LABEL_META[currentCard.entry.label];

  return (
    <div className="flex flex-1 flex-col min-w-0 min-h-0 bg-background">
      <div className="flex items-center justify-between border-b border-border px-6 py-3 bg-card/50">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setQueue(null)}>
            <ArrowLeft className="h-4 w-4" />
            {t.fcExit}
          </Button>
          <span className="text-border">|</span>
          <span className="text-xs font-medium text-muted-foreground">
            {t.fcProgressText(queue.length, rememberedCount, totalInitial)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-44 h-2 rounded-full bg-secondary overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-xs font-mono font-semibold text-primary">
            {progressPct}%
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto stable-scroll flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-2xl space-y-5">
          <Card
            onClick={() => setFlipped((v) => !v)}
            className="p-8 md:p-10 min-h-[340px] flex flex-col justify-between shadow-md border-primary/25 cursor-pointer select-none hover:border-primary/50 transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                  labelMeta.badgeClass
                )}
              >
                {labelMeta.name}
              </span>
              <span className="text-xs text-muted-foreground truncate">
                {currentCard.noteTitle}
              </span>
            </div>

            <div className="my-6 text-center space-y-3">
              {direction === "term_first" ? (
                <>
                  <h2 className="text-3xl font-bold tracking-tight text-foreground">
                    {currentCard.entry.term}
                  </h2>
                  {currentCard.entry.phonetic && (
                    <p className="font-mono text-base text-primary">
                      {currentCard.entry.phonetic}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-xl font-semibold leading-relaxed text-foreground">
                  {currentCard.entry.meaning}
                </p>
              )}
            </div>

            {flipped ? (
              <div className="border-t border-border pt-6 space-y-3 text-left">
                {direction === "term_first" ? (
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {t.fcMeaningHeading}
                    </div>
                    <p className="mt-1 text-base leading-relaxed text-foreground">
                      {currentCard.entry.meaning}
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {t.fcConceptHeading}
                    </div>
                    <div className="mt-1 flex items-baseline gap-2.5">
                      <span className="text-xl font-bold text-primary">
                        {currentCard.entry.term}
                      </span>
                      {currentCard.entry.phonetic && (
                        <span className="font-mono text-sm text-muted-foreground">
                          {currentCard.entry.phonetic}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {currentCard.entry.example && (
                  <div className="rounded-lg bg-secondary/50 p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {t.fcExampleHeading}
                    </div>
                    <p className="mt-1 text-sm italic text-foreground/90">
                      “{currentCard.entry.example}”
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="border-t border-dashed border-border pt-4 text-center text-xs text-muted-foreground">
                {t.fcFlipHint}
              </div>
            )}
          </Card>

          {!flipped ? (
            <Button size="lg" className="w-full" onClick={() => setFlipped(true)}>
              <FlipHorizontal2 className="h-4 w-4" />
              {t.fcFlipBtn}
            </Button>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => void handleGrade(false)}
                className="flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 py-3.5 text-sm font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-all"
              >
                <XCircle className="h-4 w-4" />
                <span>{t.fcAgainBtn}</span>
                <kbd className="rounded bg-background/75 px-1.5 py-0.5 font-mono text-[11px]">
                  1/ă
                </kbd>
              </button>
              <button
                type="button"
                onClick={() => void handleGrade(true)}
                className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 py-3.5 text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition-all"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{t.fcGoodBtn}</span>
                <kbd className="rounded bg-background/75 px-1.5 py-0.5 font-mono text-[11px]">
                  2/â
                </kbd>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
