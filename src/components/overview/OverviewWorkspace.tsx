import React from "react";
import {
  Activity,
  ArrowUpRight,
  Award,
  BookOpen,
  ClipboardCheck,
  Clock,
  FileText,
  Flame,
  FolderKanban,
  Layers,
  PieChart,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  ActivityLog,
  Note,
  NoteEntryLabel,
  StructuredNoteEntry,
  SubjectNotebook,
  todayKey,
} from "@/types/schema";
import { Translations } from "@/lib/i18n";
import { cn, formatDateTime } from "@/lib/utils";
import { Badge, Button, Card } from "@/components/ui/primitives";

interface OverviewWorkspaceProps {
  subjects: SubjectNotebook[];
  activityLog: ActivityLog;
  selectedSubjectFilter: string;
  t: Translations;
  onOpenNote: (subjectId: string, noteId: string) => void;
  onOpenStudyMode: (
    subjectId: string,
    mode: "flashcards" | "quiz" | "tests"
  ) => void;
}

interface RecentNoteItem {
  subject: SubjectNotebook;
  note: Note;
  entries: StructuredNoteEntry[];
}

interface DailyPoint {
  key: string;
  shortLabel: string;
  notesCount: number;
  reviewCount: number;
}

interface TestAttemptPoint {
  id: string;
  testTitle: string;
  subjectName: string;
  scorePct: number;
  passed: boolean;
  completedAt: string;
}

function isEntryPopulated(entry: StructuredNoteEntry): boolean {
  return Boolean(
    entry.term.trim() ||
      entry.meaning.trim() ||
      entry.phonetic.trim() ||
      entry.example.trim()
  );
}

function isEntryStudyReady(entry: StructuredNoteEntry): boolean {
  return Boolean(entry.term.trim() && entry.meaning.trim());
}

export const OverviewWorkspace: React.FC<OverviewWorkspaceProps> = ({
  subjects,
  activityLog,
  selectedSubjectFilter,
  t,
  onOpenNote,
  onOpenStudyMode,
}) => {
  const [hoveredDayIdx, setHoveredDayIdx] = React.useState<number | null>(null);
  const [hoveredTestIdx, setHoveredTestIdx] = React.useState<number | null>(null);

  const scopedSubjects = React.useMemo(() => {
    if (selectedSubjectFilter === "all") return subjects;
    return subjects.filter((s) => s.id === selectedSubjectFilter);
  }, [subjects, selectedSubjectFilter]);

  const defaultLaunchSubjectId = React.useMemo(() => {
    if (selectedSubjectFilter !== "all") return selectedSubjectFilter;
    const withEntries = subjects.find((s) =>
      s.notes.some((n) => n.entries.some(isEntryStudyReady))
    );
    return withEntries?.id ?? subjects[0]?.id ?? "";
  }, [selectedSubjectFilter, subjects]);

  const [launchSubjectId, setLaunchSubjectId] = React.useState<string>(
    defaultLaunchSubjectId
  );

  React.useEffect(() => {
    if (selectedSubjectFilter !== "all") {
      setLaunchSubjectId(selectedSubjectFilter);
    } else if (!subjects.some((s) => s.id === launchSubjectId)) {
      setLaunchSubjectId(defaultLaunchSubjectId);
    }
  }, [selectedSubjectFilter, subjects, launchSubjectId, defaultLaunchSubjectId]);

  const launchSubject = React.useMemo(
    () => subjects.find((s) => s.id === launchSubjectId) ?? subjects[0] ?? null,
    [subjects, launchSubjectId]
  );

  const launchReadyCount = React.useMemo(() => {
    if (!launchSubject) return 0;
    return launchSubject.notes.reduce(
      (sum, note) => sum + note.entries.filter(isEntryStudyReady).length,
      0
    );
  }, [launchSubject]);

  // Knowledge & Subject Metrics
  const knowledgeMetrics = React.useMemo(() => {
    let totalNotes = 0;
    let totalEntries = 0;
    let readyEntries = 0;
    const labelCounts: Record<NoteEntryLabel, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };

    const perSubject = scopedSubjects.map((sub) => {
      let subEntries = 0;
      let subReady = 0;
      const subLabels: Record<NoteEntryLabel, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };

      for (const note of sub.notes) {
        totalNotes += 1;
        for (const entry of note.entries) {
          if (!isEntryPopulated(entry)) continue;
          subEntries += 1;
          totalEntries += 1;
          subLabels[entry.label] = (subLabels[entry.label] ?? 0) + 1;
          labelCounts[entry.label] = (labelCounts[entry.label] ?? 0) + 1;
          if (isEntryStudyReady(entry)) {
            subReady += 1;
            readyEntries += 1;
          }
        }
      }

      return {
        subject: sub,
        notesCount: sub.notes.length,
        entriesCount: subEntries,
        readyCount: subReady,
        readyPct: subEntries > 0 ? Math.round((subReady / subEntries) * 100) : 0,
        labels: subLabels,
      };
    });

    const readinessPct =
      totalEntries > 0 ? Math.round((readyEntries / totalEntries) * 100) : 0;

    return {
      totalNotes,
      totalEntries,
      readyEntries,
      readinessPct,
      labelCounts,
      perSubject,
    };
  }, [scopedSubjects]);

  // 14-Day Activity Series & Streak
  const activityMetrics = React.useMemo(() => {
    const points: DailyPoint[] = [];
    const now = new Date();
    let totalNotes14d = 0;
    let totalReview14d = 0;
    let activeDays14d = 0;

    for (let offset = 13; offset >= 0; offset--) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      const key = todayKey(d);
      const rec = activityLog.days[key];
      const notesCount = (rec?.notesEdited ?? 0) + (rec?.notesCompleted ?? 0);
      const reviewCount = (rec?.cardsReviewed ?? 0) + (rec?.quizzesTaken ?? 0);
      totalNotes14d += notesCount;
      totalReview14d += reviewCount;
      if (notesCount + reviewCount > 0) activeDays14d += 1;

      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      points.push({
        key,
        shortLabel: `${dd}/${mm}`,
        notesCount,
        reviewCount,
      });
    }

    let streak = 0;
    for (let offset = 0; offset < 365; offset++) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      const rec = activityLog.days[todayKey(d)];
      const active =
        (rec?.notesEdited ?? 0) +
          (rec?.notesCompleted ?? 0) +
          (rec?.cardsReviewed ?? 0) +
          (rec?.quizzesTaken ?? 0) >
        0;
      if (active) {
        streak += 1;
      } else if (offset === 0) {
        continue;
      } else {
        break;
      }
    }

    const maxVal = Math.max(
      4,
      ...points.map((p) => Math.max(p.notesCount, p.reviewCount))
    );

    return {
      points,
      maxVal,
      totalNotes14d,
      totalReview14d,
      activeDays14d,
      streak,
    };
  }, [activityLog]);

  // Test Attempt Metrics & Score Trend
  const testMetrics = React.useMemo(() => {
    const attempts: TestAttemptPoint[] = [];
    for (const sub of scopedSubjects) {
      for (const test of sub.tests) {
        for (const attempt of test.attempts) {
          attempts.push({
            id: attempt.id,
            testTitle: test.title,
            subjectName: sub.name,
            scorePct: Math.round(attempt.scorePct),
            passed: attempt.passed,
            completedAt: attempt.completedAt,
          });
        }
      }
    }
    attempts.sort((a, b) => a.completedAt.localeCompare(b.completedAt));
    const recent = attempts.slice(-10);
    const avgScore =
      attempts.length > 0
        ? Math.round(
            attempts.reduce((sum, a) => sum + a.scorePct, 0) / attempts.length
          )
        : null;
    const passedCount = attempts.filter((a) => a.passed).length;

    return {
      totalAttempts: attempts.length,
      passedCount,
      avgScore,
      recent,
    };
  }, [scopedSubjects]);

  // Recent Notes sorted by updatedAt descending (prioritize recently used)
  const recentNotes = React.useMemo<RecentNoteItem[]>(() => {
    const list: RecentNoteItem[] = [];
    for (const sub of scopedSubjects) {
      for (const note of sub.notes) {
        list.push({
          subject: sub,
          note,
          entries: note.entries.filter(isEntryPopulated),
        });
      }
    }
    list.sort((a, b) => b.note.updatedAt.localeCompare(a.note.updatedAt));
    return list.slice(0, 8);
  }, [scopedSubjects]);

  // Donut Chart Calculations for Label Distribution
  const donutSegments = React.useMemo(() => {
    const total = knowledgeMetrics.totalEntries;
    const r = 34;
    const circumference = 2 * Math.PI * r;
    const raw = [
      { key: "word", count: knowledgeMetrics.labelCounts[1], color: "hsl(var(--primary))" },
      { key: "concept", count: knowledgeMetrics.labelCounts[2], color: "#0ea5e9" },
      { key: "formula", count: knowledgeMetrics.labelCounts[3], color: "#10b981" },
      { key: "none", count: knowledgeMetrics.labelCounts[0], color: "#94a3b8" },
    ];
    let offset = 0;
    return {
      r,
      circumference,
      total,
      segments: raw.map((seg) => {
        const ratio = total > 0 ? seg.count / total : 0;
        const length = ratio * circumference;
        const item = {
          ...seg,
          length,
          offset,
        };
        offset += length;
        return item;
      }),
    };
  }, [knowledgeMetrics]);

  // SVG Geometry for Test Score Trend Chart (fixed aspect, zero text distortion)
  const trendW = 360;
  const trendH = 148;
  const tPadL = 32;
  const tPadR = 14;
  const tPadT = 14;
  const tPadB = 22;
  const tPlotW = trendW - tPadL - tPadR;
  const tPlotH = trendH - tPadT - tPadB;

  const trendPoints = testMetrics.recent.map((pt, idx) => {
    const x =
      testMetrics.recent.length === 1
        ? tPadL + tPlotW / 2
        : tPadL + (idx / (testMetrics.recent.length - 1)) * tPlotW;
    const y = tPadT + (1 - pt.scorePct / 100) * tPlotH;
    return { ...pt, x, y };
  });

  const trendLinePath = trendPoints
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const trendAreaPath =
    trendPoints.length > 1
      ? `${trendLinePath} L ${trendPoints[trendPoints.length - 1].x.toFixed(1)} ${(tPadT + tPlotH).toFixed(1)} L ${trendPoints[0].x.toFixed(1)} ${(tPadT + tPlotH).toFixed(1)} Z`
      : "";

  const passingLineY = tPadT + (1 - 0.7) * tPlotH;

  // Bar height helper: keeps outlier days proportional while keeping smaller active days clearly visible
  const getBarHeightPct = (value: number): number => {
    if (value <= 0) return 0;
    const linear = (value / activityMetrics.maxVal) * 100;
    return Math.max(8, Math.min(100, linear));
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-background">
      {/* Single-Page Analytics-First Container (Zero Outer Page Scroll) */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col gap-3 p-4">
        {/* TOP ROW: 4 Spacious Full-Width KPI Cards */}
        <section className="shrink-0 grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* KPI 1: Knowledge Base */}
          <Card className="px-4 py-3 flex flex-col justify-between gap-1.5 hover:border-primary/40 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t.ovKpiEntries}
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/12 text-primary">
                <BookOpen className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold tracking-tight leading-none">
                {knowledgeMetrics.totalEntries}
              </span>
              <span className="text-[11px] text-muted-foreground truncate">
                {t.ovKpiEntriesSub(knowledgeMetrics.totalNotes, scopedSubjects.length)}
              </span>
            </div>
          </Card>

          {/* KPI 2: Study Readiness */}
          <Card className="px-4 py-3 flex flex-col justify-between gap-1.5 hover:border-primary/40 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t.ovKpiReadiness}
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/12 text-sky-600 dark:text-sky-400">
                <Target className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl font-bold tracking-tight leading-none">
                  {knowledgeMetrics.readinessPct}%
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {knowledgeMetrics.readyEntries}/{knowledgeMetrics.totalEntries}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${knowledgeMetrics.readinessPct}%` }}
                />
              </div>
            </div>
          </Card>

          {/* KPI 3: Review & Study Activity (14d) */}
          <Card className="px-4 py-3 flex flex-col justify-between gap-1.5 hover:border-primary/40 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t.ovKpiPractice}
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <Flame className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold tracking-tight leading-none">
                {activityMetrics.totalReview14d + activityMetrics.totalNotes14d}
              </span>
              <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 truncate">
                {t.ovKpiPracticeSub(activityMetrics.streak)}
              </span>
            </div>
          </Card>

          {/* KPI 4: Average Test Score */}
          <Card className="px-4 py-3 flex flex-col justify-between gap-1.5 hover:border-primary/40 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t.ovKpiTestAvg}
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
                <Award className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold tracking-tight leading-none">
                {testMetrics.avgScore !== null ? `${testMetrics.avgScore}%` : "—"}
              </span>
              <span className="text-[11px] text-muted-foreground truncate">
                {testMetrics.totalAttempts > 0
                  ? t.ovKpiTestAvgSub(
                      testMetrics.passedCount,
                      testMetrics.totalAttempts
                    )
                  : t.ovNoTestsYetShort}
              </span>
            </div>
          </Card>
        </section>

        {/* MAIN AREA: 8 cols Analytics Figures (Left) + 4 cols Quick Study & Recent Notes (Right) */}
        <section className="flex-1 min-h-0 overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* LEFT 8 COLUMNS: Primary Performance Figures */}
          <div className="lg:col-span-8 flex flex-col gap-3 min-h-0 overflow-hidden">
            {/* Figure 1: Full-Width 14-Day Study & Review Performance Chart (Pure Crisp CSS Bars) */}
            <Card className="flex-[1.1] min-h-0 p-4 flex flex-col overflow-hidden">
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 mb-2">
                <div>
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Activity className="h-4 w-4 text-primary" />
                    {t.ovActivityChartTitle}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {t.ovActivityChartSub}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
                      {t.ovLegendNotes} ({activityMetrics.totalNotes14d})
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                      {t.ovLegendReview} ({activityMetrics.totalReview14d})
                    </span>
                  </div>
                  <Badge variant="default">
                    {t.ovActiveDaysBadge(activityMetrics.activeDays14d)}
                  </Badge>
                </div>
              </div>

              {/* Crisp Proportional Bar Plot Area */}
              <div className="flex-1 min-h-0 flex gap-2.5 pt-2">
                {/* Y-Axis Ticks */}
                <div className="w-8 shrink-0 flex flex-col justify-between pb-5 text-right text-[10px] font-mono text-muted-foreground select-none">
                  <span>{activityMetrics.maxVal}</span>
                  <span>{Math.round(activityMetrics.maxVal / 2)}</span>
                  <span>0</span>
                </div>

                {/* Plot Columns */}
                <div className="relative flex-1 min-w-0 flex flex-col">
                  {/* Horizontal Guide Lines */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 bottom-5 flex flex-col justify-between">
                    <div className="border-t border-dashed border-border/70" />
                    <div className="border-t border-dashed border-border/70" />
                    <div className="border-t border-border" />
                  </div>

                  {/* Floating Hover Pill */}
                  {hoveredDayIdx !== null && activityMetrics.points[hoveredDayIdx] && (
                    <div className="pointer-events-none absolute right-1 top-0 z-10 inline-flex items-center gap-2 rounded-md border border-primary/35 bg-card/95 px-2.5 py-1 text-[11px] font-medium shadow-sm">
                      <span className="font-bold text-primary">
                        {activityMetrics.points[hoveredDayIdx].shortLabel}
                      </span>
                      <span>
                        {t.ovLegendNotes}:{" "}
                        <strong>{activityMetrics.points[hoveredDayIdx].notesCount}</strong>
                      </span>
                      <span className="text-muted-foreground">·</span>
                      <span>
                        {t.ovLegendReview}:{" "}
                        <strong className="text-emerald-600 dark:text-emerald-400">
                          {activityMetrics.points[hoveredDayIdx].reviewCount}
                        </strong>
                      </span>
                    </div>
                  )}

                  {/* 14 Day Bar Columns */}
                  <div className="relative z-[1] flex-1 min-h-0 grid grid-cols-14 gap-1 items-end pb-0.5"
                    style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}
                  >
                    {activityMetrics.points.map((pt, idx) => {
                      const isHovered = hoveredDayIdx === idx;
                      const notesPct = getBarHeightPct(pt.notesCount);
                      const reviewPct = getBarHeightPct(pt.reviewCount);

                      return (
                        <div
                          key={pt.key}
                          onMouseEnter={() => setHoveredDayIdx(idx)}
                          onMouseLeave={() => setHoveredDayIdx(null)}
                          className={cn(
                            "h-full flex items-end justify-center gap-1 px-0.5 rounded-t-md transition-colors cursor-pointer",
                            isHovered && "bg-primary/10"
                          )}
                        >
                          <div
                            className={cn(
                              "w-2.5 max-w-[44%] rounded-t transition-all",
                              notesPct > 0
                                ? "bg-primary"
                                : "h-[2px] bg-border/60 rounded-full"
                            )}
                            style={
                              notesPct > 0 ? { height: `${notesPct}%` } : undefined
                            }
                          />
                          <div
                            className={cn(
                              "w-2.5 max-w-[44%] rounded-t transition-all",
                              reviewPct > 0
                                ? "bg-emerald-500"
                                : "h-[2px] bg-border/60 rounded-full"
                            )}
                            style={
                              reviewPct > 0 ? { height: `${reviewPct}%` } : undefined
                            }
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* X-Axis Labels */}
                  <div
                    className="h-5 shrink-0 grid gap-1 items-center select-none"
                    style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}
                  >
                    {activityMetrics.points.map((pt, idx) => (
                      <span
                        key={pt.key}
                        className={cn(
                          "text-center text-[10px] truncate",
                          hoveredDayIdx === idx
                            ? "text-primary font-semibold"
                            : "text-muted-foreground"
                        )}
                      >
                        {idx % 2 === 1 || idx === activityMetrics.points.length - 1
                          ? pt.shortLabel
                          : ""}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            {/* Bottom 2 Figures Side-by-Side: Test Accuracy Trend + Subject Mastery & Donut */}
            <div className="flex-1 min-h-0 grid grid-cols-12 gap-3 overflow-hidden">
              {/* Figure 2: Test Accuracy Trend (6 cols) */}
              <Card className="col-span-6 p-3.5 flex flex-col min-h-0 overflow-hidden">
                <div className="shrink-0 flex items-start justify-between gap-2 mb-1.5">
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold flex items-center gap-1.5 truncate">
                      <TrendingUp className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="truncate">{t.ovTestTrendTitle}</span>
                    </h3>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {t.ovTestTrendSub}
                    </p>
                  </div>
                  {hoveredTestIdx !== null && trendPoints[hoveredTestIdx] && (
                    <Badge
                      variant={
                        trendPoints[hoveredTestIdx].passed
                          ? "success"
                          : "destructive"
                      }
                      className="shrink-0 text-[10px]"
                    >
                      {trendPoints[hoveredTestIdx].scorePct}% ·{" "}
                      {trendPoints[hoveredTestIdx].subjectName}
                    </Badge>
                  )}
                </div>

                {trendPoints.length === 0 ? (
                  <div className="flex-1 min-h-0 flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-secondary/20 px-4 text-center">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary mb-2">
                      <ClipboardCheck className="h-4 w-4" />
                    </div>
                    <p className="text-xs text-muted-foreground max-w-[240px]">
                      {t.ovTestTrendEmpty}
                    </p>
                    {launchSubject && (
                      <Button
                        variant="outline"
                        size="xs"
                        className="mt-2.5 border-primary/40 text-primary hover:bg-primary/10"
                        onClick={() => onOpenStudyMode(launchSubject.id, "tests")}
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        {t.ovTakeFirstTest}
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 min-h-0 flex items-center justify-center">
                    <svg
                      viewBox={`0 0 ${trendW} ${trendH}`}
                      className="w-full h-full max-h-44 select-none"
                      role="img"
                      aria-label={t.ovTestTrendTitle}
                    >
                      <defs>
                        <linearGradient id="ovScoreArea" x1="0" x2="0" y1="0" y2="1">
                          <stop
                            offset="0%"
                            stopColor="hsl(var(--primary))"
                            stopOpacity="0.28"
                          />
                          <stop
                            offset="100%"
                            stopColor="hsl(var(--primary))"
                            stopOpacity="0.02"
                          />
                        </linearGradient>
                      </defs>

                      {[0, 50, 100].map((v) => {
                        const y = tPadT + (1 - v / 100) * tPlotH;
                        return (
                          <g key={v}>
                            <line
                              x1={tPadL}
                              x2={trendW - tPadR}
                              y1={y}
                              y2={y}
                              stroke="currentColor"
                              className="text-border/70"
                              strokeWidth={1}
                            />
                            <text
                              x={tPadL - 5}
                              y={y + 3}
                              textAnchor="end"
                              className="fill-muted-foreground text-[9px]"
                            >
                              {v}%
                            </text>
                          </g>
                        );
                      })}

                      <line
                        x1={tPadL}
                        x2={trendW - tPadR}
                        y1={passingLineY}
                        y2={passingLineY}
                        stroke="#10b981"
                        strokeDasharray="4 3"
                        strokeWidth={1}
                        opacity={0.8}
                      />
                      <text
                        x={trendW - tPadR}
                        y={passingLineY - 3}
                        textAnchor="end"
                        className="fill-emerald-600 dark:fill-emerald-400 text-[8px] font-semibold"
                      >
                        {t.ovPassingLineLabel}
                      </text>

                      {trendAreaPath && (
                        <path d={trendAreaPath} fill="url(#ovScoreArea)" />
                      )}
                      {trendLinePath && (
                        <path
                          d={trendLinePath}
                          fill="none"
                          stroke="hsl(var(--primary))"
                          strokeWidth={2.2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}

                      {trendPoints.map((pt, idx) => (
                        <g
                          key={pt.id}
                          onMouseEnter={() => setHoveredTestIdx(idx)}
                          onMouseLeave={() => setHoveredTestIdx(null)}
                          className="cursor-pointer"
                        >
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={hoveredTestIdx === idx ? 5.2 : 3.8}
                            fill={pt.passed ? "hsl(var(--primary))" : "#ef4444"}
                            stroke="hsl(var(--card))"
                            strokeWidth={1.6}
                          />
                          <text
                            x={pt.x}
                            y={trendH - 6}
                            textAnchor="middle"
                            className="fill-muted-foreground text-[8px]"
                          >
                            #{idx + 1}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                )}
              </Card>

              {/* Figure 3: Subject Mastery + Label Donut Chart (6 cols) */}
              <Card className="col-span-6 p-3.5 flex flex-col min-h-0 overflow-hidden">
                <div className="shrink-0 flex items-center justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold flex items-center gap-1.5 truncate">
                      <PieChart className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="truncate">{t.ovSubjectBreakdownTitle}</span>
                    </h3>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {t.ovSubjectBreakdownSub}
                    </p>
                  </div>
                </div>

                <div className="flex-1 min-h-0 flex items-center gap-3 overflow-hidden">
                  {/* Donut Chart */}
                  <div className="shrink-0 flex flex-col items-center justify-center">
                    <div className="relative h-24 w-24">
                      <svg viewBox="0 0 90 90" className="h-full w-full -rotate-90">
                        <circle
                          cx="45"
                          cy="45"
                          r={donutSegments.r}
                          fill="none"
                          stroke="currentColor"
                          className="text-secondary"
                          strokeWidth="10"
                        />
                        {donutSegments.total > 0 &&
                          donutSegments.segments.map((seg) =>
                            seg.length > 0 ? (
                              <circle
                                key={seg.key}
                                cx="45"
                                cy="45"
                                r={donutSegments.r}
                                fill="none"
                                stroke={seg.color}
                                strokeWidth="10"
                                strokeDasharray={`${seg.length} ${donutSegments.circumference}`}
                                strokeDashoffset={-seg.offset}
                              />
                            ) : null
                          )}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-sm font-bold leading-none">
                          {knowledgeMetrics.totalEntries}
                        </span>
                        <span className="text-[9px] text-muted-foreground mt-0.5">
                          {t.ovLabelMixTitle}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Per-Subject Readiness Progress Bars */}
                  <div className="flex-1 min-w-0 h-full overflow-y-auto stable-scroll space-y-2 pr-1 flex flex-col justify-center">
                    {knowledgeMetrics.perSubject.map((item) => {
                      const total = Math.max(1, item.entriesCount);
                      const wPct = (item.labels[1] / total) * 100;
                      const cPct = (item.labels[2] / total) * 100;
                      const fPct = (item.labels[3] / total) * 100;
                      const nPct = (item.labels[0] / total) * 100;

                      return (
                        <div key={item.subject.id} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[11px] gap-1">
                            <span className="font-semibold truncate inline-flex items-center gap-1">
                              <FolderKanban className="h-3 w-3 text-primary shrink-0" />
                              <span className="truncate">{item.subject.name}</span>
                            </span>
                            <span className="text-[10px] text-muted-foreground shrink-0">
                              {item.entriesCount} ·{" "}
                              <strong className="text-primary">{item.readyPct}%</strong>
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden flex">
                            {item.entriesCount > 0 && (
                              <>
                                <div
                                  style={{ width: `${wPct}%` }}
                                  className="h-full bg-primary"
                                />
                                <div
                                  style={{ width: `${cPct}%` }}
                                  className="h-full bg-sky-500"
                                />
                                <div
                                  style={{ width: `${fPct}%` }}
                                  className="h-full bg-emerald-500"
                                />
                                <div
                                  style={{ width: `${nPct}%` }}
                                  className="h-full bg-slate-400/60"
                                />
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Compact Legend */}
                <div className="shrink-0 mt-2 pt-1.5 border-t border-border/60 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-primary" />
                    {t.labelWord} ({knowledgeMetrics.labelCounts[1]})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-sky-500" />
                    {t.labelConcept} ({knowledgeMetrics.labelCounts[2]})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    {t.labelFormula} ({knowledgeMetrics.labelCounts[3]})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-slate-400" />
                    {t.labelNone} ({knowledgeMetrics.labelCounts[0]})
                  </span>
                </div>
              </Card>
            </div>
          </div>

          {/* RIGHT 4 COLUMNS: Quick Study Launcher + Compact Recent Notes */}
          <div className="lg:col-span-4 flex flex-col gap-3 min-h-0 overflow-hidden">
            {/* Quick Study Launcher Card */}
            <Card className="shrink-0 p-3.5 bg-gradient-to-br from-primary/[0.07] via-card to-card border-primary/25">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Sparkles className="h-4 w-4 text-primary shrink-0" />
                  <h2 className="text-xs font-bold truncate">
                    {t.ovQuickStudyTitle}
                  </h2>
                </div>

                {subjects.length > 0 && (
                  <select
                    value={launchSubject?.id ?? ""}
                    onChange={(e) => setLaunchSubjectId(e.target.value)}
                    aria-label={t.ovTargetSubjectLabel}
                    className="h-7 rounded-md border border-input bg-background px-2 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
                  >
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={!launchSubject}
                  onClick={() =>
                    launchSubject && onOpenStudyMode(launchSubject.id, "flashcards")
                  }
                  className="group flex flex-col items-start gap-1.5 rounded-lg border border-border bg-card p-2.5 text-left transition-all hover:border-primary hover:bg-primary/5 disabled:opacity-50"
                >
                  <div className="w-full flex items-center justify-between">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/12 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      <Layers className="h-3.5 w-3.5" />
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary" />
                  </div>
                  <div className="min-w-0 w-full">
                    <div className="text-xs font-semibold truncate">
                      {t.tabFlashcard}
                    </div>
                    <div className="text-[10px] text-muted-foreground truncate">
                      {t.fcCardsBadge(launchReadyCount)}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={!launchSubject}
                  onClick={() =>
                    launchSubject && onOpenStudyMode(launchSubject.id, "quiz")
                  }
                  className="group flex flex-col items-start gap-1.5 rounded-lg border border-border bg-card p-2.5 text-left transition-all hover:border-sky-500/70 hover:bg-sky-500/5 disabled:opacity-50"
                >
                  <div className="w-full flex items-center justify-between">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-sky-500/12 text-sky-600 dark:text-sky-400 group-hover:bg-sky-500 group-hover:text-white transition-colors">
                      <Zap className="h-3.5 w-3.5" />
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-sky-500" />
                  </div>
                  <div className="min-w-0 w-full">
                    <div className="text-xs font-semibold truncate">
                      {t.tabQuiz}
                    </div>
                    <div className="text-[10px] text-muted-foreground truncate">
                      {t.itemsCount(launchReadyCount)}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={!launchSubject}
                  onClick={() =>
                    launchSubject && onOpenStudyMode(launchSubject.id, "tests")
                  }
                  className="group flex flex-col items-start gap-1.5 rounded-lg border border-border bg-card p-2.5 text-left transition-all hover:border-emerald-500/70 hover:bg-emerald-500/5 disabled:opacity-50"
                >
                  <div className="w-full flex items-center justify-between">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                      <ClipboardCheck className="h-3.5 w-3.5" />
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-emerald-500" />
                  </div>
                  <div className="min-w-0 w-full">
                    <div className="text-xs font-semibold truncate">
                      {t.tabTest}
                    </div>
                    <div className="text-[10px] text-muted-foreground truncate">
                      {t.ovOpenTestDesc(launchSubject?.tests.length ?? 0)}
                    </div>
                  </div>
                </button>
              </div>
            </Card>

            {/* Compact Recent Notes List with Direct Links */}
            <Card className="flex-1 min-h-0 flex flex-col overflow-hidden">
              <div className="shrink-0 px-3.5 py-2.5 border-b border-border flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <FileText className="h-3.5 w-3.5 text-primary shrink-0" />
                  <h3 className="text-xs font-bold truncate">
                    {t.ovRecentNotesTitle}
                  </h3>
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0">
                  {t.ovRecentNotesSub}
                </span>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto stable-scroll divide-y divide-border/60">
                {recentNotes.length === 0 ? (
                  <div className="h-full flex items-center justify-center p-4 text-xs text-muted-foreground text-center">
                    {t.ovNoNotesFound}
                  </div>
                ) : (
                  recentNotes.map(({ subject, note, entries }) => {
                    const previewTerms = entries
                      .slice(0, 3)
                      .map((e) => e.term.trim() || e.meaning.trim())
                      .filter(Boolean)
                      .join(" · ");

                    return (
                      <div
                        key={note.id}
                        onClick={() => onOpenNote(subject.id, note.id)}
                        className="group px-3.5 py-2.5 hover:bg-primary/[0.04] cursor-pointer transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Badge variant="default" className="shrink-0 text-[10px] px-1.5 py-0">
                              {subject.name}
                            </Badge>
                            <span className="text-xs font-semibold text-foreground group-hover:text-primary group-hover:underline truncate">
                              {note.title}
                            </span>
                          </div>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60 group-hover:text-primary transition-colors mt-0.5" />
                        </div>

                        <p className="mt-1 text-[11px] text-muted-foreground truncate">
                          {previewTerms || t.ovNoEntriesShort}
                        </p>

                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                            <Clock className="h-2.5 w-2.5" />
                            {formatDateTime(note.updatedAt)} ·{" "}
                            {t.itemsCount(entries.length)}
                          </span>

                          <div
                            className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 transition-opacity"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              title={`${t.ovOpenFlashcard} (${subject.name})`}
                              onClick={() =>
                                onOpenStudyMode(subject.id, "flashcards")
                              }
                              className="rounded p-1 text-muted-foreground hover:bg-primary/15 hover:text-primary"
                            >
                              <Layers className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              title={`${t.ovOpenQuiz} (${subject.name})`}
                              onClick={() => onOpenStudyMode(subject.id, "quiz")}
                              className="rounded p-1 text-muted-foreground hover:bg-sky-500/15 hover:text-sky-500"
                            >
                              <Zap className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              title={`${t.ovOpenTest} (${subject.name})`}
                              onClick={() => onOpenStudyMode(subject.id, "tests")}
                              className="rounded p-1 text-muted-foreground hover:bg-emerald-500/15 hover:text-emerald-500"
                            >
                              <ClipboardCheck className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          </div>
        </section>
      </div>

      {/* Fixed h-12 Footer aligned flush with Sidebar Vault Footer */}
      <div className="h-12 shrink-0 border-t border-border bg-card/85 px-4 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span className="truncate">{t.ovFooterHint}</span>
        <span className="shrink-0 font-medium text-primary">
          {t.ovSummaryPill(
            scopedSubjects.length,
            knowledgeMetrics.totalNotes,
            knowledgeMetrics.totalEntries
          )}
        </span>
      </div>
    </div>
  );
};
