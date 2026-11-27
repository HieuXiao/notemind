import type { NoteEntryLabel } from "@/types/schema";

export const NOTE_LABEL_META: Record<
  NoteEntryLabel,
  {
    code: string;
    viKey: string;
    name: string;
    badgeClass: string;
    rowAccent: string;
  }
> = {
  0: {
    code: "0",
    viKey: "0 / 2×Enter",
    name: "None",
    badgeClass:
      "bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/30",
    rowAccent: "border-l-slate-400/50",
  },
  1: {
    code: "1",
    viKey: "1/ă",
    name: "Word",
    badgeClass: "bg-primary/15 text-primary border-primary/35",
    rowAccent: "border-l-primary",
  },
  2: {
    code: "2",
    viKey: "2/â",
    name: "Concept",
    badgeClass:
      "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35",
    rowAccent: "border-l-sky-500",
  },
  3: {
    code: "3",
    viKey: "3/ê",
    name: "Formula",
    badgeClass:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35",
    rowAccent: "border-l-emerald-500",
  },
};
