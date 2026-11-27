import React from "react";
import {
  BookOpen,
  Brain,
  ClipboardCheck,
  FolderPlus,
  Layers,
  LayoutDashboard,
  Loader2,
  PanelLeftOpen,
  Zap,
} from "lucide-react";
import {
  ActivityLog,
  AppConfig,
  AppLanguage,
  AppMode,
  ExamTest,
  Note,
  SubjectNotebook,
  ThemeMode,
} from "@/types/schema";
import { getTranslations } from "@/lib/i18n";
import { getSavedVaultRoot, setSavedVaultRoot, vaultService } from "@/services/vaultService";
import { cn } from "@/lib/utils";
import { Sidebar } from "@/components/layout/Sidebar";
import { VaultSetupScreen } from "@/components/layout/VaultSetupScreen";
import { OverviewWorkspace } from "@/components/overview/OverviewWorkspace";
import { NoteWorkspace } from "@/components/notes/NoteWorkspace";
import { FlashcardWorkspace } from "@/components/flashcards/FlashcardWorkspace";
import { QuizWorkspace } from "@/components/quiz/QuizWorkspace";
import { TestsWorkspace } from "@/components/tests/TestsWorkspace";
import { Button } from "@/components/ui/primitives";

function applyOrderByIds<T extends { id: string }>(
  list: T[],
  order: string[] | undefined,
  fallbackCompare: (a: T, b: T) => number
): T[] {
  if (!order || order.length === 0) return [...list].sort(fallbackCompare);
  const orderMap = new Map(order.map((id, idx) => [id, idx]));
  return [...list].sort((a, b) => {
    const ia = orderMap.has(a.id) ? orderMap.get(a.id)! : Number.MAX_SAFE_INTEGER;
    const ib = orderMap.has(b.id) ? orderMap.get(b.id)! : Number.MAX_SAFE_INTEGER;
    if (ia !== ib) return ia - ib;
    return fallbackCompare(a, b);
  });
}

function applyVaultOrdering(
  subjects: SubjectNotebook[],
  subjectOrder: string[] | undefined,
  noteOrder: Record<string, string[]> | undefined
): SubjectNotebook[] {
  const orderedSubjects = applyOrderByIds(subjects, subjectOrder, (a, b) =>
    a.name.localeCompare(b.name)
  );
  return orderedSubjects.map((sub) => ({
    ...sub,
    notes: applyOrderByIds(sub.notes, noteOrder?.[sub.id], (a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    ),
  }));
}

export function App() {
  const [vaultRoot, setVaultRoot] = React.useState<string | null>(null);
  const [config, setConfig] = React.useState<AppConfig | null>(null);
  const [activityLog, setActivityLog] = React.useState<ActivityLog>({
    version: "1.0.0",
    days: {},
  });
  const [subjects, setSubjects] = React.useState<SubjectNotebook[]>([]);
  const [activeSubjectId, setActiveSubjectId] = React.useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = React.useState<string | null>(null);
  const [activeMode, setActiveMode] = React.useState<AppMode>("overview");
  const [overviewSubjectFilter, setOverviewSubjectFilter] = React.useState<string>("all");
  const [theme, setTheme] = React.useState<ThemeMode>("dark");
  const [language, setLanguage] = React.useState<AppLanguage>("en");
  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  const [booting, setBooting] = React.useState(true);
  const [setupLoading, setSetupLoading] = React.useState(false);
  const [setupError, setSetupError] = React.useState<string | null>(null);

  const t = React.useMemo(() => getTranslations(language), [language]);

  React.useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  React.useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const loadVault = React.useCallback(
    async (rootPath: string, seedIfEmpty = false) => {
      const { config: loadedCfg, activity } = await vaultService.initializeVault(rootPath);
      let scanned = await vaultService.scanVault(rootPath);

      if (seedIfEmpty && scanned.length === 0) {
        await vaultService.seedStarterSubjects(rootPath);
        scanned = await vaultService.scanVault(rootPath);
      }

      const ordered = applyVaultOrdering(
        scanned,
        loadedCfg.subjectOrder,
        loadedCfg.noteOrder
      );

      setVaultRoot(rootPath);
      setConfig(loadedCfg);
      setActivityLog(activity);
      setTheme(loadedCfg.theme);
      setLanguage(loadedCfg.language ?? "en");
      setSubjects(ordered);

      const preferredSubject =
        ordered.find((s) => s.id === loadedCfg.lastOpenedSubjectId) ??
        ordered[0] ??
        null;
      setActiveSubjectId(preferredSubject?.id ?? null);
      setSelectedNoteId(preferredSubject?.notes[0]?.id ?? null);
    },
    []
  );

  React.useEffect(() => {
    const saved = getSavedVaultRoot();
    if (!saved) {
      setBooting(false);
      return;
    }
    loadVault(saved, false)
      .catch(() => {
        setSavedVaultRoot(null);
      })
      .finally(() => setBooting(false));
  }, [loadVault]);

  const handleSelectVault = async (seedStarter: boolean) => {
    setSetupError(null);
    setSetupLoading(true);
    try {
      const picked = await vaultService.pickVaultDirectory();
      if (!picked) {
        setSetupLoading(false);
        return;
      }
      await loadVault(picked, seedStarter);
    } catch (err) {
      setSetupError(
        err instanceof Error
          ? err.message
          : "Failed to initialize the selected vault directory."
      );
    } finally {
      setSetupLoading(false);
    }
  };

  const handleSwitchVault = () => {
    setSavedVaultRoot(null);
    setVaultRoot(null);
    setSubjects([]);
    setActiveSubjectId(null);
  };

  const handleToggleTheme = async () => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    setTheme(next);
    if (vaultRoot && config) {
      const updated = { ...config, theme: next };
      setConfig(updated);
      await vaultService.saveConfig(vaultRoot, updated);
    }
  };

  const handleChangeLanguage = async (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    if (vaultRoot && config) {
      const updated = { ...config, language: nextLang };
      setConfig(updated);
      await vaultService.saveConfig(vaultRoot, updated);
    }
  };

  const handleSelectSubject = async (subjectId: string) => {
    setActiveSubjectId(subjectId);
    const sub = subjects.find((s) => s.id === subjectId);
    setSelectedNoteId(sub?.notes[0]?.id ?? null);
    setActiveMode((prev) => (prev === "overview" ? "notes" : prev));
    if (vaultRoot && config) {
      const updated = { ...config, lastOpenedSubjectId: subjectId };
      setConfig(updated);
      await vaultService.saveConfig(vaultRoot, updated);
    }
  };

  const handleOpenNoteFromOverview = async (subjectId: string, noteId: string) => {
    setActiveSubjectId(subjectId);
    setSelectedNoteId(noteId);
    setActiveMode("notes");
    if (vaultRoot && config) {
      const updated = { ...config, lastOpenedSubjectId: subjectId };
      setConfig(updated);
      await vaultService.saveConfig(vaultRoot, updated);
    }
  };

  const handleOpenStudyModeFromOverview = async (
    subjectId: string,
    mode: "flashcards" | "quiz" | "tests"
  ) => {
    setActiveSubjectId(subjectId);
    const sub = subjects.find((s) => s.id === subjectId);
    setSelectedNoteId(sub?.notes[0]?.id ?? null);
    setActiveMode(mode);
    if (vaultRoot && config) {
      const updated = { ...config, lastOpenedSubjectId: subjectId };
      setConfig(updated);
      await vaultService.saveConfig(vaultRoot, updated);
    }
  };

  const handleReorderSubjects = async (orderedIds: string[]) => {
    setSubjects((prev) => applyVaultOrdering(prev, orderedIds, config?.noteOrder));
    if (vaultRoot && config) {
      const updated = { ...config, subjectOrder: orderedIds };
      setConfig(updated);
      await vaultService.saveConfig(vaultRoot, updated);
    }
  };

  const handleReorderNotes = async (subjectId: string, orderedNoteIds: string[]) => {
    const nextNoteOrder = {
      ...(config?.noteOrder ?? {}),
      [subjectId]: orderedNoteIds,
    };
    setSubjects((prev) =>
      prev.map((sub) =>
        sub.id === subjectId
          ? {
              ...sub,
              notes: applyOrderByIds(sub.notes, orderedNoteIds, (a, b) =>
                b.updatedAt.localeCompare(a.updatedAt)
              ),
            }
          : sub
      )
    );
    if (vaultRoot && config) {
      const updated = { ...config, noteOrder: nextNoteOrder };
      setConfig(updated);
      await vaultService.saveConfig(vaultRoot, updated);
    }
  };

  const handleCreateSubject = async (name: string) => {
    if (!vaultRoot) return;
    const created = await vaultService.createSubject(vaultRoot, name);
    const scanned = await vaultService.scanVault(vaultRoot);
    const nextOrder = [
      ...(config?.subjectOrder ?? subjects.map((s) => s.id)).filter(
        (id) => id !== created.id
      ),
      created.id,
    ];
    const ordered = applyVaultOrdering(scanned, nextOrder, config?.noteOrder);
    setSubjects(ordered);
    setActiveSubjectId(created.id);
    setSelectedNoteId(null);
    setActiveMode("notes");
    if (config) {
      const updated = {
        ...config,
        subjectOrder: nextOrder,
        lastOpenedSubjectId: created.id,
      };
      setConfig(updated);
      await vaultService.saveConfig(vaultRoot, updated);
    }
  };

  const handleDeleteSubject = async (subjectId: string) => {
    if (!vaultRoot) return;
    await vaultService.deleteSubject(vaultRoot, subjectId);
    const scanned = await vaultService.scanVault(vaultRoot);
    const nextOrder = (config?.subjectOrder ?? []).filter((id) => id !== subjectId);
    const nextNoteOrder = { ...(config?.noteOrder ?? {}) };
    delete nextNoteOrder[subjectId];
    const ordered = applyVaultOrdering(scanned, nextOrder, nextNoteOrder);
    setSubjects(ordered);
    if (activeSubjectId === subjectId) {
      setActiveSubjectId(ordered[0]?.id ?? null);
      setSelectedNoteId(ordered[0]?.notes[0]?.id ?? null);
    }
    if (overviewSubjectFilter === subjectId) {
      setOverviewSubjectFilter("all");
    }
    if (config) {
      const updated = { ...config, subjectOrder: nextOrder, noteOrder: nextNoteOrder };
      setConfig(updated);
      await vaultService.saveConfig(vaultRoot, updated);
    }
  };

  const handleSaveNote = async (
    note: Note,
    options?: { edited?: boolean; completed?: boolean; touchUpdatedAt?: boolean }
  ) => {
    if (!vaultRoot) return;
    const saved = await vaultService.saveNote(vaultRoot, note, {
      touchUpdatedAt: options?.touchUpdatedAt ?? true,
    });
    const customOrder = config?.noteOrder?.[saved.subjectId];
    let createdNewNote = false;

    setSubjects((prev) =>
      prev.map((sub) => {
        if (sub.id !== saved.subjectId) return sub;
        const existsInList = sub.notes.some((n) => n.id === saved.id);
        if (!existsInList) createdNewNote = true;
        const nextNotes = existsInList
          ? sub.notes.map((n) => (n.id === saved.id ? saved : n))
          : [saved, ...sub.notes];

        // Preserve user's custom drag-and-drop note order if present
        const orderedNotes =
          customOrder && customOrder.length > 0
            ? applyOrderByIds(
                nextNotes,
                existsInList ? customOrder : [saved.id, ...customOrder],
                (a, b) => b.updatedAt.localeCompare(a.updatedAt)
              )
            : nextNotes;

        return { ...sub, notes: orderedNotes };
      })
    );

    if (createdNewNote && config && customOrder && customOrder.length > 0) {
      const nextNoteOrder = {
        ...config.noteOrder,
        [saved.subjectId]: [saved.id, ...customOrder.filter((id) => id !== saved.id)],
      };
      const updatedCfg = { ...config, noteOrder: nextNoteOrder };
      setConfig(updatedCfg);
      await vaultService.saveConfig(vaultRoot, updatedCfg);
    }

    if (options && (options.edited || options.completed)) {
      const nextLog = await vaultService.recordActivity(vaultRoot, activityLog, {
        notesEdited: options.edited ? 1 : 0,
        notesCompleted: options.completed ? 1 : 0,
      });
      setActivityLog(nextLog);
    }
  };

  const handleDeleteNote = async (subjectId: string, noteId: string) => {
    if (!vaultRoot) return;
    await vaultService.deleteNote(vaultRoot, subjectId, noteId);
    setSubjects((prev) =>
      prev.map((sub) =>
        sub.id === subjectId
          ? { ...sub, notes: sub.notes.filter((n) => n.id !== noteId) }
          : sub
      )
    );
    if (config?.noteOrder?.[subjectId]) {
      const nextNoteOrder = {
        ...config.noteOrder,
        [subjectId]: config.noteOrder[subjectId].filter((id) => id !== noteId),
      };
      const updatedCfg = { ...config, noteOrder: nextNoteOrder };
      setConfig(updatedCfg);
      await vaultService.saveConfig(vaultRoot, updatedCfg);
    }
  };

  const handleSaveTest = async (test: ExamTest) => {
    if (!vaultRoot) return;
    const saved = await vaultService.saveTest(vaultRoot, test);
    setSubjects((prev) =>
      prev.map((sub) => {
        if (sub.id !== saved.subjectId) return sub;
        const existsInList = sub.tests.some((t) => t.id === saved.id);
        const nextTests = existsInList
          ? sub.tests.map((t) => (t.id === saved.id ? saved : t))
          : [saved, ...sub.tests];
        nextTests.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        return { ...sub, tests: nextTests };
      })
    );
  };

  const handleRecordFlashcardAction = async () => {
    if (!vaultRoot) return;
    const nextLog = await vaultService.recordActivity(vaultRoot, activityLog, {
      cardsReviewed: 1,
    });
    setActivityLog(nextLog);
  };

  const handleRecordQuizCompleted = async () => {
    if (!vaultRoot) return;
    const nextLog = await vaultService.recordActivity(vaultRoot, activityLog, {
      quizzesTaken: 1,
    });
    setActivityLog(nextLog);
  };

  const activeSubject = React.useMemo(
    () => subjects.find((s) => s.id === activeSubjectId) ?? subjects[0] ?? null,
    [subjects, activeSubjectId]
  );

  if (booting) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background text-muted-foreground gap-2.5">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <span className="text-sm font-medium">{t.loadingVault}</span>
      </div>
    );
  }

  if (!vaultRoot) {
    return (
      <VaultSetupScreen
        onSelectVault={handleSelectVault}
        loading={setupLoading}
        error={setupError}
        language={language}
        onChangeLanguage={(lang) => setLanguage(lang)}
        t={t}
      />
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-background text-foreground">
      {/* Collapsible Left Subject Sidebar (with integrated Brand, Overview, Theme, Language) */}
      {sidebarOpen && (
        <Sidebar
          vaultRoot={vaultRoot}
          subjects={subjects}
          activeSubjectId={activeSubject?.id ?? null}
          isOverviewActive={activeMode === "overview"}
          theme={theme}
          language={language}
          t={t}
          onSelectOverview={() => setActiveMode("overview")}
          onSelectSubject={(id) => void handleSelectSubject(id)}
          onCreateSubject={handleCreateSubject}
          onDeleteSubject={handleDeleteSubject}
          onReorderSubjects={handleReorderSubjects}
          onToggleTheme={() => void handleToggleTheme()}
          onChangeLanguage={(lang) => void handleChangeLanguage(lang)}
          onCollapse={() => setSidebarOpen(false)}
          onSwitchVault={handleSwitchVault}
        />
      )}

      {/* Right Main Area: Sub-Navbar (Overview Header or Notes / Flashcard / Quiz / Test) + Workspace */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <header
          className={cn(
            "h-12 shrink-0 border-b border-border bg-card/85 px-4 flex justify-between gap-2",
            activeMode === "overview" ? "items-center" : "items-end"
          )}
        >
          <div
            className={cn(
              "flex min-w-0 gap-2",
              activeMode === "overview" ? "items-center" : "items-end"
            )}
          >
            {!sidebarOpen && (
              <div className="self-center flex items-center gap-1.5 mr-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-primary"
                  onClick={() => setSidebarOpen(true)}
                  title={t.expandSidebar}
                >
                  <PanelLeftOpen className="h-4 w-4" />
                </Button>
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <Brain className="h-3.5 w-3.5" />
                </div>
                {activeMode !== "overview" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-primary"
                    onClick={() => setActiveMode("overview")}
                    title={t.tabOverview}
                  >
                    <LayoutDashboard className="h-4 w-4" />
                  </Button>
                )}
                <span className="h-4 w-px bg-border mx-1" />
              </div>
            )}

            {activeMode === "overview" ? (
              <div className="flex items-center gap-2 min-w-0">
                <LayoutDashboard className="h-4 w-4 text-primary shrink-0" />
                <span className="text-sm font-bold tracking-tight truncate">
                  {t.tabOverview}
                </span>
              </div>
            ) : (
              <nav className="flex items-center gap-1 -mb-px">
                {(
                  [
                    { id: "notes", label: t.tabNotes, icon: BookOpen },
                    { id: "flashcards", label: t.tabFlashcard, icon: Layers },
                    { id: "quiz", label: t.tabQuiz, icon: Zap },
                    { id: "tests", label: t.tabTest, icon: ClipboardCheck },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveMode(id)}
                    className={cn(
                      "inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-all",
                      activeMode === id
                        ? "border-primary text-primary bg-primary/5 rounded-t-md"
                        : "border-transparent text-muted-foreground hover:text-foreground hover:bg-secondary/40 rounded-t-md"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </button>
                ))}
              </nav>
            )}
          </div>

          {activeMode === "overview" && subjects.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto py-1">
              <button
                type="button"
                onClick={() => setOverviewSubjectFilter("all")}
                className={cn(
                  "shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                  overviewSubjectFilter === "all"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                )}
              >
                {t.ovAllSubjects}
              </button>
              {subjects.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setOverviewSubjectFilter(sub.id)}
                  className={cn(
                    "shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    overviewSubjectFilter === sub.id
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                  )}
                >
                  {sub.name}
                </button>
              ))}
            </div>
          )}
        </header>

        {/* Active Workspace Content */}
        <main className="flex-1 flex min-h-0 overflow-hidden">
          {activeMode === "overview" &&
            (subjects.length > 0 ? (
              <OverviewWorkspace
                subjects={subjects}
                activityLog={activityLog}
                selectedSubjectFilter={overviewSubjectFilter}
                t={t}
                onOpenNote={(subjectId, noteId) =>
                  void handleOpenNoteFromOverview(subjectId, noteId)
                }
                onOpenStudyMode={(subjectId, mode) =>
                  void handleOpenStudyModeFromOverview(subjectId, mode)
                }
              />
            ) : (
              <NoSubjectPlaceholder
                t={t}
                onCreate={() => void handleCreateSubject("CHN")}
              />
            ))}

          {activeMode === "notes" &&
            (activeSubject ? (
              <NoteWorkspace
                vaultRoot={vaultRoot}
                subject={activeSubject}
                selectedNoteId={selectedNoteId}
                t={t}
                onSelectNote={setSelectedNoteId}
                onSaveNote={handleSaveNote}
                onDeleteNote={handleDeleteNote}
                onReorderNotes={(ids) => void handleReorderNotes(activeSubject.id, ids)}
              />
            ) : (
              <NoSubjectPlaceholder
                t={t}
                onCreate={() => void handleCreateSubject("CHN")}
              />
            ))}

          {activeMode === "flashcards" &&
            (activeSubject ? (
              <FlashcardWorkspace
                subject={activeSubject}
                t={t}
                onRecordStudyAction={handleRecordFlashcardAction}
              />
            ) : (
              <NoSubjectPlaceholder
                t={t}
                onCreate={() => void handleCreateSubject("CHN")}
              />
            ))}

          {activeMode === "quiz" &&
            (activeSubject ? (
              <QuizWorkspace
                allSubjects={subjects}
                subject={activeSubject}
                t={t}
                onRecordQuizCompleted={handleRecordQuizCompleted}
              />
            ) : (
              <NoSubjectPlaceholder
                t={t}
                onCreate={() => void handleCreateSubject("CHN")}
              />
            ))}

          {activeMode === "tests" &&
            (activeSubject ? (
              <TestsWorkspace
                allSubjects={subjects}
                subject={activeSubject}
                t={t}
                onSaveTest={handleSaveTest}
                onRecordTestCompleted={handleRecordQuizCompleted}
              />
            ) : (
              <NoSubjectPlaceholder
                t={t}
                onCreate={() => void handleCreateSubject("CHN")}
              />
            ))}
        </main>
      </div>
    </div>
  );
}

const NoSubjectPlaceholder: React.FC<{
  t: ReturnType<typeof getTranslations>;
  onCreate: () => void;
}> = ({ t, onCreate }) => (
  <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
      <FolderPlus className="h-7 w-7" />
    </div>
    <h3 className="mt-4 text-lg font-semibold">{t.noSubjectHeading}</h3>
    <p className="mt-1 text-sm text-muted-foreground max-w-sm">
      {t.noSubjectDesc}
    </p>
    <Button className="mt-5" onClick={onCreate}>
      <FolderPlus className="h-4 w-4" />
      {t.createFirstSubject}
    </Button>
  </div>
);

export default App;
