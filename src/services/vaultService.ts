import { convertFileSrc } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import {
  exists,
  mkdir,
  readDir,
  readFile,
  readTextFile,
  remove,
  writeFile,
  writeTextFile,
} from "@tauri-apps/plugin-fs";
import {
  ActivityDay,
  ActivityLog,
  ActivityLogSchema,
  AppConfig,
  AppConfigSchema,
  ExamTest,
  ExamTestSchema,
  FlashcardDeck,
  FlashcardDeckSchema,
  Note,
  NoteSchema,
  SubjectNotebook,
  generateId,
  nowIso,
  todayKey,
} from "@/types/schema";
import { formatDisplayName, sanitizeFolderName } from "@/lib/utils";

const LAST_VAULT_STORAGE_KEY = "notemind_vault_root_v1";
const BROWSER_MOCK_STORAGE_KEY = "notemind_browser_vault_v1";

// ============================================================================
// Runtime & Path Utilities
// ============================================================================

export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
  );
}

export function joinPath(...segments: string[]): string {
  const cleaned = segments
    .filter((s) => s !== undefined && s !== null && s !== "")
    .map((s, idx) => {
      const normalized = s.replace(/\\/g, "/");
      if (idx === 0) return normalized.replace(/\/+$/, "");
      return normalized.replace(/^\/+|\/+$/g, "");
    });
  return cleaned.join("/");
}

function getFileExtension(file: File | Blob, fallbackName?: string): string {
  if (fallbackName && fallbackName.includes(".")) {
    const ext = fallbackName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (ext && ext.length <= 5) return ext;
  }
  const mime = file.type.toLowerCase();
  if (mime.includes("png")) return "png";
  if (mime.includes("jpeg") || mime.includes("jpg")) return "jpg";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("gif")) return "gif";
  if (mime.includes("svg")) return "svg";
  return "png";
}

function buildAssetFilename(ext: string): string {
  const d = new Date();
  const stamp = [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
    "_",
    String(d.getHours()).padStart(2, "0"),
    String(d.getMinutes()).padStart(2, "0"),
    String(d.getSeconds()).padStart(2, "0"),
  ].join("");
  const rand = Math.random().toString(36).slice(2, 6);
  return `img_${stamp}_${rand}.${ext}`;
}

// ============================================================================
// Browser Preview Fallback Store (only used when running outside Tauri)
// ============================================================================

interface BrowserVaultStore {
  config: AppConfig;
  activity: ActivityLog;
  subjects: Record<
    string,
    {
      notes: Record<string, Note>;
      decks: Record<string, FlashcardDeck>;
      tests?: Record<string, ExamTest>;
      assets: Record<string, string>; // relativePath -> dataUrl
    }
  >;
}

function readBrowserStore(rootPath: string): BrowserVaultStore {
  try {
    const raw = localStorage.getItem(BROWSER_MOCK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BrowserVaultStore;
      if (parsed && parsed.config && parsed.subjects) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted local preview store
  }
  const now = nowIso();
  const fresh: BrowserVaultStore = {
    config: {
      version: "1.0.0",
      vaultRoot: rootPath,
      theme: "dark",
      language: "en",
      lastOpenedSubjectId: null,
      subjectOrder: [],
      noteOrder: {},
      dailyGoalCards: 20,
      createdAt: now,
      updatedAt: now,
    },
    activity: { version: "1.0.0", days: {} },
    subjects: {},
  };
  writeBrowserStore(fresh);
  return fresh;
}

function writeBrowserStore(store: BrowserVaultStore): void {
  localStorage.setItem(BROWSER_MOCK_STORAGE_KEY, JSON.stringify(store));
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

// ============================================================================
// Vault Persistence Helpers
// ============================================================================

export function getSavedVaultRoot(): string | null {
  try {
    return localStorage.getItem(LAST_VAULT_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setSavedVaultRoot(rootPath: string | null): void {
  try {
    if (rootPath) {
      localStorage.setItem(LAST_VAULT_STORAGE_KEY, rootPath);
    } else {
      localStorage.removeItem(LAST_VAULT_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

// ============================================================================
// Vault Service API
// ============================================================================

export const vaultService = {
  async pickVaultDirectory(): Promise<string | null> {
    if (!isTauriRuntime()) {
      return "StudyVault_Root";
    }
    const selected = await open({
      directory: true,
      multiple: false,
      title: "Select or Create NoteMind Vault Root Folder (StudyVault_Root)",
    });
    if (!selected || Array.isArray(selected)) {
      return null;
    }
    return selected;
  },

  async initializeVault(
    rootPath: string
  ): Promise<{ config: AppConfig; activity: ActivityLog }> {
    setSavedVaultRoot(rootPath);

    if (!isTauriRuntime()) {
      const store = readBrowserStore(rootPath);
      store.config.vaultRoot = rootPath;
      writeBrowserStore(store);
      return { config: store.config, activity: store.activity };
    }

    const systemDir = joinPath(rootPath, ".system");
    if (!(await exists(rootPath))) {
      await mkdir(rootPath, { recursive: true });
    }
    if (!(await exists(systemDir))) {
      await mkdir(systemDir, { recursive: true });
    }

    const configPath = joinPath(systemDir, "config.json");
    let config: AppConfig;
    if (await exists(configPath)) {
      try {
        const raw = await readTextFile(configPath);
        const parsed = AppConfigSchema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          config = { ...parsed.data, vaultRoot: rootPath };
        } else {
          config = createDefaultConfig(rootPath);
          await writeTextFile(configPath, JSON.stringify(config, null, 2));
        }
      } catch {
        config = createDefaultConfig(rootPath);
        await writeTextFile(configPath, JSON.stringify(config, null, 2));
      }
    } else {
      config = createDefaultConfig(rootPath);
      await writeTextFile(configPath, JSON.stringify(config, null, 2));
    }

    const activityPath = joinPath(systemDir, "activity.json");
    let activity: ActivityLog;
    if (await exists(activityPath)) {
      try {
        const raw = await readTextFile(activityPath);
        const parsed = ActivityLogSchema.safeParse(JSON.parse(raw));
        activity = parsed.success ? parsed.data : { version: "1.0.0", days: {} };
      } catch {
        activity = { version: "1.0.0", days: {} };
      }
    } else {
      activity = { version: "1.0.0", days: {} };
      await writeTextFile(activityPath, JSON.stringify(activity, null, 2));
    }

    return { config, activity };
  },

  async saveConfig(rootPath: string, config: AppConfig): Promise<void> {
    const updated: AppConfig = {
      ...config,
      vaultRoot: rootPath,
      updatedAt: nowIso(),
    };
    if (!isTauriRuntime()) {
      const store = readBrowserStore(rootPath);
      store.config = updated;
      writeBrowserStore(store);
      return;
    }
    const systemDir = joinPath(rootPath, ".system");
    if (!(await exists(systemDir))) {
      await mkdir(systemDir, { recursive: true });
    }
    await writeTextFile(
      joinPath(systemDir, "config.json"),
      JSON.stringify(updated, null, 2)
    );
  },

  async recordActivity(
    rootPath: string,
    currentLog: ActivityLog,
    delta: Partial<Omit<ActivityDay, "date">>
  ): Promise<ActivityLog> {
    const key = todayKey();
    const existing: ActivityDay = currentLog.days[key] ?? {
      date: key,
      notesEdited: 0,
      notesCompleted: 0,
      cardsReviewed: 0,
      quizzesTaken: 0,
    };

    const nextDay: ActivityDay = {
      date: key,
      notesEdited: existing.notesEdited + (delta.notesEdited ?? 0),
      notesCompleted: existing.notesCompleted + (delta.notesCompleted ?? 0),
      cardsReviewed: existing.cardsReviewed + (delta.cardsReviewed ?? 0),
      quizzesTaken: existing.quizzesTaken + (delta.quizzesTaken ?? 0),
    };

    const nextLog: ActivityLog = {
      ...currentLog,
      days: {
        ...currentLog.days,
        [key]: nextDay,
      },
    };

    if (!isTauriRuntime()) {
      const store = readBrowserStore(rootPath);
      store.activity = nextLog;
      writeBrowserStore(store);
      return nextLog;
    }

    const systemDir = joinPath(rootPath, ".system");
    if (!(await exists(systemDir))) {
      await mkdir(systemDir, { recursive: true });
    }
    await writeTextFile(
      joinPath(systemDir, "activity.json"),
      JSON.stringify(nextLog, null, 2)
    );
    return nextLog;
  },

  async ensureSubjectStructure(rootPath: string, folderName: string): Promise<string> {
    const subjectPath = joinPath(rootPath, folderName);
    if (!isTauriRuntime()) {
      const store = readBrowserStore(rootPath);
      if (!store.subjects[folderName]) {
        store.subjects[folderName] = { notes: {}, decks: {}, tests: {}, assets: {} };
        writeBrowserStore(store);
      } else if (!store.subjects[folderName].tests) {
        store.subjects[folderName].tests = {};
        writeBrowserStore(store);
      }
      return subjectPath;
    }

    const subdirs = [
      subjectPath,
      joinPath(subjectPath, "notes"),
      joinPath(subjectPath, "decks"),
      joinPath(subjectPath, "tests"),
      joinPath(subjectPath, "_assets"),
    ];
    for (const dir of subdirs) {
      if (!(await exists(dir))) {
        await mkdir(dir, { recursive: true });
      }
    }
    return subjectPath;
  },

  async createSubject(rootPath: string, displayName: string): Promise<SubjectNotebook> {
    const folderName = sanitizeFolderName(displayName);
    const subjectPath = await this.ensureSubjectStructure(rootPath, folderName);
    return {
      id: folderName,
      folderName,
      name: formatDisplayName(folderName),
      path: subjectPath,
      notes: [],
      decks: [],
      tests: [],
    };
  },

  async deleteSubject(rootPath: string, subjectId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = readBrowserStore(rootPath);
      delete store.subjects[subjectId];
      writeBrowserStore(store);
      return;
    }
    const target = joinPath(rootPath, subjectId);
    if (await exists(target)) {
      await remove(target, { recursive: true });
    }
  },

  async scanVault(rootPath: string): Promise<SubjectNotebook[]> {
    if (!isTauriRuntime()) {
      const store = readBrowserStore(rootPath);
      return Object.entries(store.subjects)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([folderName, data]) => ({
          id: folderName,
          folderName,
          name: formatDisplayName(folderName),
          path: joinPath(rootPath, folderName),
          notes: Object.values(data.notes).sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt)
          ),
          decks: Object.values(data.decks).sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt)
          ),
          tests: Object.values(data.tests ?? {}).sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt)
          ),
        }));
    }

    if (!(await exists(rootPath))) {
      return [];
    }

    const entries = await readDir(rootPath);
    const subjects: SubjectNotebook[] = [];

    for (const entry of entries) {
      if (!entry.isDirectory || !entry.name) continue;
      if (entry.name.startsWith(".")) continue; // skip .system, .git, etc.

      const folderName = entry.name;
      const subjectPath = await this.ensureSubjectStructure(rootPath, folderName);

      // Load Notes
      const notesDir = joinPath(subjectPath, "notes");
      const notes: Note[] = [];
      try {
        const noteEntries = await readDir(notesDir);
        for (const nEntry of noteEntries) {
          if (!nEntry.isFile || !nEntry.name || !nEntry.name.endsWith(".json")) {
            continue;
          }
          try {
            const raw = await readTextFile(joinPath(notesDir, nEntry.name));
            const parsed = NoteSchema.safeParse(JSON.parse(raw));
            if (parsed.success) {
              notes.push({ ...parsed.data, subjectId: folderName });
            }
          } catch {
            // Skip malformed JSON files gracefully
          }
        }
      } catch {
        // notes dir unreadable
      }

      // Load Decks
      const decksDir = joinPath(subjectPath, "decks");
      const decks: FlashcardDeck[] = [];
      try {
        const deckEntries = await readDir(decksDir);
        for (const dEntry of deckEntries) {
          if (!dEntry.isFile || !dEntry.name || !dEntry.name.endsWith(".json")) {
            continue;
          }
          try {
            const raw = await readTextFile(joinPath(decksDir, dEntry.name));
            const parsed = FlashcardDeckSchema.safeParse(JSON.parse(raw));
            if (parsed.success) {
              decks.push({ ...parsed.data, subjectId: folderName });
            }
          } catch {
            // Skip malformed JSON files gracefully
          }
        }
      } catch {
        // decks dir unreadable
      }

      // Load Tests
      const testsDir = joinPath(subjectPath, "tests");
      const tests: ExamTest[] = [];
      try {
        const testEntries = await readDir(testsDir);
        for (const tEntry of testEntries) {
          if (!tEntry.isFile || !tEntry.name || !tEntry.name.endsWith(".json")) {
            continue;
          }
          try {
            const raw = await readTextFile(joinPath(testsDir, tEntry.name));
            const parsed = ExamTestSchema.safeParse(JSON.parse(raw));
            if (parsed.success) {
              tests.push({ ...parsed.data, subjectId: folderName });
            }
          } catch {
            // Skip malformed JSON files gracefully
          }
        }
      } catch {
        // tests dir unreadable
      }

      notes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      decks.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      tests.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

      subjects.push({
        id: folderName,
        folderName,
        name: formatDisplayName(folderName),
        path: subjectPath,
        notes,
        decks,
        tests,
      });
    }

    subjects.sort((a, b) => a.name.localeCompare(b.name));
    return subjects;
  },

  async saveNote(
    rootPath: string,
    note: Note,
    options?: { touchUpdatedAt?: boolean }
  ): Promise<Note> {
    const validated = NoteSchema.parse({
      ...note,
      updatedAt: options?.touchUpdatedAt === false ? note.updatedAt : nowIso(),
    });

    if (!isTauriRuntime()) {
      const store = readBrowserStore(rootPath);
      if (!store.subjects[validated.subjectId]) {
        store.subjects[validated.subjectId] = { notes: {}, decks: {}, assets: {} };
      }
      store.subjects[validated.subjectId].notes[validated.id] = validated;
      writeBrowserStore(store);
      return validated;
    }

    await this.ensureSubjectStructure(rootPath, validated.subjectId);
    const notePath = joinPath(
      rootPath,
      validated.subjectId,
      "notes",
      `${validated.id}.json`
    );
    await writeTextFile(notePath, JSON.stringify(validated, null, 2));
    return validated;
  },

  async deleteNote(rootPath: string, subjectId: string, noteId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = readBrowserStore(rootPath);
      if (store.subjects[subjectId]) {
        delete store.subjects[subjectId].notes[noteId];
        writeBrowserStore(store);
      }
      return;
    }
    const notePath = joinPath(rootPath, subjectId, "notes", `${noteId}.json`);
    if (await exists(notePath)) {
      await remove(notePath);
    }
  },

  async saveDeck(rootPath: string, deck: FlashcardDeck): Promise<FlashcardDeck> {
    const validated = FlashcardDeckSchema.parse({
      ...deck,
      updatedAt: nowIso(),
    });

    if (!isTauriRuntime()) {
      const store = readBrowserStore(rootPath);
      if (!store.subjects[validated.subjectId]) {
        store.subjects[validated.subjectId] = { notes: {}, decks: {}, assets: {} };
      }
      store.subjects[validated.subjectId].decks[validated.id] = validated;
      writeBrowserStore(store);
      return validated;
    }

    await this.ensureSubjectStructure(rootPath, validated.subjectId);
    const deckPath = joinPath(
      rootPath,
      validated.subjectId,
      "decks",
      `${validated.id}.json`
    );
    await writeTextFile(deckPath, JSON.stringify(validated, null, 2));
    return validated;
  },

  async deleteDeck(rootPath: string, subjectId: string, deckId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = readBrowserStore(rootPath);
      if (store.subjects[subjectId]) {
        delete store.subjects[subjectId].decks[deckId];
        writeBrowserStore(store);
      }
      return;
    }
    const deckPath = joinPath(rootPath, subjectId, "decks", `${deckId}.json`);
    if (await exists(deckPath)) {
      await remove(deckPath);
    }
  },

  async saveTest(rootPath: string, test: ExamTest): Promise<ExamTest> {
    const validated = ExamTestSchema.parse({
      ...test,
      updatedAt: nowIso(),
    });

    if (!isTauriRuntime()) {
      const store = readBrowserStore(rootPath);
      if (!store.subjects[validated.subjectId]) {
        store.subjects[validated.subjectId] = {
          notes: {},
          decks: {},
          tests: {},
          assets: {},
        };
      }
      if (!store.subjects[validated.subjectId].tests) {
        store.subjects[validated.subjectId].tests = {};
      }
      store.subjects[validated.subjectId].tests![validated.id] = validated;
      writeBrowserStore(store);
      return validated;
    }

    await this.ensureSubjectStructure(rootPath, validated.subjectId);
    const testPath = joinPath(
      rootPath,
      validated.subjectId,
      "tests",
      `${validated.id}.json`
    );
    await writeTextFile(testPath, JSON.stringify(validated, null, 2));
    return validated;
  },

  async deleteTest(rootPath: string, subjectId: string, testId: string): Promise<void> {
    if (!isTauriRuntime()) {
      const store = readBrowserStore(rootPath);
      if (store.subjects[subjectId]?.tests) {
        delete store.subjects[subjectId].tests![testId];
        writeBrowserStore(store);
      }
      return;
    }
    const testPath = joinPath(rootPath, subjectId, "tests", `${testId}.json`);
    if (await exists(testPath)) {
      await remove(testPath);
    }
  },

  async saveAssetImage(
    rootPath: string,
    subjectId: string,
    file: File | Blob,
    originalName?: string
  ): Promise<{ relativePath: string; displayUrl: string }> {
    const ext = getFileExtension(file, originalName);
    const fileName = buildAssetFilename(ext);
    const relativePath = `_assets/${fileName}`;

    if (!isTauriRuntime()) {
      const dataUrl = await blobToDataUrl(file);
      const store = readBrowserStore(rootPath);
      if (!store.subjects[subjectId]) {
        store.subjects[subjectId] = { notes: {}, decks: {}, assets: {} };
      }
      store.subjects[subjectId].assets[relativePath] = dataUrl;
      writeBrowserStore(store);
      return { relativePath, displayUrl: dataUrl };
    }

    await this.ensureSubjectStructure(rootPath, subjectId);
    const absPath = joinPath(rootPath, subjectId, "_assets", fileName);
    const arrayBuffer = await file.arrayBuffer();
    await writeFile(absPath, new Uint8Array(arrayBuffer));
    const displayUrl = convertFileSrc(absPath);
    return { relativePath, displayUrl };
  },

  resolveAssetUrl(rootPath: string, subjectId: string, relativePath: string): string {
    if (
      relativePath.startsWith("data:") ||
      relativePath.startsWith("blob:") ||
      relativePath.startsWith("http://") ||
      relativePath.startsWith("https://")
    ) {
      return relativePath;
    }

    if (!isTauriRuntime()) {
      const store = readBrowserStore(rootPath);
      return store.subjects[subjectId]?.assets[relativePath] ?? relativePath;
    }

    const absPath = joinPath(rootPath, subjectId, relativePath);
    return convertFileSrc(absPath);
  },

  async readAssetAsBlobUrl(
    rootPath: string,
    subjectId: string,
    relativePath: string
  ): Promise<string | null> {
    if (!isTauriRuntime()) {
      const store = readBrowserStore(rootPath);
      return store.subjects[subjectId]?.assets[relativePath] ?? null;
    }
    try {
      const absPath = joinPath(rootPath, subjectId, relativePath);
      const bytes = await readFile(absPath);
      const ext = relativePath.split(".").pop()?.toLowerCase();
      const mime =
        ext === "jpg" || ext === "jpeg"
          ? "image/jpeg"
          : ext === "webp"
          ? "image/webp"
          : ext === "gif"
          ? "image/gif"
          : ext === "svg"
          ? "image/svg+xml"
          : "image/png";
      const blob = new Blob([bytes], { type: mime });
      return URL.createObjectURL(blob);
    } catch {
      return null;
    }
  },

  async seedStarterSubjects(rootPath: string): Promise<void> {
    const now = nowIso();
    const yesterday = new Date(Date.now() - 86400000).toISOString();

    await this.createSubject(rootPath, "CHN");
    await this.createSubject(rootPath, "ENG");
    await this.createSubject(rootPath, "DSR");

    // --- CHN (Chinese) ---
    const chnNote: Note = {
      id: generateId(),
      subjectId: "CHN",
      title: "HSK 3 — Bài 1: Từ vựng & Cấu trúc câu",
      contentHtml: "",
      plainText:
        "决定 (juédìng) — Quyết định; 习惯 (xíguàn) — Thói quen; S + 把 + O + V + Thành phần khác — Câu chữ 把",
      entries: [
        {
          id: generateId(),
          label: 1,
          term: "决定",
          meaning: "Quyết định (động từ / danh từ)",
          phonetic: "juédìng",
          example: "我决定每天复习三十分钟中文。",
        },
        {
          id: generateId(),
          label: 1,
          term: "习惯",
          meaning: "Thói quen; quen với việc gì đó",
          phonetic: "xíguàn",
          example: "我已经习惯每天早起学习了。",
        },
        {
          id: generateId(),
          label: 3,
          term: "S + 把 + O + V + Thành phần khác",
          meaning: "Câu chữ 把 nhấn mạnh tác động làm thay đổi trạng thái hoặc vị trí của tân ngữ.",
          phonetic: "",
          example: "请把书放在桌子上。(Hãy đặt quyển sách lên bàn.)",
        },
        {
          id: generateId(),
          label: 3,
          term: "虽然 ...，但是 ...",
          meaning: "Tuy ... nhưng ... (biểu thị quan hệ chuyển ngoặt tương phản giữa hai vế).",
          phonetic: "",
          example: "虽然汉语语法不太难，但是汉字需要每天练习。",
        },
      ],
      status: "draft",
      tags: ["hsk3"],
      clozeCount: 0,
      recallStats: { attempts: 0, lastScore: 0, lastPracticedAt: null },
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    };

    const chnDeck: FlashcardDeck = {
      id: generateId(),
      subjectId: "CHN",
      name: "CHN — Từ vựng giao tiếp HSK",
      description: "Từ vựng và mẫu câu trọng tâm môn CHN.",
      createdAt: now,
      updatedAt: now,
      cards: [
        {
          id: generateId(),
          type: "vocabulary",
          word: "决定",
          phonetic: "juédìng",
          meaning: "Quyết định (động từ / danh từ)",
          exampleSentence: "我 决定 每天 复习 三十 分钟 中文。",
          usageNotes: "Thường đi với 做出决定 (đưa ra quyết định).",
          tags: ["hsk3", "verb"],
          createdAt: now,
          updatedAt: now,
          interval: 0,
          repetition: 0,
          easeFactor: 2.5,
          nextReview: now,
          lastReviewedAt: null,
        },
        {
          id: generateId(),
          type: "vocabulary",
          word: "习惯",
          phonetic: "xíguàn",
          meaning: "Thói quen; quen với điều gì đó",
          exampleSentence: "我 已经 习惯 每天 早起 学习 了。",
          usageNotes: "Dùng được cả danh từ (好习惯) và động từ (习惯了).",
          tags: ["hsk3"],
          createdAt: now,
          updatedAt: now,
          interval: 4,
          repetition: 1,
          easeFactor: 2.5,
          nextReview: now,
          lastReviewedAt: yesterday,
        },
        {
          id: generateId(),
          type: "vocabulary",
          word: "影响",
          phonetic: "yǐngxiǎng",
          meaning: "Ảnh hưởng, tác động",
          exampleSentence: "睡眠 不足 会 严重 影响 学习 效率。",
          usageNotes: "Cấu trúc hay dùng: 对...有影响 (có ảnh hưởng tới...).",
          tags: ["hsk3"],
          createdAt: now,
          updatedAt: now,
          interval: 0,
          repetition: 0,
          easeFactor: 2.5,
          nextReview: now,
          lastReviewedAt: null,
        },
        {
          id: generateId(),
          type: "sentence",
          sentence: "虽然 汉语 语法 不 太 难，但是 汉字 需要 每天 练习。",
          grammarStructure: "虽然 ...，但是 ... (Tuy ... nhưng ...)",
          explanation: "Cặp liên từ biểu thị quan hệ chuyển ngoặt tương phản giữa hai vế câu.",
          translation: "Tuy ngữ pháp tiếng Hán không quá khó nhưng chữ Hán cần luyện tập mỗi ngày.",
          tags: ["grammar", "conjunction"],
          createdAt: now,
          updatedAt: now,
          interval: 0,
          repetition: 0,
          easeFactor: 2.5,
          nextReview: now,
          lastReviewedAt: null,
        },
      ],
    };

    const chnTest: ExamTest = {
      id: generateId(),
      subjectId: "CHN",
      title: "CHN — Bài kiểm tra ngắn Unit 1",
      description: "Kiểm tra nhanh từ vựng HSK và cấu trúc câu cơ bản.",
      timeLimitMinutes: 10,
      passingScorePct: 70,
      shuffleQuestions: false,
      tags: ["unit-1", "chn"],
      createdAt: now,
      updatedAt: now,
      attempts: [],
      questions: [
        {
          id: generateId(),
          type: "mcq",
          prompt: "Từ '决定 (juédìng)' có nghĩa là gì?",
          points: 2,
          options: ["Thói quen", "Quyết định", "Ảnh hưởng", "Chuẩn bị"],
          correctOptionIndex: 1,
          explanation: "决定 (juédìng) nghĩa là quyết định.",
          sourceTag: "Auto • Deck",
        },
        {
          id: generateId(),
          type: "fill_blank",
          prompt: "Câu bị động trong tiếng Trung sử dụng giới từ _____ trước tác nhân gây hành động.",
          points: 2,
          acceptedAnswers: ["被", "bèi"],
          explanation: "Mẫu câu chữ 被 biểu thị thể bị động.",
          sourceTag: "Auto • Notes",
        },
      ],
    };

    // --- ENG (English) ---
    const engNote: Note = {
      id: generateId(),
      subjectId: "ENG",
      title: "ENG — Academic Vocab & Inversion",
      contentHtml: "",
      plainText:
        "Ubiquitous — Present everywhere; Mitigate — Make less severe; Not only + aux + S + V, but ... also ...",
      entries: [
        {
          id: generateId(),
          label: 1,
          term: "Ubiquitous",
          meaning: "Có mặt ở khắp mọi nơi cùng một lúc",
          phonetic: "/juːˈbɪk.wɪ.təs/",
          example: "Smartphones have become ubiquitous in modern university classrooms.",
        },
        {
          id: generateId(),
          label: 1,
          term: "Mitigate",
          meaning: "Làm giảm nhẹ mức độ nghiêm trọng hoặc rủi ro",
          phonetic: "/ˈmɪt.ɪ.ɡeɪt/",
          example: "Governments must invest in renewable grids to mitigate climate risks.",
        },
        {
          id: generateId(),
          label: 3,
          term: "Not only + Aux + S + V, but S + also + V",
          meaning: "Đảo ngữ phủ định ở đầu câu để nhấn mạnh (Không những... mà còn...).",
          phonetic: "",
          example: "Not only does remote work reduce commuting emissions, but it also expands regional talent pools.",
        },
        {
          id: generateId(),
          label: 2,
          term: "Albeit",
          meaning: "Mặc dù (thường theo sau bởi cụm từ hoặc tính từ thay vì mệnh đề đầy đủ)",
          phonetic: "/ɔːlˈbiː.ɪt/",
          example: "The solution was effective, albeit slightly expensive.",
        },
      ],
      status: "draft",
      tags: ["academic"],
      clozeCount: 0,
      recallStats: { attempts: 0, lastScore: 0, lastPracticedAt: null },
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    };

    const engDeck: FlashcardDeck = {
      id: generateId(),
      subjectId: "ENG",
      name: "ENG — Academic Vocabulary & Inversion",
      description: "High-utility formal words and complex grammar patterns for ENG.",
      createdAt: now,
      updatedAt: now,
      cards: [
        {
          id: generateId(),
          type: "vocabulary",
          word: "Ubiquitous",
          phonetic: "/juːˈbɪk.wɪ.təs/",
          meaning: "Present, appearing, or found everywhere at the same time.",
          exampleSentence: "Smartphones have become ubiquitous in modern university classrooms.",
          usageNotes: "Formal adjective; pairs naturally with technology and urban trends.",
          tags: ["adjective"],
          createdAt: now,
          updatedAt: now,
          interval: 0,
          repetition: 0,
          easeFactor: 2.5,
          nextReview: now,
          lastReviewedAt: null,
        },
        {
          id: generateId(),
          type: "vocabulary",
          word: "Mitigate",
          phonetic: "/ˈmɪt.ɪ.ɡeɪt/",
          meaning: "To make something less severe, harmful, or painful.",
          exampleSentence: "Governments must invest in renewable grids to mitigate climate risks.",
          usageNotes: "Common collocations: mitigate the impact, mitigate risks.",
          tags: ["verb"],
          createdAt: now,
          updatedAt: now,
          interval: 6,
          repetition: 2,
          easeFactor: 2.6,
          nextReview: now,
          lastReviewedAt: yesterday,
        },
        {
          id: generateId(),
          type: "vocabulary",
          word: "Exacerbate",
          phonetic: "/ɪɡˈzæs.ə.beɪt/",
          meaning: "To make an existing problem or negative feeling worse.",
          exampleSentence: "Unregulated urban sprawl can exacerbate traffic congestion significantly.",
          usageNotes: "Antonym of mitigate/alleviate.",
          tags: ["verb"],
          createdAt: now,
          updatedAt: now,
          interval: 24,
          repetition: 4,
          easeFactor: 2.7,
          nextReview: new Date(Date.now() + 24 * 86400000).toISOString(),
          lastReviewedAt: yesterday,
        },
        {
          id: generateId(),
          type: "sentence",
          sentence: "Not only does remote work reduce commuting emissions, but it also expands regional talent pools.",
          grammarStructure: "Negative Inversion: Not only + auxiliary + subject + verb, but ... also ...",
          explanation: "Placing 'Not only' at the start triggers subject-auxiliary inversion for formal emphasis.",
          translation: "Làm việc từ xa không chỉ giảm khí thải đi lại mà còn mở rộng nguồn nhân lực vùng.",
          tags: ["inversion"],
          createdAt: now,
          updatedAt: now,
          interval: 0,
          repetition: 0,
          easeFactor: 2.5,
          nextReview: now,
          lastReviewedAt: null,
        },
      ],
    };

    const engTest: ExamTest = {
      id: generateId(),
      subjectId: "ENG",
      title: "ENG — Unit 1 Checkpoint Exam",
      description:
        "Mixed checkpoint covering academic vocabulary, cohesion concepts, inversion grammar, and written synthesis.",
      timeLimitMinutes: 15,
      passingScorePct: 70,
      shuffleQuestions: false,
      tags: ["checkpoint", "eng"],
      createdAt: now,
      updatedAt: now,
      attempts: [],
      questions: [
        {
          id: generateId(),
          type: "mcq",
          prompt: "Which academic verb means 'to make an existing problem or negative situation worse'?",
          points: 2,
          options: ["Mitigate", "Exacerbate", "Alleviate", "Substantiate"],
          correctOptionIndex: 1,
          explanation: "'Exacerbate' is the direct antonym of 'mitigate' and 'alleviate'.",
          sourceTag: "Manual",
        },
        {
          id: generateId(),
          type: "true_false",
          prompt: "In formal academic essays, hedging language helps avoid overgeneralization.",
          points: 1,
          correctBoolean: true,
          explanation: "Academic writing favors cautious, evidence-based claims.",
          sourceTag: "Auto • Notes",
        },
        {
          id: generateId(),
          type: "fill_blank",
          prompt: "Introduce a clear _____ at the end of your essay introduction.",
          points: 2,
          acceptedAnswers: ["thesis statement", "thesis"],
          explanation: "A thesis statement outlines your stance and main line of argument.",
          sourceTag: "Auto • Notes",
        },
        {
          id: generateId(),
          type: "scramble",
          prompt: "Arrange into a formal sentence using 'ubiquitous'.",
          points: 2,
          targetSentence: "Smartphones have become ubiquitous in modern university classrooms.",
          explanation: "Subject + have become + adjective + prepositional phrase.",
          sourceTag: "Auto • Deck",
        },
        {
          id: generateId(),
          type: "short_answer",
          prompt: "Rewrite using negative inversion starting with 'Not only': Remote work reduces commuting emissions and expands regional talent pools.",
          points: 3,
          modelAnswer:
            "Not only does remote work reduce commuting emissions, but it also expands regional talent pools.",
          keywords: ["not only", "does", "but", "also"],
          explanation: "Place 'does' before the subject 'remote work' after 'Not only'.",
          sourceTag: "Manual",
        },
      ],
    };

    // --- DSR ---
    const dsrNote: Note = {
      id: generateId(),
      subjectId: "DSR",
      title: "DSR — Keywords & Research Cycles",
      contentHtml: "",
      plainText:
        "Artifact — Constructed model/method/instantiation; Design Cycle — Build & Evaluate loop",
      entries: [
        {
          id: generateId(),
          label: 2,
          term: "Artifact",
          meaning: "Sản phẩm tạo tác (construct, model, method, instantiation) giải quyết vấn đề thực tiễn",
          phonetic: "/ˈɑːr.tɪ.fækt/",
          example: "Every DSR project builds and rigorously evaluates a concrete artifact.",
        },
        {
          id: generateId(),
          label: 3,
          term: "3 Cycles: Relevance ↔ Design ↔ Rigor",
          meaning: "Relevance nối với bối cảnh thực tế; Design lặp xây dựng & đánh giá; Rigor kết nối với nền tảng tri thức khoa học.",
          phonetic: "",
          example: "Hevner's three-cycle view ensures both practical utility and scientific rigor.",
        },
      ],
      status: "completed",
      tags: ["dsr", "lecture-01"],
      clozeCount: 0,
      recallStats: { attempts: 0, lastScore: 0, lastPracticedAt: null },
      createdAt: yesterday,
      updatedAt: yesterday,
      completedAt: yesterday,
    };

    const dsrDeck: FlashcardDeck = {
      id: generateId(),
      subjectId: "DSR",
      name: "DSR — Key Concepts & Artifacts",
      description: "Core terminology for DSR methodology and evaluation.",
      createdAt: now,
      updatedAt: now,
      cards: [
        {
          id: generateId(),
          type: "vocabulary",
          word: "Artifact",
          phonetic: "/ˈɑːr.tɪ.fækt/",
          meaning: "A human-created construct, model, method, or instantiation designed to solve an identified problem.",
          exampleSentence: "Every DSR project produces and rigorously evaluates a concrete artifact.",
          usageNotes: "Four classical types: constructs, models, methods, instantiations.",
          tags: ["dsr", "core"],
          createdAt: now,
          updatedAt: now,
          interval: 0,
          repetition: 0,
          easeFactor: 2.5,
          nextReview: now,
          lastReviewedAt: null,
        },
        {
          id: generateId(),
          type: "vocabulary",
          word: "Utility Evaluation",
          phonetic: "/juːˈtɪl.ə.ti/",
          meaning: "Measuring how effectively an artifact solves the target problem in a realistic context.",
          exampleSentence: "Utility evaluation demonstrates the practical value of the proposed system.",
          usageNotes: "Paired with quality and efficacy criteria.",
          tags: ["evaluation"],
          createdAt: now,
          updatedAt: now,
          interval: 22,
          repetition: 3,
          easeFactor: 2.55,
          nextReview: new Date(Date.now() + 22 * 86400000).toISOString(),
          lastReviewedAt: yesterday,
        },
        {
          id: generateId(),
          type: "vocabulary",
          word: "Knowledge Base",
          phonetic: "/ˈnɒl.ɪdʒ beɪs/",
          meaning: "Existing scientific theories, frameworks, and empirical methods that inform rigorous design.",
          exampleSentence: "Researchers draw upon the knowledge base during the rigor cycle.",
          usageNotes: "Also receives new design contributions at the end of a DSR study.",
          tags: ["rigor"],
          createdAt: now,
          updatedAt: now,
          interval: 3,
          repetition: 1,
          easeFactor: 2.5,
          nextReview: now,
          lastReviewedAt: yesterday,
        },
      ],
    };

    const dsrTest: ExamTest = {
      id: generateId(),
      subjectId: "DSR",
      title: "DSR — Core Methodology Quiz",
      description: "Kiểm tra nhanh 3 chu trình và khái niệm nền tảng môn DSR.",
      timeLimitMinutes: 10,
      passingScorePct: 70,
      shuffleQuestions: false,
      tags: ["dsr", "methodology"],
      createdAt: now,
      updatedAt: now,
      attempts: [],
      questions: [
        {
          id: generateId(),
          type: "fill_blank",
          prompt: "The central _____ iterates rapidly between building artifacts and evaluating them.",
          points: 2,
          acceptedAnswers: ["Design Cycle"],
          explanation: "Design Cycle là vòng lặp build-and-evaluate cốt lõi trong DSR.",
          sourceTag: "Auto • Notes",
        },
        {
          id: generateId(),
          type: "true_false",
          prompt: "The Rigor Cycle links design activities to the existing scientific knowledge base.",
          points: 1,
          correctBoolean: true,
          explanation: "Đúng — Rigor Cycle đảm bảo tính chặt chẽ khoa học từ nền tảng tri thức sẵn có.",
          sourceTag: "Auto • Notes",
        },
      ],
    };

    await this.saveNote(rootPath, chnNote);
    await this.saveNote(rootPath, engNote);
    await this.saveNote(rootPath, dsrNote);
    await this.saveDeck(rootPath, chnDeck);
    await this.saveDeck(rootPath, engDeck);
    await this.saveDeck(rootPath, dsrDeck);
    await this.saveTest(rootPath, chnTest);
    await this.saveTest(rootPath, engTest);
    await this.saveTest(rootPath, dsrTest);
  },
};

function createDefaultConfig(rootPath: string): AppConfig {
  const now = nowIso();
  return {
    version: "1.0.0",
    vaultRoot: rootPath,
    theme: "dark",
    language: "en",
    lastOpenedSubjectId: null,
    subjectOrder: [],
    noteOrder: {},
    dailyGoalCards: 20,
    createdAt: now,
    updatedAt: now,
  };
}
