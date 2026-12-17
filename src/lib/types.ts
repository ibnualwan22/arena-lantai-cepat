export type QuestionMode = "auto" | "id_to_ar_hint" | "ar_to_id" | "id_to_ar_hard";
export type DifficultyPreset = "mudah" | "sedang" | "sulit" | "custom";

export type ChapterCategory = "mufrodat" | "tabirot" | "uslub";
export type WebGameCategory =
  | "mufrodat"
  | "tabirot"
  | "uslub"
  | "qiroah"
  | "kalam"
  | "nadzom"
  | "shorof"
  | "ilal";

export interface WebGameCategoryConfig {
  enabled: boolean;
  modes: string[];
}

export type WebGameConfig = Record<WebGameCategory, WebGameCategoryConfig>;

export const WEB_GAME_META: Record<
  WebGameCategory,
  {
    label: string;
    subtitle: string;
    modes: { id: string; label: string; description: string }[];
  }
> = {
  mufrodat: {
    label: "Mufrodat",
    subtitle: "Kosakata (Shared dengan Roblox)",
    modes: [
      { id: "choice", label: "Pilih Makna", description: "Pilih arti kata Arab" },
      { id: "pairs", label: "Temukan Pasangan", description: "Pasangkan 4 kata Arab & artinya" },
      { id: "listen", label: "Dengar & Temukan", description: "Dengarkan audio lalu pilih arti" },
      { id: "arrange", label: "Susun Kata", description: "Susun potongan huruf/kata Arab" },
    ],
  },
  tabirot: {
    label: "Ta’birot",
    subtitle: "Ungkapan Harian (Shared dengan Roblox)",
    modes: [
      { id: "choice", label: "Pilih Makna", description: "Pilih arti ungkapan Arab" },
      { id: "listen", label: "Dengar & Temukan", description: "Dengarkan ungkapan lalu pilih arti" },
      { id: "arrange", label: "Susun Kata", description: "Susun potongan kata ungkapan" },
      { id: "dialogue", label: "Sambung Percakapan", description: "Pilih ungkapan sesuai konteks situasi" },
    ],
  },
  uslub: {
    label: "Uslub",
    subtitle: "Pola Kalimat (Khusus Web)",
    modes: [
      { id: "choice", label: "Pilih Makna", description: "Pilih arti pola kalimat" },
      { id: "arrange", label: "Susun Kata", description: "Susun kalimat dari potongan kata" },
      { id: "cloze", label: "Lengkapi Pola", description: "Isi bagian ___ yang hilang" },
    ],
  },
  qiroah: {
    label: "Qiroah",
    subtitle: "Analisis Bacaan Kitab & Al-Qur’an",
    modes: [
      { id: "quran", label: "Analisa Al-Qur’an", description: "Kenali jenis kata, akar, dan bentuk ayat" },
      { id: "tasykil", label: "Tasykil I‘rob", description: "Tebak harakat akhir kata gundul + audio" },
      { id: "explore", label: "Eksplorasi Kata", description: "Ketuk kata untuk lihat shigot & i‘rob" },
      { id: "bedah", label: "Bedah Kalimat", description: "Telusuri kedudukan kata langkah demi langkah" },
      { id: "detective", label: "Detektif Analisis", description: "Temukan analisis yang keliru" },
      { id: "reading", label: "Qiroah AI (Membaca Suara)", description: "Baca teks gundul, tutor AI koreksi harakat langsung" },
    ],
  },
  kalam: {
    label: "Kalam",
    subtitle: "Muhadatsah & Latihan Bicara Tutor AI",
    modes: [
      { id: "tema", label: "Roleplay Bertema", description: "Dialog bahasa Arab sesuai tema program dari CMS" },
      { id: "bebas", label: "Obrolan Bebas", description: "Muhadatsah bebas bahasa Arab dengan koreksi ringan" },
      { id: "koreksi", label: "Mode Koreksi", description: "Terjemah lisan & dialog dengan koreksi bahasa Indonesia" },
    ],
  },
  nadzom: {
    label: "Nadzom",
    subtitle: "Hafalan Bait Nadzom",
    modes: [
      { id: "lanjutkan", label: "Lanjutkan Nadzom", description: "Lengkapi baris kedua dari bait nadzom" },
    ],
  },
  shorof: {
    label: "Shorof",
    subtitle: "Tasrif Istilahi",
    modes: [
      { id: "tabel", label: "Lengkapi Tabel", description: "Isi shighat yang hilang pada tabel tasrif" },
    ],
  },
  ilal: {
    label: "Ilal",
    subtitle: "Kaidah & Langkah I‘lal",
    modes: [
      { id: "langkah", label: "Urutkan Langkah", description: "Susun langkah i‘lal dari asal ke hasil akhir" },
    ],
  },
};

export function createDefaultWebGameConfig(): WebGameConfig {
  return {
    mufrodat: { enabled: true, modes: ["choice", "pairs", "listen", "arrange"] },
    tabirot: { enabled: true, modes: ["choice", "listen", "arrange", "dialogue"] },
    uslub: { enabled: false, modes: ["choice", "arrange", "cloze"] },
    qiroah: { enabled: false, modes: ["quran", "tasykil", "explore", "bedah", "detective", "reading"] },
    kalam: { enabled: false, modes: ["tema", "bebas", "koreksi"] },
    nadzom: { enabled: false, modes: ["lanjutkan"] },
    shorof: { enabled: false, modes: ["tabel"] },
    ilal: { enabled: false, modes: ["langkah"] },
  };
}

export function normalizeWebGameConfig(raw: unknown): WebGameConfig {
  const base = createDefaultWebGameConfig();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const obj = raw as Record<string, unknown>;
  for (const cat of Object.keys(WEB_GAME_META) as WebGameCategory[]) {
    const entry = obj[cat];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const e = entry as Record<string, unknown>;
    const allowedModes = new Set(WEB_GAME_META[cat].modes.map((m) => m.id));
    const modes = Array.isArray(e.modes)
      ? e.modes.map(String).filter((m) => allowedModes.has(m))
      : base[cat].modes;
    base[cat] = {
      enabled: typeof e.enabled === "boolean" ? e.enabled : base[cat].enabled,
      modes: modes.length > 0 ? [...new Set(modes)] : base[cat].modes,
    };
  }
  return base;
}

export interface SiakadProgram {
  id: string;
  nama_indo: string;
  nama_arab: string;
  kategori: string;
  durasiBulan: number;
  isAkbarnas: boolean;
}

export interface CmsAdminSession {
  userId: string;
  username: string;
  nama: string;
  role: "ADMIN";
  exp: number;
}

export interface Program {
  id: number;
  slug: string;
  name: string;
  description: string;
  color: string;
  sort_order: number;
  is_active: boolean;
  siakad_program_id: string | null;
  siakad_program_name: string;
  akbarnas_bulan: 1 | 2 | null;
  enable_roblox: boolean;
  enable_web: boolean;
  web_game_config: WebGameConfig;
  chapter_count?: number;
  vocab_count?: number;
}

export interface Chapter {
  id: number;
  program_id: number;
  chapter_number: number;
  category: ChapterCategory;
  slug: string;
  name: string;
  description: string;
  color: string;
  sort_order: number;
  is_active: boolean;
  vocab_count?: number;
}

export interface Vocabulary {
  id: number;
  chapter_id: number;
  arabic: string;
  latin: string;
  meaning: string;
  tip: string;
  sub_group: string;
  context: string;
  pattern: string;
  blank: string;
  explanation: string;
  alternatives: string[];
  is_active: boolean;
}

export interface CustomSession {
  id: number;
  code: string;
  title: string;
  program_id: number;
  program_name?: string;
  program_slug?: string;
  program_color?: string;
  chapter_from: number;
  chapter_to: number;
  difficulty_preset: DifficultyPreset;
  correct_tiles_per_round: number;
  choices_per_round: number;
  round_time_seconds: number;
  time_decay_per_round: number;
  min_round_time_seconds: number;
  max_rounds: number;
  intermission_seconds: number;
  question_mode: QuestionMode;
  is_active: boolean;
  vocab_count?: number;
  created_at?: string;
}

export interface GameSettings {
  id: number;
  difficulty_preset: DifficultyPreset;
  correct_tiles_per_round: number;
  choices_per_round: number;
  round_time_seconds: number;
  time_decay_per_round: number;
  min_round_time_seconds: number;
  max_rounds: number;
  intermission_seconds: number;
  question_mode: QuestionMode;
  show_latin_hint: boolean;
  updated_at?: string;
}

export interface PlayerStat {
  roblox_user_id: number;
  username: string;
  display_name: string;
  rank_points: number;
  rank_title: string;
  dinar: number;
  total_correct: number;
  best_streak: number;
  wins: number;
  updated_at?: string;
}

export interface ProgramLeaderboard {
  programId: number;
  programSlug: string;
  programName: string;
  color: string;
  entries: PlayerStat[];
}

// ==================== WEB SPECIAL MODULES (PER PROGRAM) ====================
export interface WebQiroahNote {
  id?: number;
  urutan: number;
  judul: string;
  isi: string;
}

export interface WebQiroahSpan {
  id?: number;
  start: number;
  end: number;
  jenis: "shigot" | "kalimat" | "irob" | "tanda_irob";
  nilai: string;
  catatan: string;
  detektif_salah: string;
  detektif_koreksi: string;
  notes: WebQiroahNote[];
}

export interface WebQiroahRelation {
  id?: number;
  jenis: string;
  dari: string;
  ke: string;
  label: string;
  catatan: string;
}

export interface WebQiroahReadingTarget {
  start: number;
  end: number;
  expected: "a" | "i" | "u";
  note: string;
  position: number;
}

export interface WebQiroahText {
  id: number;
  program_id: number;
  judul: string;
  teks: string;
  bab: string;
  urutan: number;
  versi: number;
  spans: WebQiroahSpan[];
  relations: WebQiroahRelation[];
  reading_revision: number;
  reading_source_version: number;
  reading_targets: WebQiroahReadingTarget[];
}

export interface WebNadzomVerse {
  id: string;
  chapter_id: string;
  number: number;
  arabic: string;
  translation: string;
  lines: string[];
}

export interface WebNadzomChapter {
  id: string;
  program_id: number;
  title: string;
  position: number;
  verses: WebNadzomVerse[];
}

export interface WebShorofMauzun {
  id: string;
  chapter_id: string;
  title: string;
  base: string;
  forms: Record<string, string>;
  position: number;
}

export interface WebShorofChapter {
  id: string;
  program_id: number;
  number: number;
  title: string;
  pattern: string;
  representative: string;
  source: string;
  shighat: string[];
  columnHeaders: string[];
  mauzuns: WebShorofMauzun[];
}

export interface WebIlalGroup {
  id: string;
  program_id: number;
  title: string;
  range: string;
  description: string;
  position: number;
}

export interface WebIlalRule {
  id: number;
  program_id: number;
  rule_number: number;
  group_id: string;
  title: string;
  summary: string;
  condition: string;
  change: string;
  outcome: string;
  process: string[];
  diagram: Record<string, unknown>;
  notes: string[];
  sourcePages: number[];
  simulation: Record<string, unknown>;
}

export type KalamLevel = "pemula" | "menengah" | "lanjutan";

export interface WebKalamTheme {
  id: number;
  program_id: number;
  title: string;
  title_arab: string;
  description: string;
  role_ai: string;
  role_santri: string;
  level: KalamLevel;
  target_vocab: string;
  custom_instruction: string;
  sort_order: number;
  is_active: boolean;
}

export const DIFFICULTY_PRESETS: Record<
  Exclude<DifficultyPreset, "custom">,
  {
    label: string;
    description: string;
    correct_tiles_per_round: number;
    choices_per_round: number;
    round_time_seconds: number;
    time_decay_per_round: number;
    min_round_time_seconds: number;
    question_mode: QuestionMode;
    show_latin_hint: boolean;
  }
> = {
  mudah: {
    label: "Mudah (Pemula)",
    description: "6 kotak benar dari 16 kotak, 3 pilihan jawaban, waktu 10 detik, Arab → Arti.",
    correct_tiles_per_round: 6,
    choices_per_round: 3,
    round_time_seconds: 10.0,
    time_decay_per_round: 0.2,
    min_round_time_seconds: 6.5,
    question_mode: "ar_to_id",
    show_latin_hint: false,
  },
  sedang: {
    label: "Sedang (Standar)",
    description: "4 kotak benar dari 16 kotak, 4 pilihan jawaban, waktu 8 detik, campuran Arab ↔ Arti.",
    correct_tiles_per_round: 4,
    choices_per_round: 4,
    round_time_seconds: 8.0,
    time_decay_per_round: 0.3,
    min_round_time_seconds: 5.0,
    question_mode: "auto",
    show_latin_hint: false,
  },
  sulit: {
    label: "Sulit (Tantangan)",
    description: "Hanya 2 kotak benar dari 16 kotak! 4 pilihan, waktu 6 detik, Arti → Arab.",
    correct_tiles_per_round: 2,
    choices_per_round: 4,
    round_time_seconds: 6.0,
    time_decay_per_round: 0.25,
    min_round_time_seconds: 4.0,
    question_mode: "id_to_ar_hard",
    show_latin_hint: false,
  },
};
