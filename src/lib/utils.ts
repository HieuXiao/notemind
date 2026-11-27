import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function sanitizeFolderName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "")
    .replace(/\s+/g, "_")
    .replace(/^\.+/, "")
    .slice(0, 64);
  return cleaned || "Untitled_Subject";
}

export function formatDisplayName(folderName: string): string {
  return folderName.replace(/_/g, " ").trim();
}

export function formatRelativeDate(iso: string | null | undefined): string {
  if (!iso) return "Never";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown";
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === -1) return "Yesterday";
  if (diffDays > 1 && diffDays < 30) return `In ${diffDays}d`;
  if (diffDays < -1 && diffDays > -30) return `${Math.abs(diffDays)}d ago`;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${hh}:${mm} ${dd}/${mo}/${yyyy}`;
}

export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:'"()]/g, "")
    .replace(/\s+/g, " ");
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Resolves a numeric digit 0-4 from a KeyboardEvent, supporting:
 * - Standard US QWERTY digits ("0"-"4") & Numpad
 * - Windows Vietnamese QWERTY layout (1->ă, 2->â, 3->ê, 4->ô, 0->đ)
 * - Physical key codes ("Digit0"-"Digit4", "Numpad0"-"Numpad4") even under IMEs
 */
export function getDigitFromKeyEvent(
  e: Pick<KeyboardEvent, "key" | "code">
): number | null {
  switch (e.code) {
    case "Digit0":
    case "Numpad0":
      return 0;
    case "Digit1":
    case "Numpad1":
      return 1;
    case "Digit2":
    case "Numpad2":
      return 2;
    case "Digit3":
    case "Numpad3":
      return 3;
    case "Digit4":
    case "Numpad4":
      return 4;
  }

  const k = e.key.toLowerCase();
  if (k === "0" || k === "đ") return 0;
  if (k === "1" || k === "ă") return 1;
  if (k === "2" || k === "â") return 2;
  if (k === "3" || k === "ê") return 3;
  if (k === "4" || k === "ô") return 4;
  return null;
}
