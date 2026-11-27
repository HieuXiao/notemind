import React from "react";
import {
  Brain,
  FolderKanban,
  FolderOpen,
  FolderPlus,
  Globe,
  GripVertical,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  Sun,
  Trash2,
} from "lucide-react";
import { AppLanguage, SubjectNotebook, ThemeMode } from "@/types/schema";
import { LANGUAGE_OPTIONS, Translations } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button, Input, Modal } from "@/components/ui/primitives";

interface SidebarProps {
  vaultRoot: string;
  subjects: SubjectNotebook[];
  activeSubjectId: string | null;
  isOverviewActive: boolean;
  theme: ThemeMode;
  language: AppLanguage;
  t: Translations;
  onSelectOverview: () => void;
  onSelectSubject: (subjectId: string) => void;
  onCreateSubject: (name: string) => Promise<void>;
  onDeleteSubject: (subjectId: string) => Promise<void>;
  onReorderSubjects: (orderedIds: string[]) => Promise<void>;
  onToggleTheme: () => void;
  onChangeLanguage: (lang: AppLanguage) => void;
  onCollapse: () => void;
  onSwitchVault: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  vaultRoot,
  subjects,
  activeSubjectId,
  isOverviewActive,
  theme,
  language,
  t,
  onSelectOverview,
  onSelectSubject,
  onCreateSubject,
  onDeleteSubject,
  onReorderSubjects,
  onToggleTheme,
  onChangeLanguage,
  onCollapse,
  onSwitchVault,
}) => {
  const [newSubjectOpen, setNewSubjectOpen] = React.useState(false);
  const [newSubjectName, setNewSubjectName] = React.useState("");
  const [creating, setCreating] = React.useState(false);

  // Pointer-based Hold & Drop Reorder
  const [draggingId, setDraggingId] = React.useState<string | null>(null);
  const [overIndex, setOverIndex] = React.useState<number | null>(null);
  const dragStartYRef = React.useRef<number>(0);
  const dragActiveRef = React.useRef<boolean>(false);
  const suppressClickRef = React.useRef<boolean>(false);
  const itemRefs = React.useRef<Record<string, HTMLDivElement | null>>({});

  const subjectsRef = React.useRef(subjects);
  subjectsRef.current = subjects;
  const overIndexRef = React.useRef<number | null>(null);
  overIndexRef.current = overIndex;

  const handlePointerDownItem = (
    e: React.PointerEvent<HTMLDivElement>,
    subjectId: string,
    index: number
  ) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;

    dragStartYRef.current = e.clientY;
    dragActiveRef.current = false;

    const handleMove = (moveEvt: PointerEvent) => {
      const dy = Math.abs(moveEvt.clientY - dragStartYRef.current);
      if (!dragActiveRef.current && dy > 5) {
        dragActiveRef.current = true;
        suppressClickRef.current = true;
        setDraggingId(subjectId);
        setOverIndex(index);
      }
      if (!dragActiveRef.current) return;

      const list = subjectsRef.current;
      let targetIdx = list.length - 1;
      for (let i = 0; i < list.length; i++) {
        const el = itemRefs.current[list[i].id];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (moveEvt.clientY < rect.top + rect.height / 2) {
          targetIdx = i;
          break;
        }
      }
      setOverIndex(targetIdx);
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);

      if (dragActiveRef.current) {
        const list = subjectsRef.current;
        const fromIdx = list.findIndex((s) => s.id === subjectId);
        const toIdx = overIndexRef.current;
        if (fromIdx !== -1 && toIdx !== null && fromIdx !== toIdx) {
          const nextIds = list.map((s) => s.id);
          const [moved] = nextIds.splice(fromIdx, 1);
          nextIds.splice(toIdx, 0, moved);
          void onReorderSubjects(nextIds);
        }
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 60);
      }

      dragActiveRef.current = false;
      setDraggingId(null);
      setOverIndex(null);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    setCreating(true);
    try {
      await onCreateSubject(newSubjectName.trim());
      setNewSubjectName("");
      setNewSubjectOpen(false);
    } finally {
      setCreating(false);
    }
  };

  const vaultDisplayName = React.useMemo(() => {
    const parts = vaultRoot.replace(/\\/g, "/").split("/").filter(Boolean);
    return parts[parts.length - 1] || vaultRoot;
  }, [vaultRoot]);

  return (
    <aside className="w-60 shrink-0 border-r border-border bg-card flex flex-col min-h-0 select-none">
      {/* Integrated Brand Header (replaces top full-width navbar; aligned h-12 with right sub-navbar) */}
      <div className="h-12 shrink-0 border-b border-border bg-gradient-to-r from-primary/10 to-card px-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm shadow-primary/30">
            <Brain className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold tracking-tight truncate">
            Note<span className="text-primary">Mind</span>
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onToggleTheme}
            title={theme === "dark" ? t.switchThemeLight : t.switchThemeDark}
          >
            {theme === "dark" ? (
              <Sun className="h-3.5 w-3.5 text-primary" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-primary" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            onClick={onCollapse}
            title={t.collapseSidebar}
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Top-Level Overview Tab */}
      <div className="shrink-0 px-2.5 pt-2.5 pb-2 border-b border-border/70">
        <button
          type="button"
          onClick={onSelectOverview}
          className={cn(
            "w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-all border",
            isOverviewActive
              ? "bg-accent border-primary/35 text-accent-foreground font-semibold shadow-xs"
              : "border-transparent text-foreground/85 hover:bg-secondary/75 font-medium"
          )}
        >
          <LayoutDashboard
            className={cn(
              "h-4 w-4 shrink-0",
              isOverviewActive ? "text-primary" : "text-muted-foreground"
            )}
          />
          <span className="truncate">{t.tabOverview}</span>
        </button>
      </div>

      {/* Subject Section Row */}
      <div className="shrink-0 flex items-center justify-between px-4 pt-3 pb-1.5">
        <span className="text-xs font-bold uppercase tracking-wider text-primary">
          {t.subjectHeader}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-primary"
          onClick={() => setNewSubjectOpen(true)}
          title={t.addSubjectTooltip}
        >
          <FolderPlus className="h-4 w-4" />
        </Button>
      </div>

      {/* Reorderable Subject List */}
      <div className="flex-1 overflow-y-auto stable-scroll px-2.5 pb-2.5 space-y-1">
        {subjects.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-4 text-center">
            <p className="text-xs text-muted-foreground">{t.noSubjectsYet}</p>
            <Button
              variant="outline"
              size="xs"
              className="mt-2.5"
              onClick={() => setNewSubjectOpen(true)}
            >
              <FolderPlus className="h-3.5 w-3.5" />
              {t.addSubjectBtn}
            </Button>
          </div>
        ) : (
          subjects.map((subject, idx) => {
            const isSelected = !isOverviewActive && activeSubjectId === subject.id;
            const isDragging = draggingId === subject.id;
            const isDropTarget =
              draggingId !== null &&
              overIndex === idx &&
              draggingId !== subject.id;

            return (
              <div
                key={subject.id}
                ref={(el) => {
                  itemRefs.current[subject.id] = el;
                }}
                onPointerDown={(e) => handlePointerDownItem(e, subject.id, idx)}
                onClick={() => {
                  if (suppressClickRef.current) return;
                  onSelectSubject(subject.id);
                }}
                className={cn(
                  "group relative flex items-center justify-between rounded-lg px-2.5 py-2 transition-all cursor-grab active:cursor-grabbing border",
                  isSelected
                    ? "bg-accent border-primary/35 text-accent-foreground font-semibold shadow-xs"
                    : "border-transparent text-foreground/85 hover:bg-secondary/75",
                  isDragging && "opacity-55 scale-[0.98] ring-2 ring-primary/50",
                  isDropTarget && "border-t-2 border-t-primary bg-primary/8"
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <GripVertical className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
                  <FolderKanban
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isSelected ? "text-primary" : "text-muted-foreground"
                    )}
                  />
                  <span className="truncate text-sm leading-snug">
                    {subject.name}
                  </span>
                </div>
                <button
                  type="button"
                  title={t.deleteSubjectTooltip(subject.name)}
                  onClick={(e) => {
                    e.stopPropagation();
                    const ok = window.confirm(
                      t.deleteSubjectConfirm(subject.folderName)
                    );
                    if (ok) void onDeleteSubject(subject.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 rounded p-1 text-muted-foreground hover:bg-destructive/15 hover:text-destructive transition-opacity"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Language Switcher Row (EN / RU / ZH) */}
      <div className="shrink-0 border-t border-border/70 px-3 py-2 bg-card/70 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <Globe className="h-3.5 w-3.5 text-primary" />
          {t.languageLabel}
        </span>
        <div className="inline-flex items-center rounded-md border border-border bg-secondary/50 p-0.5">
          {LANGUAGE_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => onChangeLanguage(opt.code)}
              title={opt.name}
              className={cn(
                "rounded px-2 py-0.5 text-[11px] font-semibold transition-colors",
                language === opt.code
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {opt.short}
            </button>
          ))}
        </div>
      </div>

      {/* Vault Footer — Fixed h-12 aligned edge-to-edge with workspace footer */}
      <div className="h-12 shrink-0 border-t border-border px-3 bg-muted/40 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-foreground truncate">
            <FolderOpen className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="truncate" title={vaultRoot}>
              {vaultDisplayName}
            </span>
          </div>
          <p
            className="text-[10px] text-muted-foreground truncate leading-tight"
            title={vaultRoot}
          >
            {vaultRoot}
          </p>
        </div>
        <Button variant="outline" size="xs" onClick={onSwitchVault}>
          {t.switchVault}
        </Button>
      </div>

      {/* New Subject Modal */}
      <Modal
        open={newSubjectOpen}
        onClose={() => setNewSubjectOpen(false)}
        title={t.createSubjectTitle}
        description={t.createSubjectDesc}
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              {t.subjectNameLabel}
            </label>
            <Input
              autoFocus
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder={t.subjectNamePlaceholder}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setNewSubjectOpen(false)}
            >
              {t.cancel}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={creating || !newSubjectName.trim()}
            >
              {creating ? t.creating : t.createSubjectSubmit}
            </Button>
          </div>
        </form>
      </Modal>
    </aside>
  );
};
