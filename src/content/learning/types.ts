/**
 * Tipe paket kurikulum Learning INKARIER.
 *
 * Konten adalah kode yang di-version-control. Tidak ada seeder, tidak ada AI.
 * Kunci jawaban dan pembahasan hanya boleh dikirim setelah pengguna submit.
 */

export const ACTIVITY_TYPES = [
  "choose_best",
  "spot_mistake",
  "build_answer",
  "compare_answers",
  "what_would_you_say",
  "scenario_challenge",
  "independent_practice",
  "reflection"
] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const OBJECTIVE_ACTIVITY_TYPES: readonly ActivityType[] = [
  "choose_best",
  "spot_mistake",
  "build_answer",
  "compare_answers",
  "what_would_you_say",
  "scenario_challenge"
];

export function isObjectiveActivity(type: ActivityType): boolean {
  return OBJECTIVE_ACTIVITY_TYPES.includes(type);
}

/* ------------------------------------------------------------------ */
/* Blok materi                                                         */
/* ------------------------------------------------------------------ */

export type ContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "list"; ordered?: boolean; items: string[] }
  | { type: "callout"; tone: "info" | "tip" | "warning"; title: string; text: string }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "quote"; text: string; source?: string };

export type WorkedExample = {
  /** Pertanyaan atau situasi wawancara. */
  situation: string;
  /** Jawaban kandidat yang ditampilkan apa adanya. */
  answer: string;
  /** Penilaian kualitas jawaban: apa yang bekerja dan apa yang lemah. */
  verdict: "kuat" | "lemah" | "bisa-diperbaiki";
  analysis: string;
};

export type CommonMistake = {
  mistake: string;
  impact: string;
  fix: string;
};

export type Concept = {
  title: string;
  body: string;
};

/* ------------------------------------------------------------------ */
/* Aktivitas                                                           */
/* ------------------------------------------------------------------ */

type ActivityBase = {
  /** Stabil selamanya; dipakai untuk menyimpan attempt pengguna. */
  key: string;
  /** Instruksi kerja untuk pengguna. */
  instruction: string;
  /** Konteks/skenario (opsional). */
  scenario?: string;
  /** Pertanyaan interview yang sedang dilatih (opsional). */
  question?: string;
  /** Wajib dikerjakan sebelum lesson bisa diselesaikan. */
  required: boolean;
};

export type ChoiceOption = {
  id: string;
  text: string;
  /** Pembahasan untuk opsi ini; hanya dikirim setelah submit. */
  feedback: string;
};

export type ScoredOption = {
  id: string;
  text: string;
  /** Konsekuensi/pertanyaan lanjutan; hanya dikirim setelah submit. */
  consequence: string;
  /** 0..100. Hanya dikirim setelah submit. */
  score: number;
  feedback: string;
};

export type ChooseBestActivity = ActivityBase & {
  type: "choose_best";
  maxScore: 100;
  options: ChoiceOption[];
  correctOptionId: string;
};

export type SpotMistakeActivity = ActivityBase & {
  type: "spot_mistake";
  maxScore: 100;
  /** multi-select: pilih semua kesalahan yang ada. */
  options: ChoiceOption[];
  correctOptionIds: string[];
};

export type BuildAnswerActivity = ActivityBase & {
  type: "build_answer";
  maxScore: 100;
  parts: { id: string; text: string }[];
  /** Urutan id yang benar. */
  correctOrder: string[];
  explanation: string;
};

export type CompareAnswersActivity = ActivityBase & {
  type: "compare_answers";
  maxScore: 100;
  answers: { id: string; text: string; analysis: string }[];
  betterOptionId: string;
  criteria: string[];
  explanation: string;
};

export type WhatWouldYouSayActivity = ActivityBase & {
  type: "what_would_you_say";
  maxScore: 100;
  options: ScoredOption[];
  /** Pembahasan umum yang selalu tampil setelah submit. */
  explanation: string;
};

export type ScenarioChallengeActivity = ActivityBase & {
  type: "scenario_challenge";
  maxScore: 100;
  options: ScoredOption[];
  explanation: string;
};

export type RubricCriterion = {
  criterion: string;
  guidance: string;
};

export type IndependentPracticeActivity = ActivityBase & {
  type: "independent_practice";
  /** Panduan penyusunan yang selalu terlihat (bukan jawaban). */
  guide: string[];
  /** Checklist penilaian mandiri. */
  rubric: RubricCriterion[];
  /** Jumlah karakter minimal agar jawaban dianggap dikerjakan. */
  minChars: number;
  /** Contoh jawaban yang ditampilkan setelah pengguna submit. */
  modelAnswer: string;
};

export type ReflectionActivity = ActivityBase & {
  type: "reflection";
  /** Pertanyaan refleksi; pengguna menjawab semuanya. */
  questions: { key: string; text: string }[];
  minChars: number;
};

export type Activity =
  | ChooseBestActivity
  | SpotMistakeActivity
  | BuildAnswerActivity
  | CompareAnswersActivity
  | WhatWouldYouSayActivity
  | ScenarioChallengeActivity
  | IndependentPracticeActivity
  | ReflectionActivity;

/* ------------------------------------------------------------------ */
/* Lesson & dunia                                                      */
/* ------------------------------------------------------------------ */

export type LessonContent = {
  /** Stabil selamanya, mis. "w01-apa-yang-dinilai". */
  key: string;
  worldKey: string;
  order: number;
  /** Versi materi; naikkan saat isi lesson berubah bermakna. */
  version: number;
  title: string;
  summary: string;
  estimatedMinutes: number;
  /** Kemampuan spesifik yang dikuasai setelah lesson. */
  objectives: string[];
  /** Materi utama terstruktur. */
  materi: ContentBlock[];
  /** Konsep/prinsip/kerangka berpikir kunci. */
  concepts: Concept[];
  examples: WorkedExample[];
  commonMistakes: CommonMistake[];
  activities: Activity[];
  summaryPoints: string[];
  /** Tantangan/refleksi penerapan di wawancara nyata. */
  application: { challenge: string; reflection: string };
};

export type WorldContent = {
  key: string;
  order: number;
  title: string;
  subtitle: string;
  description: string;
  objective: string;
  estimatedMinutes: number;
  /** Warna aksen (hex) untuk identitas visual dunia. */
  accent: string;
  /** Kunci ikon yang dipetakan FE ke aset yang tersedia. */
  icon: string;
  /** Label singkat kategori, mis. "Dasar". */
  stage: string;
};
