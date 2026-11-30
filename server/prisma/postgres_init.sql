-- =============================================================================
-- AWD INT222 Unit V: PostgreSQL Schema DDL & Relational CRUD Reference Script
-- Platform: AquaQuest / AquaFlow Groundwater Conservation Educational Game
-- Execute with: psql -U postgres -d aquaflow -f server/prisma/postgres_init.sql
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Core Relational Tables
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'STUDENT' CHECK (role IN ('STUDENT', 'TEACHER', 'ADMIN')),
  avatar VARCHAR(60) NOT NULL DEFAULT 'water-droplet',
  water_conservation_score INTEGER NOT NULL DEFAULT 50,
  total_xp INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  guardian_coins INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  preferred_basin VARCHAR(120) NOT NULL DEFAULT 'Sunderpur Alluvial Basin',
  district VARCHAR(80) NOT NULL DEFAULT 'Pune',
  daily_goal_liters INTEGER NOT NULL DEFAULT 135 CHECK (daily_goal_liters BETWEEN 20 AND 1000),
  sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  bio TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash VARCHAR(128) UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS xp_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  source_type VARCHAR(40) NOT NULL,
  source_id VARCHAR(120) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, source_type, source_id)
);

CREATE TABLE IF NOT EXISTS challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(60) UNIQUE NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  challenge_type VARCHAR(20) NOT NULL DEFAULT 'DAILY' CHECK (challenge_type IN ('DAILY', 'WEEKLY')),
  xp_reward INTEGER NOT NULL DEFAULT 150,
  criteria_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  start_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  end_date TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS challenge_participations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, challenge_id)
);

CREATE TABLE IF NOT EXISTS classrooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  code VARCHAR(16) UNIQUE NOT NULL,
  description TEXT,
  teacher_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode VARCHAR(24) NOT NULL DEFAULT 'SANDBOX',
  scenario_id VARCHAR(80),
  season VARCHAR(24) NOT NULL DEFAULT 'MONSOON',
  current_turn INTEGER NOT NULL DEFAULT 1,
  max_turns INTEGER NOT NULL DEFAULT 12,
  initial_water_table DOUBLE PRECISION NOT NULL DEFAULT 18.5,
  current_water_table DOUBLE PRECISION NOT NULL DEFAULT 18.5,
  annual_extraction DOUBLE PRECISION NOT NULL DEFAULT 120.0,
  annual_recharge DOUBLE PRECISION NOT NULL DEFAULT 140.0,
  stage_of_extraction DOUBLE PRECISION NOT NULL DEFAULT 85.7,
  water_quality_tds DOUBLE PRECISION NOT NULL DEFAULT 450.0,
  citizen_happiness DOUBLE PRECISION NOT NULL DEFAULT 75.0,
  food_security_index DOUBLE PRECISION NOT NULL DEFAULT 80.0,
  budget DOUBLE PRECISION NOT NULL DEFAULT 50000.0,
  sustainability_score DOUBLE PRECISION NOT NULL DEFAULT 65.0,
  status VARCHAR(32) NOT NULL DEFAULT 'IN_PROGRESS',
  decisions_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  aquifer_state JSONB NOT NULL DEFAULT '{}'::jsonb,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS simulation_turns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
  turn_number INTEGER NOT NULL CHECK (turn_number >= 1),
  season VARCHAR(24) NOT NULL,
  policies_enacted JSONB NOT NULL DEFAULT '[]'::jsonb,
  water_table_mbgl DOUBLE PRECISION NOT NULL,
  stage_of_extraction DOUBLE PRECISION NOT NULL,
  water_quality_tds DOUBLE PRECISION NOT NULL,
  sustainability_score DOUBLE PRECISION NOT NULL,
  budget_remaining DOUBLE PRECISION NOT NULL,
  narrative TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(session_id, turn_number)
);

CREATE TABLE IF NOT EXISTS drop_by_drop_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  level_number INTEGER NOT NULL CHECK (level_number BETWEEN 1 AND 10),
  level_name VARCHAR(80) NOT NULL,
  best_stars INTEGER NOT NULL DEFAULT 1 CHECK (best_stars BETWEEN 1 AND 3),
  best_drops_saved INTEGER NOT NULL DEFAULT 0,
  toxic_purified INTEGER NOT NULL DEFAULT 0,
  completions_count INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, level_number)
);

CREATE TABLE IF NOT EXISTS classroom_students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  classroom_id UUID NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(classroom_id, student_id)
);

CREATE TABLE IF NOT EXISTS classroom_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  classroom_id UUID NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  scenario_id VARCHAR(80) NOT NULL,
  target_sustainability_score INTEGER NOT NULL DEFAULT 80,
  max_budget DOUBLE PRECISION NOT NULL DEFAULT 50000,
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(160) NOT NULL,
  topic VARCHAR(40) NOT NULL,
  difficulty VARCHAR(24) NOT NULL DEFAULT 'BEGINNER',
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_option_index INTEGER NOT NULL,
  explanation TEXT NOT NULL,
  practical_tip TEXT NOT NULL,
  xp_reward INTEGER NOT NULL DEFAULT 25
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  answers JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(60) UNIQUE NOT NULL,
  title VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  badge_icon VARCHAR(60) NOT NULL,
  xp_reward INTEGER NOT NULL DEFAULT 50,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS conservation_pledges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(32) NOT NULL,
  reflection TEXT NOT NULL,
  estimated_liters_year INTEGER NOT NULL DEFAULT 1000,
  status VARCHAR(24) NOT NULL DEFAULT 'SELF_REPORTED',
  verified_by_id UUID REFERENCES users(id) ON DELETE SET NULL,
  verification_note TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS knowledge_discoveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_code VARCHAR(64) NOT NULL,
  source_type VARCHAR(32) NOT NULL DEFAULT 'MISSION',
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, card_code)
);

CREATE TABLE IF NOT EXISTS detective_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  case_id VARCHAR(64) NOT NULL,
  diagnosed_source VARCHAR(80) NOT NULL,
  remediation VARCHAR(80) NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  score INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(32) NOT NULL DEFAULT 'INFO',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(80) NOT NULL,
  details TEXT NOT NULL,
  ip_address VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sanctuary_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode VARCHAR(20) NOT NULL DEFAULT 'CAMPAIGN' CHECK (mode IN ('CAMPAIGN', 'ZEN')),
  score INTEGER NOT NULL CHECK (score >= 0),
  waves_cleared INTEGER NOT NULL DEFAULT 1,
  aquifer_health INTEGER NOT NULL DEFAULT 100 CHECK (aquifer_health BETWEEN 0 AND 100),
  peak_combo INTEGER NOT NULL DEFAULT 1,
  liters_equivalent INTEGER NOT NULL DEFAULT 0,
  sanctuary_awakened BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS learning_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  phase VARCHAR(10) NOT NULL CHECK (phase IN ('PRE', 'POST')),
  knowledge_score DOUBLE PRECISION NOT NULL DEFAULT 0,
  application_score DOUBLE PRECISION NOT NULL DEFAULT 0,
  decision_score DOUBLE PRECISION NOT NULL DEFAULT 0,
  awareness_score DOUBLE PRECISION NOT NULL DEFAULT 0,
  overall_score DOUBLE PRECISION NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_refresh_user ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_xp_user_date ON xp_transactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON game_sessions(user_id, status);
CREATE INDEX IF NOT EXISTS idx_sim_turns_session ON simulation_turns(session_id, turn_number);
CREATE INDEX IF NOT EXISTS idx_sanctuary_score ON sanctuary_runs(score DESC);
CREATE INDEX IF NOT EXISTS idx_assessments_user ON learning_assessments(user_id, phase);

-- 2. Reference Analytical View: Classroom Leaderboard & Learning Gain
CREATE OR REPLACE VIEW vw_student_impact_summary AS
SELECT
  u.id AS user_id,
  u.full_name,
  u.water_conservation_score,
  u.total_xp,
  COALESCE(AVG(gs.sustainability_score), 0) AS avg_sustainability,
  MAX(CASE WHEN la.phase = 'PRE' THEN la.overall_score END) AS pre_assessment_score,
  MAX(CASE WHEN la.phase = 'POST' THEN la.overall_score END) AS post_assessment_score
FROM users u
LEFT JOIN game_sessions gs ON gs.user_id = u.id
LEFT JOIN learning_assessments la ON la.user_id = u.id
WHERE u.role = 'STUDENT'
GROUP BY u.id, u.full_name, u.water_conservation_score, u.total_xp;

-- 3. Sample CRUD Operations (Unit V Practical Demonstration)
-- INSERT INTO classrooms (name, code, description, teacher_id) VALUES (...);
-- SELECT * FROM vw_student_impact_summary ORDER BY water_conservation_score DESC LIMIT 20;
-- UPDATE game_sessions SET current_water_table = 17.8, status = 'WON' WHERE id = '...';
-- DELETE FROM classrooms WHERE code = 'OLD123';
