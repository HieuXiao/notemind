import React from "react";
import {
  BookOpen,
  Clock,
  Eye,
  FilePlus2,
  FileText,
  GripVertical,
  HelpCircle,
  Keyboard,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Trash2,
} from "lucide-react";
import {
  Note,
  NoteEntryLabel,
  StructuredNoteEntry,
  SubjectNotebook,
  generateId,
  nowIso,
} from "@/types/schema";
import { Translations } from "@/lib/i18n";
import { NOTE_LABEL_META } from "@/lib/noteLabels";
import { cn, formatDateTime, getDigitFromKeyEvent } from "@/lib/utils";
import { Badge, Button, Input, Modal, Textarea } from "@/components/ui/primitives";

interface NoteWorkspaceProps {
  vaultRoot: string;
  subject: SubjectNotebook;
  selectedNoteId: string | null;
  t: Translations;
  onSelectNote: (noteId: string | null) => void;
  onSaveNote: (
    note: Note,
    options?: { edited?: boolean; completed?: boolean; touchUpdatedAt?: boolean }
  ) => Promise<void>;
  onDeleteNote: (subjectId: string, noteId: string) => Promise<void>;
  onReorderNotes: (orderedNoteIds: string[]) => void;
}

type VisibleFieldKey = "term" | "meaning" | "phonetic";

const VISIBLE_FIELDS: VisibleFieldKey[] = ["term", "meaning", "phonetic"];

function createEmptyEntry(label: NoteEntryLabel = 0): StructuredNoteEntry {
  return {
    id: generateId(),
    label,
    term: "",
    meaning: "",
    phonetic: "",
    example: "",
  };
}

function isRowEmpty(entry: StructuredNoteEntry): boolean {
  return (
    !entry.term.trim() &&
    !entry.meaning.trim() &&
    !entry.phonetic.trim() &&
    !entry.example.trim()
  );
}

/**
 * Keeps exactly one trailing empty row ("Add note...") at the bottom of the sheet
 * so users never need a separate "+ Add row" footer button.
 */
function ensureTrailingEmptyRow(rows: StructuredNoteEntry[]): StructuredNoteEntry[] {
  if (rows.length === 0) return [createEmptyEntry(0)];
  const last = rows[rows.length - 1];
  if (!isRowEmpty(last)) {
    return [...rows, createEmptyEntry(0)];
  }
  return rows;
}

/**
 * Canonical content fingerprint used to guarantee updatedAt ONLY changes
 * when the note's actual title or non-empty entries change.
 */
function buildContentSignature(
  noteTitle: string,
  noteEntries: StructuredNoteEntry[]
): string {
  const nonEmpty = noteEntries
    .filter((e) => !isRowEmpty(e))
    .map((e) => ({
      id: e.id,
      label: e.label,
      term: e.term,
      meaning: e.meaning,
      phonetic: e.phonetic,
      example: e.example,
    }));
  return JSON.stringify({
    title: noteTitle.trim(),
    entries: nonEmpty,
  });
}

function entriesToPlainText(entries: StructuredNoteEntry[]): string {
  return entries
    .filter((e) => !isRowEmpty(e))
    .map((e) =>
      [
        `[${NOTE_LABEL_META[e.label].name}]`,
        e.term.trim(),
        e.phonetic.trim(),
        e.meaning.trim(),
        e.example.trim(),
      ]
        .filter(Boolean)
        .join(" — ")
    )
    .join("\n");
}

const AutoGrowCell: React.FC<{
  value: string;
  placeholder?: string;
  showIdleBorder?: boolean;
  bold?: boolean;
  inputRef: (el: HTMLTextAreaElement | null) => void;
  onChange: (val: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onBlur?: () => void;
}> = ({
  value,
  placeholder,
  showIdleBorder = false,
  bold,
  inputRef,
  onChange,
  onKeyDown,
  onBlur,
}) => {
  const localRef = React.useRef<HTMLTextAreaElement | null>(null);

  const resize = React.useCallback(() => {
    const el = localRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(32, el.scrollHeight)}px`;
  }, []);

  React.useLayoutEffect(() => {
    resize();
  }, [value, resize]);

  return (
    <textarea
      ref={(el) => {
        localRef.current = el;
        inputRef(el);
      }}
      rows={1}
      value={value}
      spellCheck={false}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      className={cn(
        "w-full resize-none overflow-hidden rounded-md px-2.5 py-1.5 text-sm leading-5 transition-colors focus:border-primary focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring/60 placeholder:text-primary/55",
        showIdleBorder
          ? "border border-primary/35 bg-primary/[0.04] hover:border-primary/55"
          : "border border-transparent bg-transparent hover:bg-secondary/35",
        bold && "font-semibold text-foreground"
      )}
    />
  );
};

export const NoteWorkspace: React.FC<NoteWorkspaceProps> = ({
  subject,
  selectedNoteId,
  t,
  onSelectNote,
  onSaveNote,
  onDeleteNote,
  onReorderNotes,
}) => {
  const [notesPanelOpen, setNotesPanelOpen] = React.useState(true);
  const [noteListQuery, setNoteListQuery] = React.useState("");
  const [entrySearch, setEntrySearch] = React.useState("");
  const [labelFilter, setLabelFilter] = React.useState<"all" | NoteEntryLabel>("all");
  const [title, setTitle] = React.useState("");
  const [entries, setEntries] = React.useState<StructuredNoteEntry[]>([]);
  const [activeLabelRowId, setActiveLabelRowId] = React.useState<string | null>(null);
  const [detailRowId, setDetailRowId] = React.useState<string | null>(null);
  const [deleteConfirmRowId, setDeleteConfirmRowId] = React.useState<string | null>(null);

  // Create Note Modal state (prompts user for note name first)
  const [createModalOpen, setCreateModalOpen] = React.useState(false);
  const [newNoteTitle, setNewNoteTitle] = React.useState("");
  const [creatingNote, setCreatingNote] = React.useState(false);

  // Pointer-based Hold & Drop Reorder for Notes List
  const [draggingNoteId, setDraggingNoteId] = React.useState<string | null>(null);
  const [overNoteIndex, setOverNoteIndex] = React.useState<number | null>(null);
  const noteDragStartYRef = React.useRef<number>(0);
  const noteDragActiveRef = React.useRef<boolean>(false);
  const suppressNoteClickRef = React.useRef<boolean>(false);
  const noteItemRefs = React.useRef<Record<string, HTMLDivElement | null>>({});
  const notesRef = React.useRef(subject.notes);
  notesRef.current = subject.notes;
  const overNoteIndexRef = React.useRef<number | null>(null);
  overNoteIndexRef.current = overNoteIndex;

  const cellRefs = React.useRef<Record<string, HTMLTextAreaElement | null>>({});
  const labelBtnRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});
  const saveTimeoutRef = React.useRef<number | null>(null);
  const lastSavedSignatureRef = React.useRef<string>("");

  const activeNote = React.useMemo(
    () => subject.notes.find((n) => n.id === selectedNoteId) ?? subject.notes[0] ?? null,
    [subject.notes, selectedNoteId]
  );

  React.useEffect(() => {
    if (activeNote && activeNote.id !== selectedNoteId) {
      onSelectNote(activeNote.id);
    }
  }, [activeNote, selectedNoteId, onSelectNote]);

  const activeNoteRef = React.useRef<Note | null>(activeNote);
  activeNoteRef.current = activeNote;
  const titleRef = React.useRef(title);
  titleRef.current = title;
  const entriesRef = React.useRef(entries);
  entriesRef.current = entries;

  const lastLoadedNoteIdRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!activeNote) {
      setTitle("");
      setEntries([]);
      setActiveLabelRowId(null);
      setDetailRowId(null);
      setDeleteConfirmRowId(null);
      lastLoadedNoteIdRef.current = null;
      lastSavedSignatureRef.current = "";
      return;
    }
    if (lastLoadedNoteIdRef.current !== activeNote.id) {
      lastLoadedNoteIdRef.current = activeNote.id;
      setTitle(activeNote.title);
      const loaded = ensureTrailingEmptyRow(activeNote.entries ?? []);
      setEntries(loaded);
      lastSavedSignatureRef.current = buildContentSignature(
        activeNote.title,
        activeNote.entries ?? []
      );
      setActiveLabelRowId(null);
      setDetailRowId(null);
      setDeleteConfirmRowId(null);
    }
  }, [activeNote]);

  const persistNoteIfChanged = React.useCallback(
    async (
      nextTitle: string,
      nextEntries: StructuredNoteEntry[],
      logEdited = true
    ) => {
      const current = activeNoteRef.current;
      if (!current) return;
      if (saveTimeoutRef.current) {
        window.clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
      }

      const resolvedTitle = nextTitle.trim() || t.untitledNote;
      const nextSig = buildContentSignature(resolvedTitle, nextEntries);
      // Do NOT save or bump updatedAt if actual content has not changed!
      if (nextSig === lastSavedSignatureRef.current) {
        return;
      }

      lastSavedSignatureRef.current = nextSig;
      const persistableEntries = nextEntries.filter((e) => !isRowEmpty(e));
      const updated: Note = {
        ...current,
        title: resolvedTitle,
        entries: persistableEntries,
        plainText: entriesToPlainText(persistableEntries),
      };
      await onSaveNote(updated, {
        edited: logEdited,
        touchUpdatedAt: true,
      });
    },
    [onSaveNote, t.untitledNote]
  );

  const flushPendingSave = React.useCallback(() => {
    if (saveTimeoutRef.current) {
      window.clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
      void persistNoteIfChanged(titleRef.current, entriesRef.current, true);
    }
  }, [persistNoteIfChanged]);

  React.useEffect(() => {
    window.addEventListener("beforeunload", flushPendingSave);
    return () => {
      window.removeEventListener("beforeunload", flushPendingSave);
      flushPendingSave();
    };
  }, [flushPendingSave]);

  const scheduleSave = React.useCallback(
    (nextTitle: string, nextEntries: StructuredNoteEntry[]) => {
      if (saveTimeoutRef.current) window.clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = window.setTimeout(() => {
        saveTimeoutRef.current = null;
        void persistNoteIfChanged(nextTitle, nextEntries, true);
      }, 350);
    },
    [persistNoteIfChanged]
  );

  const focusCell = React.useCallback((rowId: string, field: VisibleFieldKey) => {
    window.requestAnimationFrame(() => {
      const el = cellRefs.current[`${rowId}:${field}`];
      if (el) {
        el.focus();
        el.scrollIntoView({ block: "nearest" });
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    });
  }, []);

  const focusLabelBox = React.useCallback((rowId: string) => {
    setActiveLabelRowId(rowId);
    window.requestAnimationFrame(() => {
      const btn = labelBtnRefs.current[rowId];
      if (btn) {
        btn.focus();
        btn.scrollIntoView({ block: "nearest" });
      }
    });
  }, []);

  const updateEntries = React.useCallback(
    (nextRaw: StructuredNoteEntry[], immediateSave = false) => {
      const next = ensureTrailingEmptyRow(nextRaw);
      setEntries(next);
      if (immediateSave) {
        void persistNoteIfChanged(titleRef.current, next, true);
      } else {
        scheduleSave(titleRef.current, next);
      }
    },
    [persistNoteIfChanged, scheduleSave]
  );

  const handleSetRowLabel = React.useCallback(
    (rowId: string, label: NoteEntryLabel, advanceToNextRow: boolean) => {
      const currentEntries = entriesRef.current;
      const idx = currentEntries.findIndex((r) => r.id === rowId);
      if (idx === -1) return;

      const updatedRaw = currentEntries.map((r) =>
        r.id === rowId ? { ...r, label } : r
      );
      const next = ensureTrailingEmptyRow(updatedRaw);
      let targetRowId: string | null = null;

      if (advanceToNextRow) {
        if (idx + 1 < next.length) {
          targetRowId = next[idx + 1].id;
        }
      }

      setActiveLabelRowId(null);
      setEntries(next);
      void persistNoteIfChanged(titleRef.current, next, true);

      if (targetRowId) {
        if (labelFilter !== "all" && labelFilter !== 0 && idx + 1 >= currentEntries.length) {
          setLabelFilter("all");
        }
        focusCell(targetRowId, "term");
      }
    },
    [labelFilter, persistNoteIfChanged, focusCell]
  );

  // Keyboard listener while a row's Label box is focused/glowing
  React.useEffect(() => {
    if (!activeLabelRowId || detailRowId || createModalOpen || deleteConfirmRowId) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const row = entriesRef.current.find((r) => r.id === activeLabelRowId);
      if (!row) return;

      const digit = getDigitFromKeyEvent(e);
      if (digit === 0 || digit === 1 || digit === 2 || digit === 3) {
        e.preventDefault();
        e.stopPropagation();
        handleSetRowLabel(row.id, digit, true);
        return;
      }

      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        handleSetRowLabel(row.id, 0, true);
        return;
      }

      if (e.key === "Tab" && e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        setActiveLabelRowId(null);
        focusCell(row.id, "phonetic");
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setActiveLabelRowId(null);
        focusCell(row.id, "phonetic");
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [activeLabelRowId, detailRowId, createModalOpen, deleteConfirmRowId, handleSetRowLabel, focusCell]);

  const handleFieldChange = (
    rowId: string,
    field: "term" | "meaning" | "phonetic" | "example",
    value: string
  ) => {
    const next = entries.map((row) =>
      row.id === rowId ? { ...row, [field]: value } : row
    );
    updateEntries(next, false);
  };

  const handleDeleteRow = (rowId: string) => {
    const remaining = entries.filter((r) => r.id !== rowId);
    if (activeLabelRowId === rowId) setActiveLabelRowId(null);
    if (detailRowId === rowId) setDetailRowId(null);
    updateEntries(remaining, true);
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    row: StructuredNoteEntry,
    rowIndexInVisible: number,
    visibleList: StructuredNoteEntry[],
    field: VisibleFieldKey
  ) => {
    const fieldIdx = VISIBLE_FIELDS.indexOf(field);

    if (e.key === "Tab") {
      e.preventDefault();
      if (e.shiftKey) {
        if (fieldIdx > 0) {
          focusCell(row.id, VISIBLE_FIELDS[fieldIdx - 1]);
        } else if (rowIndexInVisible > 0) {
          focusLabelBox(visibleList[rowIndexInVisible - 1].id);
        }
        return;
      }

      if (fieldIdx < VISIBLE_FIELDS.length - 1) {
        focusCell(row.id, VISIBLE_FIELDS[fieldIdx + 1]);
      } else {
        focusLabelBox(row.id);
      }
      return;
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isRowEmpty(row)) {
        if (rowIndexInVisible + 1 < visibleList.length) {
          focusCell(visibleList[rowIndexInVisible + 1].id, "term");
        }
        return;
      }
      focusLabelBox(row.id);
    }
  };

  const handleCycleLabelClick = (row: StructuredNoteEntry) => {
    const cycleOrder: NoteEntryLabel[] = [0, 1, 2, 3];
    const currentIdx = cycleOrder.indexOf(row.label);
    const nextLabel = cycleOrder[(currentIdx + 1) % cycleOrder.length];
    const next = entries.map((r) => (r.id === row.id ? { ...r, label: nextLabel } : r));
    updateEntries(next, true);
    setActiveLabelRowId(row.id);
  };

  // Drag-and-drop reorder handler for Notes list
  const handleNotePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    noteId: string,
    index: number
  ) => {
    if (e.button !== 0 || noteListQuery.trim().length > 0) return;
    if ((e.target as HTMLElement).closest("button")) return;

    noteDragStartYRef.current = e.clientY;
    noteDragActiveRef.current = false;

    const handleMove = (moveEvt: PointerEvent) => {
      const dy = Math.abs(moveEvt.clientY - noteDragStartYRef.current);
      if (!noteDragActiveRef.current && dy > 5) {
        noteDragActiveRef.current = true;
        suppressNoteClickRef.current = true;
        setDraggingNoteId(noteId);
        setOverNoteIndex(index);
      }
      if (!noteDragActiveRef.current) return;

      const list = notesRef.current;
      let targetIdx = list.length - 1;
      for (let i = 0; i < list.length; i++) {
        const el = noteItemRefs.current[list[i].id];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (moveEvt.clientY < rect.top + rect.height / 2) {
          targetIdx = i;
          break;
        }
      }
      setOverNoteIndex(targetIdx);
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);

      if (noteDragActiveRef.current) {
        const list = notesRef.current;
        const fromIdx = list.findIndex((n) => n.id === noteId);
        const toIdx = overNoteIndexRef.current;
        if (fromIdx !== -1 && toIdx !== null && fromIdx !== toIdx) {
          const nextIds = list.map((n) => n.id);
          const [moved] = nextIds.splice(fromIdx, 1);
          nextIds.splice(toIdx, 0, moved);
          onReorderNotes(nextIds);
        }
        window.setTimeout(() => {
          suppressNoteClickRef.current = false;
        }, 60);
      }

      noteDragActiveRef.current = false;
      setDraggingNoteId(null);
      setOverNoteIndex(null);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  const openCreateNoteModal = () => {
    setNewNoteTitle("");
    setCreateModalOpen(true);
  };

  const handleConfirmCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTitle = newNoteTitle.trim();
    if (!cleanedTitle) return;
    setCreatingNote(true);
    try {
      flushPendingSave();
      const now = nowIso();
      const newNote: Note = {
        id: generateId(),
        subjectId: subject.id,
        title: cleanedTitle,
        contentHtml: "",
        plainText: "",
        entries: [],
        status: "draft",
        tags: [],
        clozeCount: 0,
        recallStats: { attempts: 0, lastScore: 0, lastPracticedAt: null },
        createdAt: now,
        updatedAt: now,
        completedAt: null,
      };
      await onSaveNote(newNote, { edited: true, touchUpdatedAt: false });
      onSelectNote(newNote.id);
      setCreateModalOpen(false);
      setNewNoteTitle("");
    } finally {
      setCreatingNote(false);
    }
  };

  const handleDeleteNoteFromList = async (note: Note) => {
    const ok = window.confirm(t.deleteNoteConfirm(note.title, subject.name));
    if (!ok) return;
    const next = subject.notes.find((n) => n.id !== note.id) ?? null;
    await onDeleteNote(subject.id, note.id);
    if (activeNote?.id === note.id) {
      onSelectNote(next?.id ?? null);
    }
  };

  const filteredNotesList = React.useMemo(() => {
    if (!noteListQuery.trim()) return subject.notes;
    const q = noteListQuery.toLowerCase();
    return subject.notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.plainText.toLowerCase().includes(q)
    );
  }, [subject.notes, noteListQuery]);

  const counts = React.useMemo(() => {
    let c0 = 0;
    let c1 = 0;
    let c2 = 0;
    let c3 = 0;
    for (const row of entries) {
      if (isRowEmpty(row)) continue;
      if (row.label === 0) c0++;
      else if (row.label === 1) c1++;
      else if (row.label === 2) c2++;
      else c3++;
    }
    return { total: c0 + c1 + c2 + c3, 0: c0, 1: c1, 2: c2, 3: c3 };
  }, [entries]);

  const visibleEntries = React.useMemo(() => {
    return entries.filter((row) => {
      if (labelFilter !== "all") {
        if (isRowEmpty(row)) return false;
        if (row.label !== labelFilter) return false;
      }
      if (!entrySearch.trim()) return true;
      if (isRowEmpty(row)) return false;
      const q = entrySearch.toLowerCase();
      return (
        row.term.toLowerCase().includes(q) ||
        row.meaning.toLowerCase().includes(q) ||
        row.phonetic.toLowerCase().includes(q) ||
        row.example.toLowerCase().includes(q)
      );
    });
  }, [entries, labelFilter, entrySearch]);

  const detailRow = React.useMemo(
    () => (detailRowId ? entries.find((r) => r.id === detailRowId) ?? null : null),
    [detailRowId, entries]
  );

  const deleteConfirmRow = React.useMemo(
    () =>
      deleteConfirmRowId
        ? entries.find((r) => r.id === deleteConfirmRowId) ?? null
        : null,
    [deleteConfirmRowId, entries]
  );

  return (
    <div className="flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden bg-background">
      {/* Main Horizontal Split: Collapsible Notes List + Structured Table */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Collapsible Left Notes List Pane */}
        {notesPanelOpen && (
          <div className="w-64 shrink-0 border-r border-border bg-card/60 flex flex-col min-h-0 select-none">
            <div className="p-3 border-b border-border space-y-2.5">
              <div className="flex items-center justify-between gap-1.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground truncate">
                  {t.notesHeader(subject.notes.length)}
                </h2>
                <div className="flex items-center gap-1 shrink-0">
                  <Button size="xs" onClick={openCreateNoteModal}>
                    <FilePlus2 className="h-3.5 w-3.5" />
                    {t.newNoteBtn}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground"
                    onClick={() => setNotesPanelOpen(false)}
                    title={t.collapseNotes}
                  >
                    <PanelLeftClose className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={noteListQuery}
                  onChange={(e) => setNoteListQuery(e.target.value)}
                  placeholder={t.searchNotesPlaceholder}
                  className="h-8 pl-8 text-xs"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto stable-scroll p-2 space-y-1">
              {filteredNotesList.length === 0 ? (
                <div className="px-3 py-8 text-center">
                  <FileText className="mx-auto h-7 w-7 text-muted-foreground/40" />
                  <p className="mt-2 text-xs text-muted-foreground">
                    {t.noNotesInSubject(subject.name)}
                  </p>
                </div>
              ) : (
                filteredNotesList.map((note, idx) => {
                  const selected = activeNote?.id === note.id;
                  const nonEmptyCount = (note.entries ?? []).filter(
                    (r) => !isRowEmpty(r)
                  ).length;
                  const isDragging = draggingNoteId === note.id;
                  const isDropTarget =
                    draggingNoteId !== null &&
                    overNoteIndex === idx &&
                    draggingNoteId !== note.id;

                  return (
                    <div
                      key={note.id}
                      ref={(el) => {
                        noteItemRefs.current[note.id] = el;
                      }}
                      onPointerDown={(e) => handleNotePointerDown(e, note.id, idx)}
                      onClick={() => {
                        if (suppressNoteClickRef.current) return;
                        flushPendingSave();
                        onSelectNote(note.id);
                      }}
                      className={cn(
                        "group w-full text-left rounded-lg border p-2.5 transition-all cursor-grab active:cursor-grabbing",
                        selected
                          ? "border-primary/40 bg-accent text-accent-foreground shadow-xs"
                          : "border-transparent hover:bg-secondary/60",
                        isDragging && "opacity-55 scale-[0.98] ring-2 ring-primary/50",
                        isDropTarget && "border-t-2 border-t-primary bg-primary/8"
                      )}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {!noteListQuery.trim() && (
                            <GripVertical className="h-3.5 w-3.5 shrink-0 text-muted-foreground/35 group-hover:text-muted-foreground transition-colors" />
                          )}
                          <span className="line-clamp-1 text-sm font-medium text-foreground">
                            {note.title}
                          </span>
                        </div>
                        <button
                          type="button"
                          title={t.deleteNoteTooltip}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteNoteFromList(note);
                          }}
                          className="opacity-0 group-hover:opacity-100 rounded p-0.5 text-muted-foreground hover:bg-destructive/15 hover:text-destructive transition-opacity shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span>{t.itemsCount(nonEmptyCount)}</span>
                        <span className="font-mono text-[10px]">
                          {formatDateTime(note.updatedAt)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Right Structured Note Canvas */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-background">
          {!activeNote ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              {!notesPanelOpen && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mb-5"
                  onClick={() => setNotesPanelOpen(true)}
                >
                  <PanelLeftOpen className="h-4 w-4" />
                  {t.expandNotes}
                </Button>
              )}
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                <BookOpen className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{t.emptyNotesHeading}</h3>
              <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                {t.emptyNotesDesc}
              </p>
              <Button className="mt-5" onClick={openCreateNoteModal}>
                <FilePlus2 className="h-4 w-4" />
                {t.createFirstNote}
              </Button>
            </div>
          ) : (
            <>
              {/* Clean Note Title Header with Expand-Notes button (when collapsed) & Exact Updated Timestamp */}
              <div className="border-b border-border px-6 py-3 bg-card/40 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  {!notesPanelOpen && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 text-muted-foreground hover:text-primary"
                      onClick={() => setNotesPanelOpen(true)}
                      title={t.expandNotes}
                    >
                      <PanelLeftOpen className="h-4 w-4" />
                    </Button>
                  )}
                  <input
                    value={title}
                    spellCheck={false}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      scheduleSave(e.target.value, entries);
                    }}
                    onBlur={() => void persistNoteIfChanged(title, entries, false)}
                    placeholder={t.noteTitlePlaceholder}
                    className="w-full bg-transparent text-lg font-bold tracking-tight text-foreground focus:outline-none truncate"
                  />
                </div>

                <div className="hidden sm:inline-flex items-center gap-1.5 shrink-0 text-xs text-muted-foreground font-mono">
                  <Clock className="h-3.5 w-3.5 text-primary/80" />
                  <span className="font-sans">{t.updatedLabel}:</span>
                  <span>{formatDateTime(activeNote.updatedAt)}</span>
                </div>
              </div>

              {/* Search on LEFT, Label Filter Pills on RIGHT */}
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-2.5 bg-card/20">
                <div className="relative w-72 max-w-full">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    value={entrySearch}
                    onChange={(e) => setEntrySearch(e.target.value)}
                    placeholder={t.searchEntriesPlaceholder}
                    className="h-8 pl-8 text-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <FilterPill
                    active={labelFilter === "all"}
                    onClick={() => setLabelFilter("all")}
                    label={t.filterAll}
                    count={counts.total}
                  />
                  <FilterPill
                    active={labelFilter === 1}
                    onClick={() => setLabelFilter(1)}
                    label={`1 · ${t.labelWord}`}
                    count={counts[1]}
                    tone="primary"
                  />
                  <FilterPill
                    active={labelFilter === 2}
                    onClick={() => setLabelFilter(2)}
                    label={`2 · ${t.labelConcept}`}
                    count={counts[2]}
                    tone="sky"
                  />
                  <FilterPill
                    active={labelFilter === 3}
                    onClick={() => setLabelFilter(3)}
                    label={`3 · ${t.labelFormula}`}
                    count={counts[3]}
                    tone="emerald"
                  />
                  <FilterPill
                    active={labelFilter === 0}
                    onClick={() => setLabelFilter(0)}
                    label={`0 · ${t.labelNone}`}
                    count={counts[0]}
                    tone="slate"
                  />
                </div>
              </div>

              {/* Unified Table (Fixed Header, Scrollable Rows, No Add-Row Footer; Empty Row Concept Cell Has Border + "Add note...") */}
              <div className="flex-1 min-h-0 flex flex-col overflow-x-auto px-6 py-4">
                <div className="flex-1 min-h-0 w-full min-w-[780px] rounded-xl border border-border bg-card overflow-hidden shadow-xs flex flex-col">
                  {/* Fixed Table Header */}
                  <div className="shrink-0 grid grid-cols-[44px_minmax(160px,1.1fr)_minmax(200px,1.7fr)_minmax(140px,1fr)_116px_84px] items-center gap-2 border-b border-border bg-secondary/50 pl-3 pr-[19px] py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <div className="text-center">#</div>
                    <div>{t.colConcept}</div>
                    <div>{t.colMeaning}</div>
                    <div>{t.colPhonetic}</div>
                    <div className="text-center">{t.colLabel}</div>
                    <div className="text-center">{t.colDetail}</div>
                  </div>

                  {/* Scrollable Table Body */}
                  <div className="flex-1 min-h-0 overflow-y-auto stable-scroll divide-y divide-border/70">
                    {visibleEntries.length === 0 ? (
                      <div className="flex h-full min-h-[200px] flex-col items-center justify-center text-center text-xs text-muted-foreground gap-2">
                        <span>{t.noMatchingRows}</span>
                        {labelFilter !== "all" && (
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => setLabelFilter("all")}
                          >
                            {t.showAllRows}
                          </Button>
                        )}
                      </div>
                    ) : (
                      visibleEntries.map((row, idx) => {
                        const meta = NOTE_LABEL_META[row.label];
                        const isLabelFocused = activeLabelRowId === row.id;
                        const rowIsEmpty = isRowEmpty(row);
                        const hasExtraDetails = Boolean(
                          row.phonetic.trim() || row.example.trim()
                        );

                        return (
                          <div
                            key={row.id}
                            className={cn(
                              "border-l-[3px] transition-colors hover:bg-secondary/20",
                              rowIsEmpty ? "border-l-transparent" : meta.rowAccent
                            )}
                          >
                            <div className="grid grid-cols-[44px_minmax(160px,1.1fr)_minmax(200px,1.7fr)_minmax(140px,1fr)_116px_84px] items-start gap-2 px-3 py-2">
                              {/* Row Index */}
                              <div className="pt-2 text-center font-mono text-xs text-muted-foreground tabular-nums">
                                {idx + 1}
                              </div>

                              {/* Col 1: Concept — bordered with "Add note..." ONLY when row is empty */}
                              <AutoGrowCell
                                value={row.term}
                                placeholder={rowIsEmpty ? t.addNoteCellPlaceholder : undefined}
                                showIdleBorder={rowIsEmpty}
                                bold={!rowIsEmpty}
                                inputRef={(el) => {
                                  cellRefs.current[`${row.id}:term`] = el;
                                }}
                                onChange={(v) => handleFieldChange(row.id, "term", v)}
                                onKeyDown={(e) =>
                                  handleCellKeyDown(e, row, idx, visibleEntries, "term")
                                }
                                onBlur={flushPendingSave}
                              />

                              {/* Col 2: Meaning — borderless idle state */}
                              <AutoGrowCell
                                value={row.meaning}
                                showIdleBorder={false}
                                inputRef={(el) => {
                                  cellRefs.current[`${row.id}:meaning`] = el;
                                }}
                                onChange={(v) => handleFieldChange(row.id, "meaning", v)}
                                onKeyDown={(e) =>
                                  handleCellKeyDown(e, row, idx, visibleEntries, "meaning")
                                }
                                onBlur={flushPendingSave}
                              />

                              {/* Col 3: Phonetic — borderless idle state */}
                              <AutoGrowCell
                                value={row.phonetic}
                                showIdleBorder={false}
                                inputRef={(el) => {
                                  cellRefs.current[`${row.id}:phonetic`] = el;
                                }}
                                onChange={(v) => handleFieldChange(row.id, "phonetic", v)}
                                onKeyDown={(e) =>
                                  handleCellKeyDown(e, row, idx, visibleEntries, "phonetic")
                                }
                                onBlur={flushPendingSave}
                              />

                              {/* Col 4: Label (centered, fits text width) */}
                              <div className="pt-1 flex items-center justify-center">
                                {!rowIsEmpty && (
                                  <button
                                    ref={(el) => {
                                      labelBtnRefs.current[row.id] = el;
                                    }}
                                    type="button"
                                    onFocus={() => setActiveLabelRowId(row.id)}
                                    onBlur={() =>
                                      setActiveLabelRowId((prev) =>
                                        prev === row.id ? null : prev
                                      )
                                    }
                                    onClick={() => handleCycleLabelClick(row)}
                                    title={t.labelBtnTooltip}
                                    className={cn(
                                      "inline-flex w-fit items-center justify-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-all focus:outline-none",
                                      meta.badgeClass,
                                      isLabelFocused &&
                                        "ring-2 ring-ring border-primary shadow-sm"
                                    )}
                                  >
                                    <span>{meta.name}</span>
                                    <span className="font-mono text-[10px] opacity-80">
                                      {meta.code}
                                    </span>
                                  </button>
                                )}
                              </div>

                              {/* Col 5: Icon-only Detail Button + Delete (centered) */}
                              <div className="pt-1 flex items-center justify-center gap-1">
                                {!rowIsEmpty && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => setDetailRowId(row.id)}
                                      title={t.detailTooltip}
                                      aria-label={t.colDetail}
                                      className={cn(
                                        "inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors",
                                        hasExtraDetails
                                          ? "border-primary/40 bg-primary/12 text-primary hover:bg-primary/20"
                                          : "border-border bg-background text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-accent/50"
                                      )}
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteConfirmRowId(row.id)}
                                      title={t.deleteRowTooltip}
                                      aria-label={t.deleteRowTooltip}
                                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground/60 hover:bg-destructive/15 hover:text-destructive transition-colors"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Full-Width Unified Footer (h-12 aligned edge-to-edge with Sidebar footer) */}
      <div className="h-12 shrink-0 border-t border-border bg-muted/40 px-5 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-3 overflow-x-auto whitespace-nowrap">
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
            <Keyboard className="h-3.5 w-3.5 text-primary" />
            {t.shortcutsLabel}
          </span>
          <span>
            <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[11px]">
              Tab
            </kbd>{" "}
            {t.shortcutNextCell}
          </span>
          <span>
            <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[11px]">
              Enter
            </kbd>{" "}
            {t.shortcutEndRowPrefix}{" "}
            <kbd className="rounded border border-border bg-background px-1 font-mono text-[11px]">
              0/Enter
            </kbd>{" "}
            <kbd className="rounded border border-border bg-background px-1 font-mono text-[11px]">
              1/ă
            </kbd>{" "}
            <kbd className="rounded border border-border bg-background px-1 font-mono text-[11px]">
              2/â
            </kbd>{" "}
            <kbd className="rounded border border-border bg-background px-1 font-mono text-[11px]">
              3/ê
            </kbd>{" "}
            {t.shortcutEndRowSuffix}
          </span>
          <span>
            <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[11px]">
              Shift+Enter
            </kbd>{" "}
            {t.shortcutNewLine}
          </span>
        </div>
        <div className="hidden xl:inline-flex items-center gap-1.5 shrink-0">
          <HelpCircle className="h-3.5 w-3.5 text-primary" />
          <span>{t.shortcutLegend}</span>
        </div>
      </div>

      {/* Create Note Modal — Asks user for the Note Name first */}
      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title={t.createNoteTitle}
        description={t.createNoteDesc}
      >
        <form onSubmit={handleConfirmCreateNote} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              {t.noteTitleLabel}
            </label>
            <Input
              autoFocus
              value={newNoteTitle}
              onChange={(e) => setNewNoteTitle(e.target.value)}
              placeholder={t.noteTitlePlaceholder}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCreateModalOpen(false)}
            >
              {t.cancel}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={creatingNote || !newNoteTitle.trim()}
            >
              {creatingNote ? t.creating : t.createNoteSubmit}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Entry Full Detail Modal */}
      <Modal
        open={Boolean(detailRow)}
        onClose={() => {
          setDetailRowId(null);
          void persistNoteIfChanged(titleRef.current, entriesRef.current, true);
        }}
        title={detailRow?.term.trim() || t.detailModalTitleFallback}
        maxWidthClass="max-w-2xl"
      >
        {detailRow && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                {t.detailLabelHeading}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {([0, 1, 2, 3] as const).map((code) => {
                  const m = NOTE_LABEL_META[code];
                  const active = detailRow.label === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleSetRowLabel(detailRow.id, code, false)}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-xs font-semibold transition-all flex items-center justify-between",
                        active
                          ? cn(m.badgeClass, "ring-2 ring-ring")
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span>{m.name}</span>
                      <span className="font-mono text-[11px] opacity-75">{m.viKey}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.detailConceptLabel}
                </label>
                <Input
                  value={detailRow.term}
                  onChange={(e) =>
                    handleFieldChange(detailRow.id, "term", e.target.value)
                  }
                  placeholder={t.detailConceptPlaceholder}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.detailPhoneticLabel}
                </label>
                <Input
                  value={detailRow.phonetic}
                  onChange={(e) =>
                    handleFieldChange(detailRow.id, "phonetic", e.target.value)
                  }
                  placeholder={t.detailPhoneticPlaceholder}
                  className="font-mono text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.detailMeaningLabel}
              </label>
              <Textarea
                value={detailRow.meaning}
                onChange={(e) =>
                  handleFieldChange(detailRow.id, "meaning", e.target.value)
                }
                placeholder={t.detailMeaningPlaceholder}
                className="min-h-[110px]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.detailExampleLabel}
              </label>
              <Textarea
                value={detailRow.example}
                onChange={(e) =>
                  handleFieldChange(detailRow.id, "example", e.target.value)
                }
                placeholder={t.detailExamplePlaceholder}
                className="min-h-[90px]"
              />
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-border">
              <Button
                size="sm"
                onClick={() => {
                  setDetailRowId(null);
                  void persistNoteIfChanged(titleRef.current, entriesRef.current, true);
                }}
              >
                {t.closeAndSave}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Row Confirmation Modal */}
      <Modal
        open={Boolean(deleteConfirmRow)}
        onClose={() => setDeleteConfirmRowId(null)}
        title={t.deleteRowConfirmTitle}
        maxWidthClass="max-w-md"
      >
        {deleteConfirmRow && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {t.deleteRowConfirmMessage(
                deleteConfirmRow.term.trim() ||
                  deleteConfirmRow.meaning.trim() ||
                  deleteConfirmRow.phonetic.trim()
              )}
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDeleteConfirmRowId(null)}
              >
                {t.cancel}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  const id = deleteConfirmRow.id;
                  setDeleteConfirmRowId(null);
                  handleDeleteRow(id);
                }}
              >
                {t.deleteConfirmBtn}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

const FilterPill: React.FC<{
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
  tone?: "default" | "primary" | "sky" | "emerald" | "slate";
}> = ({ active, onClick, label, count, tone = "default" }) => {
  const activeStyle = {
    default: "bg-primary text-primary-foreground border-primary",
    primary: "bg-primary text-primary-foreground border-primary",
    sky: "bg-sky-600 text-white border-sky-600",
    emerald: "bg-emerald-600 text-white border-emerald-600",
    slate: "bg-slate-600 text-white border-slate-600",
  }[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors tabular-nums",
        active
          ? activeStyle
          : "border-border bg-background text-muted-foreground hover:text-foreground hover:bg-secondary/60"
      )}
    >
      <span>{label}</span>
      <Badge
        variant="secondary"
        className={cn(
          "px-1.5 py-0 text-[10px] tabular-nums",
          active && "bg-white/20 text-current"
        )}
      >
        {count}
      </Badge>
    </button>
  );
};
