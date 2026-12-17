-- Schema SQL untuk Neon PostgreSQL (otomatis dibuat/dimigrasi non-destruktif saat app berjalan).

CREATE TABLE IF NOT EXISTS programs (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(64) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  description TEXT DEFAULT '',
  color VARCHAR(16) DEFAULT '#10B981',
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  siakad_program_id TEXT NULL,
  siakad_program_name TEXT DEFAULT '',
  akbarnas_bulan SMALLINT NULL CHECK (akbarnas_bulan IN (1, 2)),
  enable_roblox BOOLEAN NOT NULL DEFAULT TRUE,
  enable_web BOOLEAN NOT NULL DEFAULT TRUE,
  web_game_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chapters (
  id SERIAL PRIMARY KEY,
  program_id INT REFERENCES programs(id) ON DELETE CASCADE,
  chapter_number INT NOT NULL DEFAULT 1,
  category VARCHAR(24) NOT NULL DEFAULT 'mufrodat' CHECK (category IN ('mufrodat', 'tabirot', 'uslub')),
  slug VARCHAR(64) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  description TEXT DEFAULT '',
  color VARCHAR(16) DEFAULT '#10B981',
  sort_order INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vocabularies (
  id SERIAL PRIMARY KEY,
  chapter_id INT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  arabic TEXT NOT NULL,
  latin TEXT DEFAULT '',
  meaning TEXT NOT NULL,
  tip TEXT DEFAULT '',
  sub_group VARCHAR(64) DEFAULT 'Umum',
  context TEXT NOT NULL DEFAULT '',
  pattern TEXT NOT NULL DEFAULT '',
  blank TEXT NOT NULL DEFAULT '',
  explanation TEXT NOT NULL DEFAULT '',
  alternatives JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cms_sso_consumed_tokens (
  jti TEXT PRIMARY KEY,
  consumed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS custom_sessions (
  id SERIAL PRIMARY KEY,
  code VARCHAR(16) UNIQUE NOT NULL,
  title VARCHAR(120) NOT NULL,
  program_id INT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  chapter_from INT NOT NULL DEFAULT 1,
  chapter_to INT NOT NULL DEFAULT 1,
  difficulty_preset VARCHAR(32) DEFAULT 'sedang',
  correct_tiles_per_round INT DEFAULT 4,
  choices_per_round INT DEFAULT 4,
  round_time_seconds DOUBLE PRECISION DEFAULT 8.0,
  time_decay_per_round DOUBLE PRECISION DEFAULT 0.3,
  min_round_time_seconds DOUBLE PRECISION DEFAULT 5.0,
  max_rounds INT DEFAULT 10,
  intermission_seconds INT DEFAULT 8,
  question_mode VARCHAR(32) DEFAULT 'auto',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_settings (
  id INT PRIMARY KEY DEFAULT 1,
  difficulty_preset VARCHAR(32) DEFAULT 'sedang',
  correct_tiles_per_round INT DEFAULT 4,
  choices_per_round INT DEFAULT 4,
  round_time_seconds DOUBLE PRECISION DEFAULT 8.0,
  time_decay_per_round DOUBLE PRECISION DEFAULT 0.3,
  min_round_time_seconds DOUBLE PRECISION DEFAULT 4.5,
  max_rounds INT DEFAULT 10,
  intermission_seconds INT DEFAULT 8,
  question_mode VARCHAR(32) DEFAULT 'auto',
  show_latin_hint BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS player_stats (
  roblox_user_id BIGINT PRIMARY KEY,
  username VARCHAR(64) NOT NULL,
  display_name VARCHAR(80) NOT NULL,
  rank_points INT DEFAULT 0,
  rank_title VARCHAR(48) DEFAULT 'Mubtadi''',
  dinar INT DEFAULT 0,
  total_correct INT DEFAULT 0,
  best_streak INT DEFAULT 0,
  wins INT DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS program_player_stats (
  program_id INT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  roblox_user_id BIGINT NOT NULL,
  username VARCHAR(64) NOT NULL,
  display_name VARCHAR(80) NOT NULL,
  rank_points INT DEFAULT 0,
  rank_title VARCHAR(48) DEFAULT 'Mubtadi''',
  total_correct INT DEFAULT 0,
  best_streak INT DEFAULT 0,
  wins INT DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (program_id, roblox_user_id)
);

-- ==================== MODUL KHUSUS WEB MUFRODATUNA (PER PROGRAM) ====================

CREATE TABLE IF NOT EXISTS web_qiroah_texts (
  id SERIAL PRIMARY KEY,
  program_id INT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  judul TEXT NOT NULL,
  teks TEXT NOT NULL,
  bab TEXT NOT NULL DEFAULT 'Materi',
  urutan INT NOT NULL DEFAULT 0,
  versi INT NOT NULL DEFAULT 1,
  spans JSONB NOT NULL DEFAULT '[]'::jsonb,
  relations JSONB NOT NULL DEFAULT '[]'::jsonb,
  reading_revision INT NOT NULL DEFAULT 0,
  reading_source_version INT NOT NULL DEFAULT 0,
  reading_targets JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS web_nadzom_chapters (
  id TEXT PRIMARY KEY,
  program_id INT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  position INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS web_nadzom_verses (
  id TEXT PRIMARY KEY,
  chapter_id TEXT NOT NULL REFERENCES web_nadzom_chapters(id) ON DELETE CASCADE,
  number INT NOT NULL,
  arabic TEXT NOT NULL,
  translation TEXT NOT NULL DEFAULT '',
  lines JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS web_shorof_chapters (
  id TEXT PRIMARY KEY,
  program_id INT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  number INT NOT NULL,
  title TEXT NOT NULL,
  pattern TEXT NOT NULL DEFAULT '',
  representative TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT '',
  shighat JSONB NOT NULL DEFAULT '[]'::jsonb,
  column_headers JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS web_shorof_mauzuns (
  id TEXT PRIMARY KEY,
  chapter_id TEXT NOT NULL REFERENCES web_shorof_chapters(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  base TEXT NOT NULL DEFAULT '',
  forms JSONB NOT NULL DEFAULT '{}'::jsonb,
  position INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS web_ilal_groups (
  id TEXT PRIMARY KEY,
  program_id INT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  range TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  position INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS web_ilal_rules (
  id SERIAL PRIMARY KEY,
  program_id INT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  rule_number INT NOT NULL,
  group_id TEXT NOT NULL REFERENCES web_ilal_groups(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  condition TEXT NOT NULL DEFAULT '',
  change TEXT NOT NULL DEFAULT '',
  outcome TEXT NOT NULL DEFAULT '',
  process JSONB NOT NULL DEFAULT '[]'::jsonb,
  diagram JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_pages JSONB NOT NULL DEFAULT '[]'::jsonb,
  simulation JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS web_kalam_themes (
  id SERIAL PRIMARY KEY,
  program_id INT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  title_arab TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  role_ai TEXT NOT NULL DEFAULT '',
  role_santri TEXT NOT NULL DEFAULT '',
  level VARCHAR(24) NOT NULL DEFAULT 'pemula',
  target_vocab TEXT NOT NULL DEFAULT '',
  custom_instruction TEXT NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
