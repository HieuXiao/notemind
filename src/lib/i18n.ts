import type { AppLanguage } from "@/types/schema";

export const LANGUAGE_OPTIONS: { code: AppLanguage; short: string; name: string }[] = [
  { code: "en", short: "EN", name: "English" },
  { code: "ru", short: "RU", name: "Русский" },
  { code: "zh", short: "ZH", name: "中文" },
];

export interface Translations {
  // Brand & Global
  appTagline: string;
  loadingVault: string;
  switchThemeLight: string;
  switchThemeDark: string;
  languageLabel: string;
  collapseSidebar: string;
  expandSidebar: string;
  collapseNotes: string;
  expandNotes: string;

  // Sidebar & Subjects
  subjectHeader: string;
  addSubjectTooltip: string;
  noSubjectsYet: string;
  addSubjectBtn: string;
  deleteSubjectConfirm: (folder: string) => string;
  deleteSubjectTooltip: (name: string) => string;
  switchVault: string;
  createSubjectTitle: string;
  createSubjectDesc: string;
  subjectNameLabel: string;
  subjectNamePlaceholder: string;
  cancel: string;
  creating: string;
  createSubjectSubmit: string;
  noSubjectHeading: string;
  noSubjectDesc: string;
  createFirstSubject: string;

  // Sub-Navbar Tabs
  tabNotes: string;
  tabFlashcard: string;
  tabQuiz: string;
  tabTest: string;

  // Notes List & Create Modal
  notesHeader: (count: number) => string;
  newNoteBtn: string;
  searchNotesPlaceholder: string;
  noNotesInSubject: (subjectName: string) => string;
  itemsCount: (count: number) => string;
  deleteNoteTooltip: string;
  deleteNoteConfirm: (title: string, subjectName: string) => string;
  createNoteTitle: string;
  createNoteDesc: string;
  noteTitleLabel: string;
  noteTitlePlaceholder: string;
  createNoteSubmit: string;
  untitledNote: string;
  updatedLabel: string;

  // Notes Table & Detail Modal
  emptyNotesHeading: string;
  emptyNotesDesc: string;
  createFirstNote: string;
  searchEntriesPlaceholder: string;
  filterAll: string;
  colConcept: string;
  colMeaning: string;
  colPhonetic: string;
  colLabel: string;
  colDetail: string;
  addNoteCellPlaceholder: string;
  noMatchingRows: string;
  showAllRows: string;
  detailTooltip: string;
  deleteRowTooltip: string;
  deleteRowConfirmTitle: string;
  deleteRowConfirmMessage: (preview: string) => string;
  deleteConfirmBtn: string;
  labelBtnTooltip: string;
  detailModalTitleFallback: string;
  detailLabelHeading: string;
  detailConceptLabel: string;
  detailConceptPlaceholder: string;
  detailPhoneticLabel: string;
  detailPhoneticPlaceholder: string;
  detailMeaningLabel: string;
  detailMeaningPlaceholder: string;
  detailExampleLabel: string;
  detailExamplePlaceholder: string;
  closeAndSave: string;

  // Footer Shortcuts
  shortcutsLabel: string;
  shortcutNextCell: string;
  shortcutEndRowPrefix: string;
  shortcutEndRowSuffix: string;
  shortcutNewLine: string;
  shortcutLegend: string;

  // Labels
  labelNone: string;
  labelWord: string;
  labelConcept: string;
  labelFormula: string;

  // Shared Study Scope
  sourceSingleNote: string;
  sourceCustomNotes: string;
  sourceAllNotes: string;
  selectAll: string;
  clearSelection: string;
  selectedNotesCount: (selected: number, total: number) => string;
  usingAllNotesInfo: (count: number, subjectName: string) => string;
  filterByLabel: string;
  notesCountBadge: (count: number) => string;

  // Flashcard Workspace
  fcTitle: (subjectName: string) => string;
  fcSubtitle: string;
  fcCardsBadge: (count: number) => string;
  fcStep1Title: string;
  fcStep2Title: string;
  fcNoNotes: (subjectName: string) => string;
  fcDirTermFirst: string;
  fcDirTermFirstDesc: string;
  fcDirMeaningFirst: string;
  fcDirMeaningFirstDesc: string;
  fcShuffleOption: string;
  fcDeckSummaryTitle: string;
  fcStartBtn: (count: number) => string;
  fcNeedEntriesHint: string;
  fcPreviewTitle: (shown: number, total: number) => string;
  fcPreviewEmpty: string;
  fcFooterHint: string;
  fcDoneHeading: string;
  fcDoneSubtitle: (total: number, subjectName: string) => string;
  fcRememberedStat: string;
  fcMissedStat: string;
  fcRetryMissedBtn: (count: number) => string;
  fcRestartBtn: string;
  fcBackToSetup: string;
  fcExit: string;
  fcProgressText: (left: number, done: number, total: number) => string;
  fcFlipHint: string;
  fcFlipBtn: string;
  fcAgainBtn: string;
  fcGoodBtn: string;
  fcMeaningHeading: string;
  fcConceptHeading: string;
  fcExampleHeading: string;

  // Quiz Workspace
  quizTitle: (subjectName: string) => string;
  quizSubtitle: string;
  quizReadyBadge: (count: number) => string;
  quizStep1Title: string;
  quizStep2Title: string;
  quizCountLabel: (val: number | "all") => string;
  quizSummaryTitle: string;
  quizQuestionsBadge: (count: number) => string;
  quizStartBtn: (count: number) => string;
  quizNeedEntriesHint: string;
  quizPreviewTitle: (shown: number, total: number) => string;
  quizPreviewEmpty: string;
  quizFooterHint: string;
  quizDoneHeading: (pct: number) => string;
  quizDoneSubtitle: (correct: number, total: number, subjectName: string) => string;
  quizRetryBtn: string;
  quizChangeSettings: string;
  quizExit: string;
  quizQuestionProgress: (curr: number, total: number) => string;
  quizPromptHint: string;
  quizCorrectMsg: string;
  quizWrongMsg: string;
  quizYourAnswer: string;
  quizCorrectAnswer: string;
  quizExamplePrefix: string;
  quizKeyHint: string;
  quizCheckBtn: string;
  quizNextBtn: string;
  quizViewResultsBtn: string;
  quizQuestionNum: (n: number) => string;

  // Test Workspace
  testTitle: (subjectName: string) => string;
  testSubtitle: string;
  testStep1Title: string;
  testStep2Title: string;
  testStep3Title: (scopeText: string) => string;
  testAllNotesScope: string;
  testSelectedScope: (count: number) => string;
  testUseAllNotes: string;
  testMinutesLabel: (m: number) => string;
  testQuestionsLabel: (c: number) => string;
  testInfoTitle: string;
  testPassBadge: string;
  testDurationLabel: string;
  testActualQuestionsLabel: string;
  testRule1: string;
  testRule2: string;
  testRule3: string;
  testStartBtn: string;
  testNeedEntriesHint: string;
  testHistoryTitle: (count: number) => string;
  testHistoryEmpty: (subjectName: string) => string;
  testFooterSummary: (mins: number, count: number) => string;
  testResultHeading: (pct: number, correct: number, total: number) => string;
  testPassed: string;
  testFailed: string;
  testTimeTaken: (used: string, limit: number) => string;
  testNewBtn: string;
  testBackSetup: string;
  testQuitConfirm: string;
  testQuitBtn: string;
  testAnsweredProgress: (done: number, total: number) => string;
  testSubmitBtn: string;
  testFinishSubmitBtn: string;
  testSubmitUnansweredConfirm: (remaining: number) => string;
  testFlagged: string;
  testFlag: string;
  testPrevBtn: string;
  testNextBtn: string;
  testNavigatorTitle: string;
  testNavAnswered: (count: number) => string;
  testNavUnanswered: (count: number) => string;
  testNavFlagged: (count: number) => string;
  testBlankAnswer: string;

  // Vault Setup Screen
  setupWelcome: string;
  setupSubtitle: string;
  setupSelectHeading: string;
  setupSelectDesc: string;
  setupFeat1Title: string;
  setupFeat1Desc: string;
  setupFeat2Title: string;
  setupFeat2Desc: string;
  setupFeat3Title: string;
  setupFeat3Desc: string;
  setupSeedLabel: string;
  setupSeedDesc: string;
  setupTauriReady: string;
  setupBrowserMode: string;
  setupOpening: string;
  setupSelectBtn: string;
  setupOpenPreviewBtn: string;

  // Overview Workspace
  tabOverview: string;
  ovAllSubjects: string;
  ovSummaryPill: (subjects: number, notes: number, entries: number) => string;
  ovKpiEntries: string;
  ovKpiEntriesSub: (notes: number, subjects: number) => string;
  ovKpiReadiness: string;
  ovKpiReadinessSub: (ready: number, total: number) => string;
  ovKpiPractice: string;
  ovKpiPracticeSub: (streak: number) => string;
  ovKpiTestAvg: string;
  ovKpiTestAvgSub: (passed: number, total: number) => string;
  ovNoTestsYetShort: string;
  ovQuickStudyTitle: string;
  ovQuickStudySubtitle: string;
  ovTargetSubjectLabel: string;
  ovOpenFlashcard: string;
  ovOpenFlashcardDesc: (readyCount: number) => string;
  ovOpenQuiz: string;
  ovOpenQuizDesc: (readyCount: number) => string;
  ovOpenTest: string;
  ovOpenTestDesc: (testCount: number) => string;
  ovActivityChartTitle: string;
  ovActivityChartSub: string;
  ovLegendNotes: string;
  ovLegendReview: string;
  ovActiveDaysBadge: (days: number) => string;
  ovTestTrendTitle: string;
  ovTestTrendSub: string;
  ovTestTrendEmpty: string;
  ovTakeFirstTest: string;
  ovPassingLineLabel: string;
  ovSubjectBreakdownTitle: string;
  ovSubjectBreakdownSub: string;
  ovReadyPctLabel: (pct: number) => string;
  ovAllNotesTitle: string;
  ovAllNotesSub: (notes: number, entries: number) => string;
  ovSearchAllNotesPlaceholder: string;
  ovExpandAll: string;
  ovCollapseAll: string;
  ovOpenNoteLink: string;
  ovEmptyNoteContent: string;
  ovNoNotesFound: string;
  ovFooterHint: string;
  ovRecentNotesTitle: string;
  ovRecentNotesSub: string;
  ovNoEntriesShort: string;
  ovLabelMixTitle: string;
}

const en: Translations = {
  appTagline: "Local-First Study Vault",
  loadingVault: "Loading NoteMind Vault...",
  switchThemeLight: "Switch to Light Mode",
  switchThemeDark: "Switch to Dark Mode",
  languageLabel: "Language",
  collapseSidebar: "Collapse Subjects sidebar",
  expandSidebar: "Expand Subjects sidebar",
  collapseNotes: "Collapse Notes panel",
  expandNotes: "Expand Notes panel",

  subjectHeader: "SUBJECT",
  addSubjectTooltip: "Add new subject",
  noSubjectsYet: "No subjects yet.",
  addSubjectBtn: "Add Subject",
  deleteSubjectConfirm: (folder) =>
    `Delete subject folder "${folder}" and all data inside it?`,
  deleteSubjectTooltip: (name) => `Delete ${name}`,
  switchVault: "Switch",
  createSubjectTitle: "Create New Subject",
  createSubjectDesc: "Create an independent subject folder inside your vault.",
  subjectNameLabel: "Subject Name",
  subjectNamePlaceholder: "e.g., CHN, ENG, DSR...",
  cancel: "Cancel",
  creating: "Creating...",
  createSubjectSubmit: "Create Subject",
  noSubjectHeading: "No Subjects Yet",
  noSubjectDesc:
    "Create your first subject to start taking structured notes, studying flashcards, and taking timed tests.",
  createFirstSubject: "Create First Subject",

  tabNotes: "Notes",
  tabFlashcard: "Flashcard",
  tabQuiz: "Quiz",
  tabTest: "Test",

  notesHeader: (count) => `NOTES (${count})`,
  newNoteBtn: "New",
  searchNotesPlaceholder: "Search notes...",
  noNotesInSubject: (s) => `No notes in ${s} yet.`,
  itemsCount: (count) => `${count} ${count === 1 ? "item" : "items"}`,
  deleteNoteTooltip: "Delete note",
  deleteNoteConfirm: (title, s) => `Delete note "${title}" from ${s}?`,
  createNoteTitle: "Create New Note",
  createNoteDesc: "Enter a name for your new note sheet.",
  noteTitleLabel: "Note Name",
  noteTitlePlaceholder: "e.g., Unit 1 Vocabulary, Lecture 04...",
  createNoteSubmit: "Create Note",
  untitledNote: "Untitled Note",
  updatedLabel: "Updated",

  emptyNotesHeading: "Start Taking Structured Notes",
  emptyNotesDesc:
    "Press Tab to move across cells, Enter to jump to the label, and press 1/2/3/0 to tag and auto-save.",
  createFirstNote: "Create First Note",
  searchEntriesPlaceholder: "Search concepts, meanings...",
  filterAll: "All",
  colConcept: "Concept",
  colMeaning: "Meaning",
  colPhonetic: "Phonetic",
  colLabel: "Label (0–3)",
  colDetail: "Detail",
  addNoteCellPlaceholder: "Add note...",
  noMatchingRows: "No rows match the current filter.",
  showAllRows: "Show all rows",
  detailTooltip: "View & edit full details (Phonetic, Example...)",
  deleteRowTooltip: "Delete row",
  deleteRowConfirmTitle: "Delete Entry",
  deleteRowConfirmMessage: (preview) =>
    preview
      ? `Are you sure you want to delete "${preview}"? This action cannot be undone.`
      : "Are you sure you want to delete this entry? This action cannot be undone.",
  deleteConfirmBtn: "Delete",
  labelBtnTooltip: "Keys: 0/2×Enter (None), 1 (Word), 2 (Concept), 3 (Formula) or click to cycle",
  detailModalTitleFallback: "Entry Details",
  detailLabelHeading: "Label",
  detailConceptLabel: "Concept",
  detailConceptPlaceholder: "Enter concept...",
  detailPhoneticLabel: "Phonetic",
  detailPhoneticPlaceholder: "/phonetic/ (optional)",
  detailMeaningLabel: "Meaning",
  detailMeaningPlaceholder: "Enter meaning or detailed explanation...",
  detailExampleLabel: "Example",
  detailExamplePlaceholder: "Enter example sentence or context...",
  closeAndSave: "Done",

  shortcutsLabel: "Shortcuts:",
  shortcutNextCell: "Next cell",
  shortcutEndRowPrefix: "at row end →",
  shortcutEndRowSuffix: "(auto-save & next row)",
  shortcutNewLine: "New line",
  shortcutLegend: "0/2×Enter: None · 1: Word · 2: Concept · 3: Formula",

  labelNone: "None",
  labelWord: "Word",
  labelConcept: "Concept",
  labelFormula: "Formula",

  sourceSingleNote: "Single Note",
  sourceCustomNotes: "Select Notes",
  sourceAllNotes: "All Notes",
  selectAll: "Select all",
  clearSelection: "Clear",
  selectedNotesCount: (sel, total) => `Selected ${sel}/${total} notes`,
  usingAllNotesInfo: (count, s) => `Using all ${count} note(s) in ${s}.`,
  filterByLabel: "Filter label:",
  notesCountBadge: (c) => `${c} notes`,

  fcTitle: (s) => `Flashcards — ${s}`,
  fcSubtitle: "Active recall flip-cards generated directly from your Word, Concept & Formula notes.",
  fcCardsBadge: (c) => `${c} cards`,
  fcStep1Title: "1. Choose Note Source",
  fcStep2Title: "2. Study Options",
  fcNoNotes: (s) => `No notes found in ${s}.`,
  fcDirTermFirst: "Concept → Meaning",
  fcDirTermFirstDesc: "See the term/formula first, flip to reveal meaning & example",
  fcDirMeaningFirst: "Meaning → Concept",
  fcDirMeaningFirstDesc: "See the definition first, recall the matching term/formula",
  fcShuffleOption: "Shuffle card order each session",
  fcDeckSummaryTitle: "Study Deck Summary",
  fcStartBtn: (c) => `Start Flashcards (${c} cards)`,
  fcNeedEntriesHint: "Add at least 1 entry with both Concept and Meaning in Notes.",
  fcPreviewTitle: (shown, total) => `Card Preview (${shown}/${total})`,
  fcPreviewEmpty: "No cards match the current selection.",
  fcFooterHint: "While studying: Space to flip · 1/← (Again) · 2/→ (Got it).",
  fcDoneHeading: "Flashcard Session Complete!",
  fcDoneSubtitle: (t, s) => `You reviewed all ${t} cards in ${s}.`,
  fcRememberedStat: "Remembered",
  fcMissedStat: "Needs Review",
  fcRetryMissedBtn: (c) => `Review ${c} Missed Cards`,
  fcRestartBtn: "Study Again",
  fcBackToSetup: "Back to Setup",
  fcExit: "Exit",
  fcProgressText: (left, done, total) => `${left} left · ${done}/${total} remembered`,
  fcFlipHint: "Click card or press Space to reveal answer",
  fcFlipBtn: "Flip Card (Space)",
  fcAgainBtn: "Again",
  fcGoodBtn: "Got It",
  fcMeaningHeading: "Meaning / Explanation",
  fcConceptHeading: "Concept",
  fcExampleHeading: "Example",

  quizTitle: (s) => `Multiple Choice Quiz — ${s}`,
  quizSubtitle: "Automatically generated multiple-choice questions from your structured notes.",
  quizReadyBadge: (c) => `${c} ready`,
  quizStep1Title: "1. Choose Note Source",
  quizStep2Title: "2. Number of Questions",
  quizCountLabel: (val) => (val === "all" ? "All" : `${val} Qs`),
  quizSummaryTitle: "Quiz Summary",
  quizQuestionsBadge: (c) => `${c} Qs`,
  quizStartBtn: (c) => `Start Quiz (${c} Qs)`,
  quizNeedEntriesHint: "Add at least 2 entries with Concept and Meaning in Notes to generate distractors.",
  quizPreviewTitle: (shown, total) => `Sample Items (${shown}/${total})`,
  quizPreviewEmpty: "No eligible entries to preview.",
  quizFooterHint: "During Quiz: keys 1–4 to pick A–D · Enter to check / continue.",
  quizDoneHeading: (pct) => `Quiz Complete — ${pct}%`,
  quizDoneSubtitle: (c, t, s) => `You answered ${c} out of ${t} correctly in ${s}.`,
  quizRetryBtn: "Start New Quiz",
  quizChangeSettings: "Change Settings",
  quizExit: "Exit Quiz",
  quizQuestionProgress: (curr, total) => `Question ${curr} / ${total}`,
  quizPromptHint: "Select the matching meaning / explanation:",
  quizCorrectMsg: "Correct!",
  quizWrongMsg: "Not quite right",
  quizYourAnswer: "Your answer:",
  quizCorrectAnswer: "Correct answer:",
  quizExamplePrefix: "Example:",
  quizKeyHint: "Keys 1–4 to select · Enter to continue",
  quizCheckBtn: "Check Answer",
  quizNextBtn: "Next Question",
  quizViewResultsBtn: "View Results",
  quizQuestionNum: (n) => `Q${n}`,

  testTitle: (s) => `Timed Test — ${s}`,
  testSubtitle: "Timed assessment (5–60 min) with automatic grading and saved attempt history.",
  testStep1Title: "1. Select Time Limit",
  testStep2Title: "2. Select Number of Questions",
  testStep3Title: (scope) => `3. Note Scope (${scope})`,
  testAllNotesScope: "All Notes",
  testSelectedScope: (c) => `${c} Selected`,
  testUseAllNotes: "Use All Notes",
  testMinutesLabel: (m) => `${m} min`,
  testQuestionsLabel: (c) => `${c} Qs`,
  testInfoTitle: "Test Overview",
  testPassBadge: "Pass ≥ 70%",
  testDurationLabel: "Time Limit",
  testActualQuestionsLabel: "Questions",
  testRule1: "• Automatically submits and grades when the countdown reaches 00:00.",
  testRule2: "• Flag hard questions and jump freely using the question navigator.",
  testRule3: "• Results are saved locally inside the subject's tests/ folder.",
  testStartBtn: "Start Timed Test",
  testNeedEntriesHint: "Add at least 2 entries with Concept and Meaning in Notes.",
  testHistoryTitle: (c) => `Recent Test History (${c})`,
  testHistoryEmpty: (s) => `No tests recorded yet for ${s}.`,
  testFooterSummary: (m, c) => `Timed Test Mode: ${m} min · ${c} questions · Pass mark 70%`,
  testResultHeading: (pct, c, t) => `Score: ${pct}% (${c}/${t})`,
  testPassed: "PASSED",
  testFailed: "FAILED",
  testTimeTaken: (used, lim) => `Time taken: ${used} / ${lim}:00`,
  testNewBtn: "Take New Test",
  testBackSetup: "Back to Setup",
  testQuitConfirm: "Quit this test? Your current progress will not be saved.",
  testQuitBtn: "Quit",
  testAnsweredProgress: (done, t) => `Answered ${done} / ${t}`,
  testSubmitBtn: "Submit Test",
  testFinishSubmitBtn: "Finish & Submit",
  testSubmitUnansweredConfirm: (rem) =>
    `You still have ${rem} unanswered question(s). Submit now?`,
  testFlagged: "Flagged",
  testFlag: "Flag",
  testPrevBtn: "Previous",
  testNextBtn: "Next",
  testNavigatorTitle: "Question Navigator",
  testNavAnswered: (c) => `Answered (${c})`,
  testNavUnanswered: (c) => `Unanswered (${c})`,
  testNavFlagged: (c) => `Flagged (${c})`,
  testBlankAnswer: "(Unanswered)",

  setupWelcome: "Welcome to NoteMind",
  setupSubtitle:
    "A 100% local-first desktop workspace for structured notes, flashcards, quizzes, and timed tests.",
  setupSelectHeading: "Select Your Root Vault Directory",
  setupSelectDesc:
    "All notes and test records are stored locally as portable JSON files inside folders you own:",
  setupFeat1Title: "100% Local-First",
  setupFeat1Desc: "Zero cloud lock-in or external APIs",
  setupFeat2Title: "Keyboard-First",
  setupFeat2Desc: "Fast structured Word, Concept & Formula sheets",
  setupFeat3Title: "Active Recall Suite",
  setupFeat3Desc: "Flashcards, Quizzes & Timed Tests from your notes",
  setupSeedLabel: "Populate starter subjects if the chosen folder is empty",
  setupSeedDesc: "Creates sample CHN/, ENG/, and DSR/ folders so you can explore right away.",
  setupTauriReady: "Tauri v2 Native File System Ready",
  setupBrowserMode: "Browser Preview Mode (localStorage fallback)",
  setupOpening: "Opening Vault...",
  setupSelectBtn: "Select or Create Vault Folder",
  setupOpenPreviewBtn: "Open StudyVault_Root",

  tabOverview: "Overview",
  ovAllSubjects: "All Subjects",
  ovSummaryPill: (s, n, e) => `${s} subjects · ${n} notes · ${e} entries`,
  ovKpiEntries: "Knowledge Base",
  ovKpiEntriesSub: (n, s) => `${n} notes across ${s} ${s === 1 ? "subject" : "subjects"}`,
  ovKpiReadiness: "Study Readiness",
  ovKpiReadinessSub: (r, tot) => `${r} / ${tot} entries ready for practice`,
  ovKpiPractice: "Review Activity (14d)",
  ovKpiPracticeSub: (streak) => `${streak}-day active streak`,
  ovKpiTestAvg: "Average Test Score",
  ovKpiTestAvgSub: (p, tot) => `${p} / ${tot} attempts passed`,
  ovNoTestsYetShort: "No tests taken yet",
  ovQuickStudyTitle: "Quick Study Launcher",
  ovQuickStudySubtitle: "Jump straight into Flashcards, Quiz, or a Timed Test.",
  ovTargetSubjectLabel: "Subject",
  ovOpenFlashcard: "Open Flashcard",
  ovOpenFlashcardDesc: (c) => `${c} study cards ready`,
  ovOpenQuiz: "Open Quiz",
  ovOpenQuizDesc: (c) => `Multiple-choice from ${c} entries`,
  ovOpenTest: "Open Test",
  ovOpenTestDesc: (c) => `${c} saved exam ${c === 1 ? "record" : "records"}`,
  ovActivityChartTitle: "Study & Review Performance (Last 14 Days)",
  ovActivityChartSub: "Daily note-taking updates vs. Flashcard, Quiz & Test sessions",
  ovLegendNotes: "Notes Edited",
  ovLegendReview: "Review & Practice",
  ovActiveDaysBadge: (d) => `${d}/14 active days`,
  ovTestTrendTitle: "Test Accuracy Trend",
  ovTestTrendSub: "Recent timed test scores (70% pass threshold)",
  ovTestTrendEmpty: "Complete a timed test to visualize your score trend here.",
  ovTakeFirstTest: "Start a Test",
  ovPassingLineLabel: "Pass 70%",
  ovSubjectBreakdownTitle: "Subject Mastery & Label Distribution",
  ovSubjectBreakdownSub: "Entry composition and definition completeness per subject",
  ovReadyPctLabel: (pct) => `${pct}% ready`,
  ovAllNotesTitle: "All Notes Content",
  ovAllNotesSub: (n, e) => `${n} ${n === 1 ? "note" : "notes"} · ${e} ${e === 1 ? "entry" : "entries"}`,
  ovSearchAllNotesPlaceholder: "Search across all notes, concepts, meanings...",
  ovExpandAll: "Expand All",
  ovCollapseAll: "Collapse All",
  ovOpenNoteLink: "Open Note",
  ovEmptyNoteContent: "This note has no entries yet. Click to start writing.",
  ovNoNotesFound: "No notes match your current filter.",
  ovFooterHint: "Click any note title or entry row to open it directly in Notes.",
  ovRecentNotesTitle: "Recent Notes",
  ovRecentNotesSub: "Recently updated",
  ovNoEntriesShort: "No entries yet",
  ovLabelMixTitle: "Label Mix",
};

const ru: Translations = {
  appTagline: "Локальное хранилище знаний",
  loadingVault: "Загрузка хранилища NoteMind...",
  switchThemeLight: "Светлая тема",
  switchThemeDark: "Тёмная тема",
  languageLabel: "Язык",
  collapseSidebar: "Свернуть панель предметов",
  expandSidebar: "Развернуть панель предметов",
  collapseNotes: "Свернуть список заметок",
  expandNotes: "Развернуть список заметок",

  subjectHeader: "ПРЕДМЕТЫ",
  addSubjectTooltip: "Добавить предмет",
  noSubjectsYet: "Предметов пока нет.",
  addSubjectBtn: "Добавить",
  deleteSubjectConfirm: (folder) =>
    `Удалить папку предмета «${folder}» и все данные внутри?`,
  deleteSubjectTooltip: (name) => `Удалить ${name}`,
  switchVault: "Сменить",
  createSubjectTitle: "Новый предмет",
  createSubjectDesc: "Создаст отдельную папку предмета в вашем хранилище.",
  subjectNameLabel: "Название предмета",
  subjectNamePlaceholder: "Напр.: CHN, ENG, DSR...",
  cancel: "Отмена",
  creating: "Создание...",
  createSubjectSubmit: "Создать",
  noSubjectHeading: "Нет предметов",
  noSubjectDesc:
    "Создайте первый предмет, чтобы вести заметки, учить карточки и проходить тесты.",
  createFirstSubject: "Создать первый предмет",

  tabNotes: "Заметки",
  tabFlashcard: "Карточки",
  tabQuiz: "Квиз",
  tabTest: "Тест",

  notesHeader: (count) => `ЗАМЕТКИ (${count})`,
  newNoteBtn: "Новая",
  searchNotesPlaceholder: "Поиск заметок...",
  noNotesInSubject: (s) => `В предмете ${s} пока нет заметок.`,
  itemsCount: (count) => `${count} зап.`,
  deleteNoteTooltip: "Удалить заметку",
  deleteNoteConfirm: (title, s) => `Удалить заметку «${title}» из ${s}?`,
  createNoteTitle: "Создать заметку",
  createNoteDesc: "Введите название для новой страницы заметок.",
  noteTitleLabel: "Название заметки",
  noteTitlePlaceholder: "Напр.: Урок 1 — Лексика...",
  createNoteSubmit: "Создать",
  untitledNote: "Без названия",
  updatedLabel: "Обновлено",

  emptyNotesHeading: "Начните структурированные заметки",
  emptyNotesDesc:
    "Нажимайте Tab для перехода между полями, Enter для выбора метки и 1/2/3/0 для автосохранения.",
  createFirstNote: "Создать первую заметку",
  searchEntriesPlaceholder: "Поиск понятий, значений...",
  filterAll: "Все",
  colConcept: "Понятие",
  colMeaning: "Значение",
  colPhonetic: "Транскрипция",
  colLabel: "Метка (0–3)",
  colDetail: "Детали",
  addNoteCellPlaceholder: "Добавить запись...",
  noMatchingRows: "Нет строк, подходящих под фильтр.",
  showAllRows: "Показать все",
  detailTooltip: "Открыть детали (Транскрипция, Пример...)",
  deleteRowTooltip: "Удалить строку",
  deleteRowConfirmTitle: "Удалить запись",
  deleteRowConfirmMessage: (preview) =>
    preview
      ? `Вы уверены, что хотите удалить «${preview}»? Это действие нельзя отменить.`
      : "Вы уверены, что хотите удалить эту запись? Это действие нельзя отменить.",
  deleteConfirmBtn: "Удалить",
  labelBtnTooltip: "Клавиши: 0/2×Enter (None), 1 (Word), 2 (Concept), 3 (Formula)",
  detailModalTitleFallback: "Подробности записи",
  detailLabelHeading: "Метка",
  detailConceptLabel: "Понятие",
  detailConceptPlaceholder: "Введите понятие...",
  detailPhoneticLabel: "Транскрипция",
  detailPhoneticPlaceholder: "/транскрипция/ (необязательно)",
  detailMeaningLabel: "Значение",
  detailMeaningPlaceholder: "Введите значение или объяснение...",
  detailExampleLabel: "Пример",
  detailExamplePlaceholder: "Введите пример использования...",
  closeAndSave: "Готово",

  shortcutsLabel: "Клавиши:",
  shortcutNextCell: "След. поле",
  shortcutEndRowPrefix: "в конце строки →",
  shortcutEndRowSuffix: "(автосохранение и новая строка)",
  shortcutNewLine: "Перенос строки",
  shortcutLegend: "0/2×Enter: None · 1: Word · 2: Concept · 3: Formula",

  labelNone: "None",
  labelWord: "Word",
  labelConcept: "Concept",
  labelFormula: "Formula",

  sourceSingleNote: "1 заметка",
  sourceCustomNotes: "Выбрать заметки",
  sourceAllNotes: "Все заметки",
  selectAll: "Выбрать все",
  clearSelection: "Сбросить",
  selectedNotesCount: (sel, total) => `Выбрано ${sel}/${total}`,
  usingAllNotesInfo: (count, s) => `Используются все заметки (${count}) предмета ${s}.`,
  filterByLabel: "Фильтр меток:",
  notesCountBadge: (c) => `${c} зам.`,

  fcTitle: (s) => `Карточки — ${s}`,
  fcSubtitle: "Активное повторение на основе записей Word, Concept и Formula.",
  fcCardsBadge: (c) => `${c} карт.`,
  fcStep1Title: "1. Источник заметок",
  fcStep2Title: "2. Настройки повторения",
  fcNoNotes: (s) => `В предмете ${s} пока нет заметок.`,
  fcDirTermFirst: "Понятие → Значение",
  fcDirTermFirstDesc: "Сначала термин/формула, затем перевод и пример",
  fcDirMeaningFirst: "Значение → Понятие",
  fcDirMeaningFirstDesc: "Сначала определение, вспомните термин или формулу",
  fcShuffleOption: "Перемешивать карточки каждую сессию",
  fcDeckSummaryTitle: "Сводка колоды",
  fcStartBtn: (c) => `Начать карточки (${c})`,
  fcNeedEntriesHint: "Добавьте хотя бы 1 запись с Понятием и Значением в Заметках.",
  fcPreviewTitle: (shown, total) => `Предпросмотр (${shown}/${total})`,
  fcPreviewEmpty: "Нет карточек для выбранного фильтра.",
  fcFooterHint: "Во время сессии: Space — перевернуть · 1/← (Снова) · 2/→ (Помню).",
  fcDoneHeading: "Сессия завершена!",
  fcDoneSubtitle: (t, s) => `Вы повторили все ${t} карточек по предмету ${s}.`,
  fcRememberedStat: "Запомнено",
  fcMissedStat: "Повторить ещё",
  fcRetryMissedBtn: (c) => `Повторить трудные (${c})`,
  fcRestartBtn: "Начать заново",
  fcBackToSetup: "К настройкам",
  fcExit: "Выход",
  fcProgressText: (left, done, total) => `Осталось ${left} · Помню ${done}/${total}`,
  fcFlipHint: "Нажмите на карточку или Space, чтобы увидеть ответ",
  fcFlipBtn: "Показать ответ (Space)",
  fcAgainBtn: "Снова",
  fcGoodBtn: "Помню",
  fcMeaningHeading: "Значение / Объяснение",
  fcConceptHeading: "Понятие",
  fcExampleHeading: "Пример",

  quizTitle: (s) => `Квиз с выбором ответа — ${s}`,
  quizSubtitle: "Вопросы с вариантами ответов создаются автоматически из ваших заметок.",
  quizReadyBadge: (c) => `Доступно: ${c}`,
  quizStep1Title: "1. Источник заметок",
  quizStep2Title: "2. Количество вопросов",
  quizCountLabel: (val) => (val === "all" ? "Все" : `${val} вопр.`),
  quizSummaryTitle: "Сводка квиза",
  quizQuestionsBadge: (c) => `${c} вопр.`,
  quizStartBtn: (c) => `Начать квиз (${c})`,
  quizNeedEntriesHint: "Нужно минимум 2 записи с Понятием и Значением для вариантов ответа.",
  quizPreviewTitle: (shown, total) => `Примеры записей (${shown}/${total})`,
  quizPreviewEmpty: "Нет подходящих записей.",
  quizFooterHint: "В квизе: клавиши 1–4 — выбор ответа · Enter — проверить / далее.",
  quizDoneHeading: (pct) => `Квиз завершён — ${pct}%`,
  quizDoneSubtitle: (c, t, s) => `Правильных ответов: ${c} из ${t} (${s}).`,
  quizRetryBtn: "Новый квиз",
  quizChangeSettings: "Изменить настройки",
  quizExit: "Выйти",
  quizQuestionProgress: (curr, total) => `Вопрос ${curr} / ${total}`,
  quizPromptHint: "Выберите правильное значение / объяснение:",
  quizCorrectMsg: "Верно!",
  quizWrongMsg: "Неверно",
  quizYourAnswer: "Ваш ответ:",
  quizCorrectAnswer: "Правильный ответ:",
  quizExamplePrefix: "Пример:",
  quizKeyHint: "1–4 — выбор · Enter — далее",
  quizCheckBtn: "Проверить",
  quizNextBtn: "Следующий вопрос",
  quizViewResultsBtn: "Результаты",
  quizQuestionNum: (n) => `№${n}`,

  testTitle: (s) => `Тест на время — ${s}`,
  testSubtitle: "Контрольное тестирование (5–60 мин) с автопроверкой и историей попыток.",
  testStep1Title: "1. Лимит времени",
  testStep2Title: "2. Количество вопросов",
  testStep3Title: (scope) => `3. Охват заметок (${scope})`,
  testAllNotesScope: "Все заметки",
  testSelectedScope: (c) => `Выбрано: ${c}`,
  testUseAllNotes: "Все заметки",
  testMinutesLabel: (m) => `${m} мин`,
  testQuestionsLabel: (c) => `${c} вопр.`,
  testInfoTitle: "Параметры теста",
  testPassBadge: "Зачёт ≥ 70%",
  testDurationLabel: "Время",
  testActualQuestionsLabel: "Вопросов",
  testRule1: "• Автоматическая сдача и проверка при достижении 00:00.",
  testRule2: "• Отмечайте сложные вопросы и переходите свободно по навигатору.",
  testRule3: "• Результаты сохраняются локально в папке tests/.",
  testStartBtn: "Начать тест",
  testNeedEntriesHint: "Нужно минимум 2 записи с Понятием и Значением в Заметках.",
  testHistoryTitle: (c) => `История тестов (${c})`,
  testHistoryEmpty: (s) => `По предмету ${s} пока нет результатов тестов.`,
  testFooterSummary: (m, c) => `Тест на время: ${m} мин · ${c} вопр. · Порог 70%`,
  testResultHeading: (pct, c, t) => `Результат: ${pct}% (${c}/${t})`,
  testPassed: "СДАНО",
  testFailed: "НЕ СДАНО",
  testTimeTaken: (used, lim) => `Затрачено: ${used} / ${lim}:00`,
  testNewBtn: "Пройти новый тест",
  testBackSetup: "К настройкам",
  testQuitConfirm: "Выйти из теста? Текущий прогресс не сохранится.",
  testQuitBtn: "Выйти",
  testAnsweredProgress: (done, t) => `Отвечено ${done} / ${t}`,
  testSubmitBtn: "Сдать тест",
  testFinishSubmitBtn: "Завершить и сдать",
  testSubmitUnansweredConfirm: (rem) =>
    `Осталось вопросов без ответа: ${rem}. Сдать сейчас?`,
  testFlagged: "Отмечено",
  testFlag: "Отметить",
  testPrevBtn: "Назад",
  testNextBtn: "Далее",
  testNavigatorTitle: "Навигатор вопросов",
  testNavAnswered: (c) => `Отвечено (${c})`,
  testNavUnanswered: (c) => `Без ответа (${c})`,
  testNavFlagged: (c) => `Отмечено (${c})`,
  testBlankAnswer: "(Нет ответа)",

  setupWelcome: "Добро пожаловать в NoteMind",
  setupSubtitle:
    "Локальное приложение для структурированных заметок, карточек, квизов и тестов на время.",
  setupSelectHeading: "Выберите корневую папку хранилища",
  setupSelectDesc:
    "Все заметки и результаты тестов хранятся локально в обычных JSON-файлах:",
  setupFeat1Title: "100% Локально",
  setupFeat1Desc: "Без облачной привязки и внешних API",
  setupFeat2Title: "Управление с клавиатуры",
  setupFeat2Desc: "Быстрые таблицы Word, Concept и Formula",
  setupFeat3Title: "Активное повторение",
  setupFeat3Desc: "Карточки, квизы и тесты из ваших заметок",
  setupSeedLabel: "Создать учебные примеры, если выбранная папка пуста",
  setupSeedDesc: "Создаст папки CHN/, ENG/ и DSR/ с примерами для быстрого старта.",
  setupTauriReady: "Файловая система Tauri v2 готова",
  setupBrowserMode: "Режим браузера (localStorage)",
  setupOpening: "Открытие хранилища...",
  setupSelectBtn: "Выбрать или создать папку",
  setupOpenPreviewBtn: "Открыть StudyVault_Root",

  tabOverview: "Обзор",
  ovAllSubjects: "Все предметы",
  ovSummaryPill: (s, n, e) => `${s} предм. · ${n} заметок · ${e} записей`,
  ovKpiEntries: "База знаний",
  ovKpiEntriesSub: (n, s) => `${n} заметок в ${s} предм.`,
  ovKpiReadiness: "Готовность к учёбе",
  ovKpiReadinessSub: (r, tot) => `${r} / ${tot} записей готовы к повторению`,
  ovKpiPractice: "Практика (14 дн.)",
  ovKpiPracticeSub: (streak) => `Серия: ${streak} дн.`,
  ovKpiTestAvg: "Средний балл тестов",
  ovKpiTestAvgSub: (p, tot) => `Сдано ${p} из ${tot} попыток`,
  ovNoTestsYetShort: "Тестов пока нет",
  ovQuickStudyTitle: "Быстрый запуск обучения",
  ovQuickStudySubtitle: "Мгновенный переход к карточкам, викторине или тесту на время.",
  ovTargetSubjectLabel: "Предмет",
  ovOpenFlashcard: "Открыть карточки",
  ovOpenFlashcardDesc: (c) => `Готово карточек: ${c}`,
  ovOpenQuiz: "Открыть викторину",
  ovOpenQuizDesc: (c) => `Вопросы из ${c} записей`,
  ovOpenTest: "Открыть тест",
  ovOpenTestDesc: (c) => `Сохранённых тестов: ${c}`,
  ovActivityChartTitle: "Динамика обучения и повторения (14 дней)",
  ovActivityChartSub: "Редактирование заметок и сессии практики по дням",
  ovLegendNotes: "Заметки",
  ovLegendReview: "Повторение и практика",
  ovActiveDaysBadge: (d) => `${d}/14 активных дн.`,
  ovTestTrendTitle: "Динамика результатов тестов",
  ovTestTrendSub: "Последние оценки (порог сдачи 70%)",
  ovTestTrendEmpty: "Пройдите тест на время, чтобы увидеть график результатов.",
  ovTakeFirstTest: "Начать тест",
  ovPassingLineLabel: "Порог 70%",
  ovSubjectBreakdownTitle: "Прогресс и состав по предметам",
  ovSubjectBreakdownSub: "Распределение меток и заполненность определений",
  ovReadyPctLabel: (pct) => `${pct}% готово`,
  ovAllNotesTitle: "Содержимое всех заметок",
  ovAllNotesSub: (n, e) => `${n} заметок · ${e} записей`,
  ovSearchAllNotesPlaceholder: "Поиск по всем заметкам, понятиям, значениям...",
  ovExpandAll: "Развернуть все",
  ovCollapseAll: "Свернуть все",
  ovOpenNoteLink: "Открыть заметку",
  ovEmptyNoteContent: "В этой заметке пока нет записей. Нажмите, чтобы начать.",
  ovNoNotesFound: "Нет заметок, подходящих под фильтр.",
  ovFooterHint: "Нажмите на название заметки или строку, чтобы перейти к ней напрямую.",
  ovRecentNotesTitle: "Недавние заметки",
  ovRecentNotesSub: "Недавно обновлённые",
  ovNoEntriesShort: "Записей пока нет",
  ovLabelMixTitle: "Состав меток",
};

const zh: Translations = {
  appTagline: "本地优先学习知识库",
  loadingVault: "正在加载 NoteMind 知识库...",
  switchThemeLight: "切换浅色模式",
  switchThemeDark: "切换深色模式",
  languageLabel: "语言",
  collapseSidebar: "收起科目侧边栏",
  expandSidebar: "展开科目侧边栏",
  collapseNotes: "收起笔记列表",
  expandNotes: "展开笔记列表",

  subjectHeader: "科目",
  addSubjectTooltip: "新建科目",
  noSubjectsYet: "暂无科目。",
  addSubjectBtn: "添加科目",
  deleteSubjectConfirm: (folder) => `确定删除科目文件夹“${folder}”及其中所有数据？`,
  deleteSubjectTooltip: (name) => `删除 ${name}`,
  switchVault: "切换",
  createSubjectTitle: "新建科目",
  createSubjectDesc: "在您的知识库中创建独立的科目文件夹。",
  subjectNameLabel: "科目名称",
  subjectNamePlaceholder: "例如：CHN、ENG、DSR...",
  cancel: "取消",
  creating: "创建中...",
  createSubjectSubmit: "创建科目",
  noSubjectHeading: "暂无科目",
  noSubjectDesc: "创建第一个科目，开始结构化笔记、闪卡复习和限时测验。",
  createFirstSubject: "创建第一个科目",

  tabNotes: "笔记",
  tabFlashcard: "闪卡",
  tabQuiz: "测验",
  tabTest: "考试",

  notesHeader: (count) => `笔记 (${count})`,
  newNoteBtn: "新建",
  searchNotesPlaceholder: "搜索笔记...",
  noNotesInSubject: (s) => `${s} 中暂无笔记。`,
  itemsCount: (count) => `${count} 条`,
  deleteNoteTooltip: "删除笔记",
  deleteNoteConfirm: (title, s) => `确定从 ${s} 删除笔记“${title}”？`,
  createNoteTitle: "新建笔记",
  createNoteDesc: "请输入新笔记的名称。",
  noteTitleLabel: "笔记名称",
  noteTitlePlaceholder: "例如：第 1 单元词汇、第 4 讲...",
  createNoteSubmit: "创建笔记",
  untitledNote: "未命名笔记",
  updatedLabel: "更新于",

  emptyNotesHeading: "开始结构化笔记",
  emptyNotesDesc: "按 Tab 切换单元格，Enter 跳至标签栏，按 1/2/3/0 标记并自动保存。",
  createFirstNote: "创建第一篇笔记",
  searchEntriesPlaceholder: "搜索概念、释义...",
  filterAll: "全部",
  colConcept: "概念",
  colMeaning: "释义",
  colPhonetic: "音标",
  colLabel: "标签 (0–3)",
  colDetail: "详情",
  addNoteCellPlaceholder: "添加笔记...",
  noMatchingRows: "没有符合当前筛选条件的条目。",
  showAllRows: "显示全部",
  detailTooltip: "查看并编辑详情（音标、例句...）",
  deleteRowTooltip: "删除此行",
  deleteRowConfirmTitle: "删除条目",
  deleteRowConfirmMessage: (preview) =>
    preview
      ? `确定要删除“${preview}”吗？此操作无法撤销。`
      : "确定要删除此条目吗？此操作无法撤销。",
  deleteConfirmBtn: "删除",
  labelBtnTooltip: "快捷键：0/双击Enter (None)、1 (Word)、2 (Concept)、3 (Formula)",
  detailModalTitleFallback: "条目详情",
  detailLabelHeading: "分类标签",
  detailConceptLabel: "概念",
  detailConceptPlaceholder: "输入概念...",
  detailPhoneticLabel: "音标",
  detailPhoneticPlaceholder: "/音标/（可选）",
  detailMeaningLabel: "释义",
  detailMeaningPlaceholder: "输入释义或详细说明...",
  detailExampleLabel: "例句",
  detailExamplePlaceholder: "输入例句或应用场景...",
  closeAndSave: "完成",

  shortcutsLabel: "快捷键：",
  shortcutNextCell: "下一格",
  shortcutEndRowPrefix: "行尾 →",
  shortcutEndRowSuffix: "（自动保存并换行）",
  shortcutNewLine: "格内换行",
  shortcutLegend: "0/双击Enter: None · 1: Word · 2: Concept · 3: Formula",

  labelNone: "None",
  labelWord: "Word",
  labelConcept: "Concept",
  labelFormula: "Formula",

  sourceSingleNote: "单篇笔记",
  sourceCustomNotes: "自选笔记",
  sourceAllNotes: "全部笔记",
  selectAll: "全选",
  clearSelection: "清空",
  selectedNotesCount: (sel, total) => `已选 ${sel}/${total} 篇笔记`,
  usingAllNotesInfo: (count, s) => `正在使用 ${s} 中的全部 ${count} 篇笔记。`,
  filterByLabel: "按标签筛选：",
  notesCountBadge: (c) => `${c} 篇笔记`,

  fcTitle: (s) => `闪卡复习 — ${s}`,
  fcSubtitle: "直接从 Word、Concept 和 Formula 笔记生成主动回忆翻转卡片。",
  fcCardsBadge: (c) => `${c} 张卡片`,
  fcStep1Title: "1. 选择笔记来源",
  fcStep2Title: "2. 复习选项",
  fcNoNotes: (s) => `${s} 中暂无笔记。`,
  fcDirTermFirst: "概念 → 释义",
  fcDirTermFirstDesc: "先看词汇/公式，翻转核对释义与例句",
  fcDirMeaningFirst: "释义 → 概念",
  fcDirMeaningFirstDesc: "先看定义，回忆对应的术语或公式",
  fcShuffleOption: "每次复习随机打乱卡片顺序",
  fcDeckSummaryTitle: "卡组概览",
  fcStartBtn: (c) => `开始闪卡复习 (${c} 张)`,
  fcNeedEntriesHint: "请先在笔记中至少添加 1 条包含概念和释义的内容。",
  fcPreviewTitle: (shown, total) => `卡片预览 (${shown}/${total})`,
  fcPreviewEmpty: "当前筛选条件下暂无卡片。",
  fcFooterHint: "复习时：Space 翻面 · 1/←（不熟）· 2/→（已掌握）。",
  fcDoneHeading: "闪卡复习完成！",
  fcDoneSubtitle: (t, s) => `您已完成 ${s} 中全部 ${t} 张卡片的复习。`,
  fcRememberedStat: "已掌握",
  fcMissedStat: "待巩固",
  fcRetryMissedBtn: (c) => `重温 ${c} 张未掌握卡片`,
  fcRestartBtn: "重新开始",
  fcBackToSetup: "返回设置",
  fcExit: "退出",
  fcProgressText: (left, done, total) => `剩余 ${left} 张 · 已掌握 ${done}/${total}`,
  fcFlipHint: "点击卡片或按 Space 键查看答案",
  fcFlipBtn: "翻转卡片 (Space)",
  fcAgainBtn: "不熟",
  fcGoodBtn: "已掌握",
  fcMeaningHeading: "释义 / 说明",
  fcConceptHeading: "概念",
  fcExampleHeading: "例句",

  quizTitle: (s) => `选择题练习 — ${s}`,
  quizSubtitle: "直接从您的结构化笔记自动生成多项选择题。",
  quizReadyBadge: (c) => `${c} 条可用`,
  quizStep1Title: "1. 选择笔记来源",
  quizStep2Title: "2. 题目数量",
  quizCountLabel: (val) => (val === "all" ? "全部" : `${val} 题`),
  quizSummaryTitle: "练习概览",
  quizQuestionsBadge: (c) => `${c} 题`,
  quizStartBtn: (c) => `开始练习 (${c} 题)`,
  quizNeedEntriesHint: "请至少添加 2 条包含概念和释义的笔记以生成干扰项。",
  quizPreviewTitle: (shown, total) => `内容预览 (${shown}/${total})`,
  quizPreviewEmpty: "暂无可预览内容。",
  quizFooterHint: "答题时：数字键 1–4 选择选项 · Enter 核对/下一题。",
  quizDoneHeading: (pct) => `练习完成 — ${pct}%`,
  quizDoneSubtitle: (c, t, s) => `在 ${s} 中答对了 ${c} / ${t} 题。`,
  quizRetryBtn: "再练一次",
  quizChangeSettings: "修改设置",
  quizExit: "退出练习",
  quizQuestionProgress: (curr, total) => `第 ${curr} / ${total} 题`,
  quizPromptHint: "请选择对应的释义 / 说明：",
  quizCorrectMsg: "回答正确！",
  quizWrongMsg: "回答有误",
  quizYourAnswer: "你的选择：",
  quizCorrectAnswer: "正确答案：",
  quizExamplePrefix: "例句：",
  quizKeyHint: "1–4 选择 · Enter 继续",
  quizCheckBtn: "核对答案",
  quizNextBtn: "下一题",
  quizViewResultsBtn: "查看结果",
  quizQuestionNum: (n) => `第${n}题`,

  testTitle: (s) => `限时考试 — ${s}`,
  testSubtitle: "5–60 分钟限时测验，自动评分并保存历史记录。",
  testStep1Title: "1. 选择考试时长",
  testStep2Title: "2. 选择题目数量",
  testStep3Title: (scope) => `3. 笔记范围（${scope}）`,
  testAllNotesScope: "全部笔记",
  testSelectedScope: (c) => `已选 ${c} 篇`,
  testUseAllNotes: "使用全部笔记",
  testMinutesLabel: (m) => `${m} 分钟`,
  testQuestionsLabel: (c) => `${c} 题`,
  testInfoTitle: "考试信息",
  testPassBadge: "及格 ≥ 70%",
  testDurationLabel: "考试时长",
  testActualQuestionsLabel: "实际题量",
  testRule1: "• 倒计时归零（00:00）时自动交卷并评分。",
  testRule2: "• 可标记疑难题并通过右侧题号导航自由跳转。",
  testRule3: "• 成绩自动保存在本地 tests/ 文件夹中。",
  testStartBtn: "开始限时考试",
  testNeedEntriesHint: "请先在笔记中至少添加 2 条包含概念和释义的内容。",
  testHistoryTitle: (c) => `近期考试记录 (${c})`,
  testHistoryEmpty: (s) => `${s} 暂无考试记录。`,
  testFooterSummary: (m, c) => `限时考试模式：${m} 分钟 · ${c} 题 · 及格线 70%`,
  testResultHeading: (pct, c, t) => `成绩：${pct}% (${c}/${t})`,
  testPassed: "及格",
  testFailed: "未及格",
  testTimeTaken: (used, lim) => `用时：${used} / ${lim}:00`,
  testNewBtn: "重新考试",
  testBackSetup: "返回设置",
  testQuitConfirm: "确定退出当前考试？本次作答不会被保存。",
  testQuitBtn: "退出",
  testAnsweredProgress: (done, t) => `已答 ${done} / ${t} 题`,
  testSubmitBtn: "交卷",
  testFinishSubmitBtn: "完成并交卷",
  testSubmitUnansweredConfirm: (rem) => `还有 ${rem} 道题未作答，确定立即交卷吗？`,
  testFlagged: "已标记",
  testFlag: "标记",
  testPrevBtn: "上一题",
  testNextBtn: "下一题",
  testNavigatorTitle: "题目导航",
  testNavAnswered: (c) => `已答 (${c})`,
  testNavUnanswered: (c) => `未答 (${c})`,
  testNavFlagged: (c) => `标记 (${c})`,
  testBlankAnswer: "（未作答）",

  setupWelcome: "欢迎使用 NoteMind",
  setupSubtitle: "100% 本地优先的桌面学习工具，集结构化笔记、闪卡、测验与限时考试于一体。",
  setupSelectHeading: "选择您的知识库根目录",
  setupSelectDesc: "所有笔记和考试记录均以本地 JSON 文件形式保存在您的文件夹中：",
  setupFeat1Title: "100% 本地优先",
  setupFeat1Desc: "无需云端锁定或外部 API",
  setupFeat2Title: "键盘高效录入",
  setupFeat2Desc: "快速记录 Word、Concept 与 Formula",
  setupFeat3Title: "主动回忆闭环",
  setupFeat3Desc: "从笔记一键生成闪卡、测验和限时考试",
  setupSeedLabel: "若所选文件夹为空，则生成示例科目",
  setupSeedDesc: "将自动创建 CHN/、ENG/ 和 DSR/ 示例文件夹便于快速体验。",
  setupTauriReady: "Tauri v2 本地文件系统已就绪",
  setupBrowserMode: "浏览器预览模式（localStorage）",
  setupOpening: "正在打开知识库...",
  setupSelectBtn: "选择或创建知识库文件夹",
  setupOpenPreviewBtn: "打开 StudyVault_Root",

  tabOverview: "总览",
  ovAllSubjects: "全部科目",
  ovSummaryPill: (s, n, e) => `${s} 个科目 · ${n} 篇笔记 · ${e} 条记录`,
  ovKpiEntries: "知识库总量",
  ovKpiEntriesSub: (n, s) => `共 ${s} 个科目，${n} 篇笔记`,
  ovKpiReadiness: "复习就绪度",
  ovKpiReadinessSub: (r, tot) => `${r} / ${tot} 条已填写释义可练习`,
  ovKpiPractice: "近14天复习活跃",
  ovKpiPracticeSub: (streak) => `连续学习 ${streak} 天`,
  ovKpiTestAvg: "考试平均分",
  ovKpiTestAvgSub: (p, tot) => `通过 ${p} / ${tot} 次考试`,
  ovNoTestsYetShort: "暂无考试记录",
  ovQuickStudyTitle: "快速开始学习",
  ovQuickStudySubtitle: "一键进入闪卡、测验或限时考试。",
  ovTargetSubjectLabel: "目标科目",
  ovOpenFlashcard: "打开闪卡",
  ovOpenFlashcardDesc: (c) => `${c} 张闪卡可用`,
  ovOpenQuiz: "打开测验",
  ovOpenQuizDesc: (c) => `基于 ${c} 条笔记出题`,
  ovOpenTest: "打开考试",
  ovOpenTestDesc: (c) => `${c} 条考试记录`,
  ovActivityChartTitle: "学习与复习效率趋势（近 14 天）",
  ovActivityChartSub: "每日笔记编辑与闪卡 / 测验 / 考试练习次数对比",
  ovLegendNotes: "笔记记录",
  ovLegendReview: "复习与测验",
  ovActiveDaysBadge: (d) => `${d}/14 活跃天数`,
  ovTestTrendTitle: "限时考试成绩趋势",
  ovTestTrendSub: "近期考试正确率变化（及格线 70%）",
  ovTestTrendEmpty: "完成一次限时考试后，将在此显示成绩曲线。",
  ovTakeFirstTest: "开始考试",
  ovPassingLineLabel: "及格 70%",
  ovSubjectBreakdownTitle: "各科掌握度与标签分布",
  ovSubjectBreakdownSub: "各科词条结构与释义完整率",
  ovReadyPctLabel: (pct) => `就绪 ${pct}%`,
  ovAllNotesTitle: "全部笔记内容",
  ovAllNotesSub: (n, e) => `${n} 篇笔记 · ${e} 条记录`,
  ovSearchAllNotesPlaceholder: "搜索所有笔记标题、概念或释义...",
  ovExpandAll: "全部展开",
  ovCollapseAll: "全部折叠",
  ovOpenNoteLink: "打开笔记",
  ovEmptyNoteContent: "该笔记暂无内容，点击直接进入编辑。",
  ovNoNotesFound: "没有符合当前筛选条件的笔记。",
  ovFooterHint: "点击任意笔记标题或词条即可直接跳转到对应笔记页面。",
  ovRecentNotesTitle: "最近笔记",
  ovRecentNotesSub: "按最近更新排序",
  ovNoEntriesShort: "暂无词条",
  ovLabelMixTitle: "标签占比",
};

export const TRANSLATIONS: Record<AppLanguage, Translations> = { en, ru, zh };

export function getTranslations(lang: AppLanguage): Translations {
  return TRANSLATIONS[lang] ?? en;
}
