-- ============================================================
-- MIGRATION 007 — v1.1 COMPLETE SCHEMA
-- Adds all missing tables and columns discovered during Phase 1b-1d
-- Safe to run — uses IF NOT EXISTS and ON CONFLICT throughout
-- ============================================================

-- ── Fix 005 error: site_config has no is_public column ────────────────────
INSERT INTO site_config (key, value, description) VALUES
  ('foundry_enabled', 'false', 'Enable Foundry missions feature')
ON CONFLICT (key) DO NOTHING;

-- ── realm_members (missing entirely) ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS realm_members (
  id         BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  realm_id   INT          NOT NULL REFERENCES realms(realm_id) ON DELETE CASCADE,
  user_id    BIGINT       NOT NULL REFERENCES users(user_id)   ON DELETE CASCADE,
  status     VARCHAR(20)  DEFAULT 'active'
               CHECK (status IN ('active','pending','banned')),
  role       VARCHAR(20)  DEFAULT 'member'
               CHECK (role IN ('member','moderator','lead')),
  joined_at  TIMESTAMPTZ  DEFAULT NOW(),
  UNIQUE (realm_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_realm_members_realm ON realm_members(realm_id, status);
CREATE INDEX IF NOT EXISTS idx_realm_members_user  ON realm_members(user_id);

-- ── faqtor_votes (missing entirely) ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS faqtor_votes (
  vote_id     BIGINT   PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  question_id BIGINT   REFERENCES faqtor_questions(question_id) ON DELETE CASCADE,
  answer_id   BIGINT   REFERENCES faqtor_answers(answer_id)     ON DELETE CASCADE,
  user_id     BIGINT   NOT NULL REFERENCES users(user_id)       ON DELETE CASCADE,
  is_upvote   BOOLEAN  DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (question_id, user_id),
  CHECK (
    (question_id IS NOT NULL AND answer_id IS NULL) OR
    (question_id IS NULL     AND answer_id IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS idx_faqtor_votes_question ON faqtor_votes(question_id);
CREATE INDEX IF NOT EXISTS idx_faqtor_votes_answer   ON faqtor_votes(answer_id);

-- ── faqtor_questions: add is_closed if not present ────────────────────────
ALTER TABLE faqtor_questions
  ADD COLUMN IF NOT EXISTS is_closed  BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS tags       TEXT;

-- ── launchpad_listings: add columns routes expect ─────────────────────────
ALTER TABLE launchpad_listings
  ADD COLUMN IF NOT EXISTS mode              VARCHAR(30) DEFAULT 'online',
  ADD COLUMN IF NOT EXISTS max_seats         INT,
  ADD COLUMN IF NOT EXISTS seats_taken       INT         DEFAULT 0,
  ADD COLUMN IF NOT EXISTS application_deadline TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS has_assessment    BOOLEAN     DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_certificate   BOOLEAN     DEFAULT true,
  ADD COLUMN IF NOT EXISTS is_published      BOOLEAN     DEFAULT false,
  ADD COLUMN IF NOT EXISTS discount_school_pct SMALLINT  DEFAULT 0,
  ADD COLUMN IF NOT EXISTS duration_weeks    SMALLINT,
  ADD COLUMN IF NOT EXISTS pursuit_id        SMALLINT    REFERENCES pursuits(pursuit_id);

-- Sync max_seats from existing seats column
UPDATE launchpad_listings SET max_seats = seats WHERE max_seats IS NULL AND seats IS NOT NULL;

-- Publish the existing seed launchpad listing
UPDATE launchpad_listings SET is_published = true, max_seats = COALESCE(seats, 20), duration_weeks = 4
WHERE title = 'Software Development — Cohort 1';

-- ── transactions: add phone and listing_id alias columns ──────────────────
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS phone      VARCHAR(25),
  ADD COLUMN IF NOT EXISTS listing_id BIGINT REFERENCES launchpad_listings(listing_id);

-- ── assessment_attempts: add columns used in service ──────────────────────
ALTER TABLE assessment_attempts
  ADD COLUMN IF NOT EXISTS expires_at        TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS user_agent        TEXT,
  ADD COLUMN IF NOT EXISTS suspicious_events INT DEFAULT 0;

-- ── assessment_answers: normalize column names ────────────────────────────
ALTER TABLE assessment_answers
  ADD COLUMN IF NOT EXISTS given_answer    JSONB,
  ADD COLUMN IF NOT EXISTS time_spent_sec  INT,
  ADD COLUMN IF NOT EXISTS answered_at     TIMESTAMPTZ DEFAULT NOW();

-- ── user_profile: confirm migration 005 columns exist ────────────────────
ALTER TABLE user_profile
  ADD COLUMN IF NOT EXISTS avatar_url       VARCHAR(500),
  ADD COLUMN IF NOT EXISTS current_climb_id SMALLINT REFERENCES climbs(climb_id) DEFAULT 1;

UPDATE user_profile SET current_climb_id = 1 WHERE current_climb_id IS NULL;

-- ── user_liquidity: confirm migration 004 columns exist ───────────────────
ALTER TABLE user_liquidity
  ADD COLUMN IF NOT EXISTS updated_at          TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS future_fund_balance NUMERIC(12,2) DEFAULT 0;

-- ── user_controls: confirm broadcast_consent ──────────────────────────────
ALTER TABLE user_controls
  ADD COLUMN IF NOT EXISTS broadcast_consent BOOLEAN DEFAULT false;

-- ── users: confirm date_of_birth ──────────────────────────────────────────
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS date_of_birth DATE;

-- ── AGI Readiness additions ───────────────────────────────────────────────
ALTER TABLE user_engagement_scores
  ADD COLUMN IF NOT EXISTS proof_score       NUMERIC(6,3) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS proof_computed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS proof_version     VARCHAR(10)  DEFAULT '0.1';

ALTER TABLE builds
  ADD COLUMN IF NOT EXISTS context_tags JSONB DEFAULT NULL;

CREATE TABLE IF NOT EXISTS proof_score_components (
  component_id            BIGINT     PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id                 BIGINT     NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  computed_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  account_age_days        INT,
  verified_actions_count  INT,
  assessment_completions  INT,
  foundry_contributions   INT,
  climb_progression_rate  NUMERIC(5,3),
  session_consistency     NUMERIC(5,3),
  behavioral_variance     NUMERIC(5,3),
  total_score             NUMERIC(6,3),
  model_version           VARCHAR(10) DEFAULT '0.1'
);
CREATE INDEX IF NOT EXISTS idx_proof_score_user ON proof_score_components(user_id, computed_at DESC);

CREATE TABLE IF NOT EXISTS reasoning_provenance (
  provenance_id           BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id                 BIGINT       NOT NULL REFERENCES users(user_id),
  resource_type           VARCHAR(60)  NOT NULL,
  resource_id             BIGINT       NOT NULL,
  decision_point          VARCHAR(120) NOT NULL,
  reasoning_text          TEXT         NOT NULL,
  alternatives_considered TEXT,
  constraint_noted        TEXT,
  ai_assisted             BOOLEAN      DEFAULT false,
  created_at              TIMESTAMPTZ  DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_provenance_resource ON reasoning_provenance(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_provenance_user     ON reasoning_provenance(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS human_judgment_log (
  judgment_id     BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id         BIGINT       NOT NULL REFERENCES users(user_id),
  action_type     VARCHAR(80)  NOT NULL,
  resource_type   VARCHAR(60),
  resource_id     BIGINT,
  judgment_note   TEXT,
  ai_was_involved BOOLEAN      DEFAULT false,
  ai_suggestion   TEXT,
  human_decision  TEXT,
  created_at      TIMESTAMPTZ  DEFAULT NOW()
);
CREATE RULE human_judgment_log_no_update AS ON UPDATE TO human_judgment_log DO INSTEAD NOTHING;
CREATE RULE human_judgment_log_no_delete AS ON DELETE TO human_judgment_log DO INSTEAD NOTHING;
CREATE INDEX IF NOT EXISTS idx_judgment_user     ON human_judgment_log(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_judgment_resource ON human_judgment_log(resource_type, resource_id);

CREATE TABLE IF NOT EXISTS user_growth_snapshots (
  snapshot_id           BIGINT   PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id               BIGINT   NOT NULL REFERENCES users(user_id),
  snapshot_month        DATE     NOT NULL,
  climb_level           SMALLINT,
  proof_score           NUMERIC(6,3),
  builds_published      INT      DEFAULT 0,
  assessments_passed    INT      DEFAULT 0,
  foundry_contributions INT      DEFAULT 0,
  sparks_received       NUMERIC(12,2) DEFAULT 0,
  avg_session_depth     NUMERIC(5,2),
  reasoning_entries     INT      DEFAULT 0,
  context_tags_used     INT      DEFAULT 0,
  top_realm_slug        VARCHAR(30),
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, snapshot_month)
);
CREATE INDEX IF NOT EXISTS idx_growth_snapshots_user ON user_growth_snapshots(user_id, snapshot_month DESC);

CREATE TABLE IF NOT EXISTS agi_interaction_log (
  interaction_id  BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id         BIGINT       NOT NULL REFERENCES users(user_id),
  session_id      VARCHAR(128),
  provider        VARCHAR(30)  NOT NULL,
  feature_context VARCHAR(60)  NOT NULL,
  prompt_tokens   INT,
  response_tokens INT,
  latency_ms      INT,
  human_response  VARCHAR(20)  DEFAULT 'unknown'
    CHECK (human_response IN ('accepted','modified','rejected','ignored','unknown')),
  modification_pct NUMERIC(5,2),
  created_at      TIMESTAMPTZ  DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_agi_log_user    ON agi_interaction_log(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_agi_log_feature ON agi_interaction_log(feature_context, created_at DESC);

CREATE TABLE IF NOT EXISTS dataset_quality_scores (
  score_id         BIGINT      PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  resource_type    VARCHAR(60) NOT NULL,
  resource_id      BIGINT      NOT NULL,
  user_id          BIGINT      REFERENCES users(user_id),
  context_richness NUMERIC(4,3) DEFAULT 0,
  reasoning_depth  NUMERIC(4,3) DEFAULT 0,
  human_signal     NUMERIC(4,3) DEFAULT 0,
  originality      NUMERIC(4,3) DEFAULT 0,
  local_specificity NUMERIC(4,3) DEFAULT 0,
  composite_score  NUMERIC(4,3) DEFAULT 0,
  is_licensable    BOOLEAN      DEFAULT false,
  computed_at      TIMESTAMPTZ  DEFAULT NOW(),
  UNIQUE (resource_type, resource_id)
);
CREATE INDEX IF NOT EXISTS idx_dataset_quality ON dataset_quality_scores(is_licensable, composite_score DESC);

-- ── GEO/SEO/AEO tables ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS content_licensing (
  license_id       BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  resource_type    VARCHAR(60)  NOT NULL,
  resource_id      BIGINT       NOT NULL,
  license_type     VARCHAR(30)  DEFAULT 'all-rights-reserved'
                     CHECK (license_type IN ('all-rights-reserved','cc-by','cc-by-sa','licensable-api','restricted')),
  ai_indexable     BOOLEAN      DEFAULT false,
  ai_trainable     BOOLEAN      DEFAULT false,
  tollbit_listed   BOOLEAN      DEFAULT false,
  created_at       TIMESTAMPTZ  DEFAULT NOW(),
  UNIQUE (resource_type, resource_id)
);

CREATE TABLE IF NOT EXISTS ai_crawler_agreements (
  agreement_id  BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  crawler_name  VARCHAR(60)  NOT NULL,
  company       VARCHAR(120),
  allowed_paths TEXT[],
  disallowed_paths TEXT[],
  revenue_share_pct NUMERIC(5,2) DEFAULT 0,
  api_key_hash  VARCHAR(255),
  is_active     BOOLEAN      DEFAULT false,
  agreed_at     TIMESTAMPTZ,
  expires_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- ── Alignment pursuit (hidden until ready) ───────────────────────────────
INSERT INTO pursuits (name, slug, points, description, layout, is_active) VALUES
  ('Alignment','alignment',35,
   'Human-AI collaboration — directing AI, verifying outputs, working where AI cannot',
   'alignment', false)
ON CONFLICT (slug) DO NOTHING;

-- ── AGI + Foundry site_config flags ──────────────────────────────────────
INSERT INTO site_config (key, value, description) VALUES
  ('agi_proof_score_enabled',      'false', 'Compute and display proof of humanity scores'),
  ('agi_context_tags_enabled',     'false', 'Show context tagging UI on builds'),
  ('agi_reasoning_provenance',     'false', 'Enable reasoning provenance capture'),
  ('agi_judgment_log_enabled',     'true',  'Log human judgment calls — always on'),
  ('agi_growth_snapshots_enabled', 'false', 'Run monthly growth snapshot jobs'),
  ('agi_dataset_scoring_enabled',  'false', 'Score content for dataset quality'),
  ('alignment_pursuit_visible',    'false', 'Show Alignment pursuit'),
  ('geo_ai_indexable',             'false', 'Allow AI crawlers to index public content'),
  ('geo_tollbit_enabled',          'false', 'List on TollBit AI data marketplace')
ON CONFLICT (key) DO NOTHING;

-- ── Final grants ──────────────────────────────────────────────────────────
GRANT ALL ON ALL TABLES    IN SCHEMA public TO nekt_keeper;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO nekt_keeper;
