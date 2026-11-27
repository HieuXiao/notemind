<div align="center">

<h1>
  <img src="./src-tauri/icons/128x128@2x.png" alt="NoteMind" width="42" align="center" />
  &nbsp;NoteMind
</h1>

<p>
  <strong>A 100% local-first desktop app for structured note-taking and active recall.</strong><br />
  Capture concepts at keyboard speed and instantly turn your notes into Flashcards, Quizzes, and Timed Tests.
</p>

<p>
  <img src="https://img.shields.io/badge/Tauri-2-24C8D8?logo=tauri&logoColor=white&labelColor=555" alt="Tauri 2" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white&labelColor=555" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white&labelColor=555" alt="TypeScript 5.7" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white&labelColor=555" alt="Tailwind CSS 3.4" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white&labelColor=555" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Zod-3-3E67B1?logo=zod&logoColor=white&labelColor=555" alt="Zod 3" />
  <img src="https://img.shields.io/badge/Rust-2021-000000?logo=rust&logoColor=white&labelColor=555" alt="Rust" />
  <img src="https://img.shields.io/badge/Windows-x64-0078D6?logo=windows11&logoColor=white&labelColor=555" alt="Windows x64" />
</p>

<p>
  <a href="https://github.com/HieuXiao/notemind/raw/main/installer/NoteMind-Setup.exe">
    <img src="https://img.shields.io/badge/Download_for_Windows-NoteMind--Setup.exe_(2.2_MB)-0EA5A4?style=for-the-badge&logo=windows11&logoColor=white" alt="Download NoteMind-Setup.exe" />
  </a>
</p>

</div>

---

## Download & Install (Windows)

No Node.js, Rust, or internet connection is required after installation.

1. Click the download button above or open **[`installer/NoteMind-Setup.exe`](./installer/NoteMind-Setup.exe)** (direct link: [`NoteMind-Setup.exe`](https://github.com/HieuXiao/notemind/raw/main/installer/NoteMind-Setup.exe)).
2. Double-click `NoteMind-Setup.exe` to run the Windows installer.
3. Launch **NoteMind**, choose a local folder as your **Study Vault**, and start taking notes.

> **Requirements:** Windows 10 / 11 (64-bit) with WebView2 Runtime (pre-installed on Windows 10/11).

---

## Key Features

- **100% Local-First Vault** — All subjects, notes, exam history, and preferences are stored as plain JSON files inside a folder you choose on your computer. No cloud lock-in, no external APIs.
- **Collapsible Navigation & Drag-and-Drop Ordering** — Expand or collapse both the **Subject** sidebar and **Notes** list panel; hold and drag to reorder subjects and notes with custom order persisted automatically.
- **Keyboard-First Structured Notes** — Categorize entries into 4 labels (`Word`, `Concept`, `Formula`, `None`), inspect or edit `Pronunciation` and `Example` inside the row detail modal, filter by label, search instantly, and rely on automatic saving with exact `HH:mm DD/MM/YYYY` content-change timestamps.
- **Flashcards** — Study from a single note, custom multi-note selection, or all notes with label filtering, shuffling, reversible card direction (`Concept → Meaning` / `Meaning → Concept`), and automatic re-queueing of unmemorized cards.
- **Multiple-Choice Quiz** — Automatically generate `15`, `30`, `60`, or `All` questions from your notes with instant answer feedback and example sentences.
- **Timed Tests** — Simulate real exams with `5 / 15 / 30 / 60 min` timers and `10 / 20 / 40 / 60` questions, live countdown with auto-submit, question navigator, flagging, instant grading, and saved test history.
- **Multilingual & Themeable UI** — Switch seamlessly between **English (`EN`)**, **Russian (`RU`)**, and **Chinese (`ZH`)**, as well as **Light** and **Dark** themes.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Desktop Shell** | [Tauri v2](https://v2.tauri.app/) (`@tauri-apps/plugin-fs`, `@tauri-apps/plugin-dialog`) + Rust |
| **Frontend** | [React 18](https://react.dev/), [TypeScript 5.7](https://www.typescriptlang.org/), [Vite 6](https://vite.dev/) |
| **Styling & Icons** | [Tailwind CSS 3.4](https://tailwindcss.com/), [Lucide React](https://lucide.dev/) |
| **Validation** | [Zod 3](https://zod.dev/) (runtime schema validation for local JSON files) |

---

## Keyboard Shortcuts

Supports both **US QWERTY** and **Vietnamese QWERTY** (`1/ă`, `2/â`, `3/ê`, `4/ô`, `0/đ`) layouts:

| Workspace | Shortcut | Action |
| :--- | :--- | :--- |
| **Notes Table** | `Tab` / `Shift + Tab` | Move to next / previous cell |
| **Notes Table** | `Shift + Enter` | Insert a new line inside the current cell |
| **Notes Table** | `Enter` *(or `Tab` from Meaning)* | Focus the **Label** cell |
| **Label Cell Active** | `1` *(or `ă`)* | Assign **Word**, auto-save, and jump to the next row |
| **Label Cell Active** | `2` *(or `â`)* | Assign **Concept**, auto-save, and jump to the next row |
| **Label Cell Active** | `3` *(or `ê`)* | Assign **Formula**, auto-save, and jump to the next row |
| **Label Cell Active** | `0` *(or `đ`)* or `2× Enter` | Assign **None**, auto-save, and jump to the next row |
| **Label Cell Active** | `Esc` | Return focus to the Meaning cell |
| **Flashcard** | `Space` | Flip the current card |
| **Flashcard (Flipped)** | `1` / `←` | Mark **Not yet** (re-queue at end of session) |
| **Flashcard (Flipped)** | `2` / `→` | Mark **Remembered** and advance |
| **Quiz** | `1`–`4` | Select option A / B / C / D |
| **Quiz** | `Enter` | Check answer / advance to next question |

---

## Local Vault Directory Layout

When you select a vault folder (e.g., `D:\NoteMind`), NoteMind organizes your study data cleanly on disk:

```text
StudyVault_Root/
├── .system/
│   ├── config.json          # Theme, language (en/ru/zh), subject & note order
│   └── activity.json        # Daily study activity log
├── CHN/
│   ├── notes/               # Structured note .json files
│   ├── tests/               # Saved timed exam history
│   ├── decks/
│   └── _assets/
├── ENG/
└── DSR/
```

---

## Project Structure

```text
notemind/
├── installer/               # Built Windows installer (NoteMind-Setup.exe)
├── public/                  # Static web assets (favicon.svg)
├── scripts/                 # Build helper scripts (export-setup.mjs)
├── src/
│   ├── components/
│   │   ├── flashcards/      # FlashcardWorkspace.tsx
│   │   ├── layout/          # Sidebar.tsx, VaultSetupScreen.tsx
│   │   ├── notes/           # NoteWorkspace.tsx
│   │   ├── quiz/            # QuizWorkspace.tsx
│   │   ├── tests/           # TestsWorkspace.tsx
│   │   └── ui/              # Shared UI primitives
│   ├── lib/                 # i18n.ts, noteLabels.ts, utils.ts
│   ├── services/            # vaultService.ts, quizEngine.ts
│   └── types/               # schema.ts (Zod schemas & TypeScript types)
└── src-tauri/               # Tauri v2 Rust backend, config, and app icons
```

---

## Development & Building from Source

### Prerequisites

- **Node.js** 18+ and **npm**
- **Rust & Cargo** (latest stable toolchain)
- **Windows WebView2 Runtime**

### Commands

```bash
# Install dependencies
npm install

# Run desktop app in development mode (Tauri v2 + Vite HMR)
npm run tauri:dev

# Type-check TypeScript
npm run typecheck

# Build production frontend bundle
npm run build

# Build Windows NSIS installer and copy it to installer/NoteMind-Setup.exe
npm run build:setup
```
