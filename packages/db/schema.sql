-- ============================================================
-- EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
-- pgvector: install the OS package first, then enable below.
-- If not yet installed, comment out this line and re-run after install.
DO $$ BEGIN
  CREATE EXTENSION IF NOT EXISTS "vector";
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pgvector not installed — skipping. Install and re-run migration.';
END $$;

-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE gender_type        AS ENUM ('Male','Female','Prefer not to say');
CREATE TYPE role_action        AS ENUM ('create','read','update','delete','moderate','admin','crud');
CREATE TYPE degree_type        AS ENUM ('High School Diploma','Associate','Bachelor','Master','PhD','Certificate','Other');
CREATE TYPE tx_type            AS ENUM ('enrollment','installment','award','refund','cert_fee','spark','mini_job','withdrawal');
CREATE TYPE tx_status          AS ENUM ('PENDING','SUCCESS','FAILED','REFUNDED','CANCELLED');
CREATE TYPE build_type         AS ENUM ('project','artwork','tutorial','build','blackboard');
CREATE TYPE social_platform    AS ENUM ('twitter','tiktok','instagram','facebook','threads','linkedin','pinterest','website','project','other');
CREATE TYPE assessment_fmt     AS ENUM ('oa','aptitude','takehome','interview');
CREATE TYPE question_type      AS ENUM ('mcq','code','open');
CREATE TYPE difficulty_level   AS ENUM ('easy','medium','hard');
CREATE TYPE attempt_status     AS ENUM ('in_progress','submitted','graded','expired');
CREATE TYPE notif_channel      AS ENUM ('email','sms','both','none');
CREATE TYPE account_status     AS ENUM ('active','disabled','suspended','banned','pending_delete','pending_verify');
CREATE TYPE storage_provider   AS ENUM ('local','s3','r2','minio');
CREATE TYPE job_status         AS ENUM ('open','assigned','completed','cancelled');
CREATE TYPE invoice_status     AS ENUM ('draft','issued','paid','void');
CREATE TYPE incident_severity  AS ENUM ('minor','major','critical');
CREATE TYPE incident_status    AS ENUM ('investigating','identified','monitoring','resolved');
CREATE TYPE reach_status       AS ENUM ('pending','accepted','declined','expired');

-- ============================================================
-- GROUP 1 — REFERENCE TABLES
-- ============================================================

CREATE TABLE climbs (
  climb_id     SMALLINT     PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  climb_title  VARCHAR(40)  NOT NULL,
  climb_name   VARCHAR(60)  NOT NULL UNIQUE,
  climb_order  SMALLINT     NOT NULL,
  description  TEXT
);
INSERT INTO climbs (climb_title, climb_name, climb_order, description) VALUES
  ('Climb1','Beginner',     1,'Just starting — finding your footing'),
  ('Climb2','Intermediate', 2,'Comfortable with fundamentals, pushing further'),
  ('Climb3','Advanced',     3,'Proficient, building complex things confidently'),
  ('Climb4','Expert',       4,'Deep expertise, others come to you'),
  ('Climb5','Master',       5,'You shape the field — a true Nektizen authority');

CREATE TABLE pursuits (
  pursuit_id   SMALLINT     PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name         VARCHAR(60)  NOT NULL UNIQUE,
  slug         VARCHAR(30)  NOT NULL UNIQUE,
  points       SMALLINT     NOT NULL DEFAULT 20,
  description  TEXT,
  layout       VARCHAR(30)  DEFAULT 'default',
  is_active    BOOLEAN      DEFAULT true
);
INSERT INTO pursuits (name, slug, points, description, layout) VALUES
  ('Nektlearn', 'nektlearn', 30, 'Structured ICT training — your track, your pace',                      'learning'),
  ('Launchpad', 'launchpad', 25, 'Career: internships, projects, job readiness, certifications',          'career'),
  ('Diskovery', 'diskovery', 20, 'Explore InConnect, find your niche, discover what others are building', 'explorer'),
  ('Crearts',   'crearts',   25, 'Creative and artistic expression: artworks, visual builds, collabs',    'creative'),
  ('Tekora',    'tekora',    20, 'For the curious and undecided — where new tracks are born',             'community');

CREATE TABLE nationality (
  nationality_id   SMALLINT     PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  code             CHAR(2)      NOT NULL UNIQUE,
  name             VARCHAR(100) NOT NULL UNIQUE,
  is_active        BOOLEAN      DEFAULT true
);
INSERT INTO nationality (code, name) VALUES
  ('RW','Rwandan'),('UG','Ugandan'),('KE','Kenyan'),('TZ','Tanzanian'),
  ('BI','Burundian'),('CD','Congolese'),('US','American'),('GB','British'),
  ('FR','French'),('DE','German'),('IN','Indian'),('ZA','South African'),
  ('NG','Nigerian'),('GH','Ghanaian'),('ET','Ethiopian'),('CN','Chinese');

CREATE TABLE roles (
  role_id      SMALLINT     PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name         VARCHAR(60)  NOT NULL UNIQUE,
  description  VARCHAR(255) NOT NULL,
  created_at   TIMESTAMPTZ  DEFAULT NOW()
);
INSERT INTO roles (name, description) VALUES
  ('user',          'Standard Nektizen — basic platform access'),
  ('navigator',     'Instructor or mentor — can teach and manage Launchpads'),
  ('moderator',     'Content moderator — manages reported content'),
  ('admin',         'Platform Architect — manages users, realms, reported content'),
  ('super_admin',   'Full platform control — all access including role assignment'),
  ('guardian',      'Parent or guardian of a minor account'),
  ('data_analyst',  'Read-only access to aggregated analytics'),
  ('support_agent', 'Handles support requests'),
  ('bot',           'Automated system account'),
  ('test_account',  'Internal testing only'),
  ('org_account',   'Verified organization — can browse talent'),
  ('suspended',     'Temporarily restricted'),
  ('banned',        'Permanently restricted');

CREATE TABLE permissions (
  permission_id  SMALLINT     PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name           VARCHAR(120) NOT NULL UNIQUE,
  description    TEXT,
  resource_type  VARCHAR(60),
  action_type    role_action,
  is_enabled     BOOLEAN      DEFAULT true,
  created_at     TIMESTAMPTZ  DEFAULT NOW()
);

CREATE TABLE role_permissions (
  role_id        SMALLINT     REFERENCES roles(role_id) ON DELETE CASCADE,
  permission_id  SMALLINT     REFERENCES permissions(permission_id) ON DELETE CASCADE,
  granted_at     TIMESTAMPTZ  DEFAULT NOW(),
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE realms (
  realm_id     INT          PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  pursuit_id   SMALLINT     REFERENCES pursuits(pursuit_id),
  name         VARCHAR(255) NOT NULL UNIQUE,
  slug         VARCHAR(80)  NOT NULL UNIQUE,
  description  TEXT,
  avatar_url   VARCHAR(500),
  category     VARCHAR(100),
  is_public    BOOLEAN      DEFAULT true,
  join_policy  VARCHAR(20)  DEFAULT 'open' CHECK (join_policy IN ('open','invite','approval')),
  created_by   BIGINT,
  created_at   TIMESTAMPTZ  DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  DEFAULT NOW()
);
INSERT INTO realms (pursuit_id, name, slug, description, category) VALUES
  (1,'Software Development','software-dev',    'Full-stack web, mobile, systems development','Technology'),
  (1,'IoT & Systems',       'iot-systems',     'Hardware, embedded systems, IoT projects',   'Technology'),
  (3,'Tech Exploration',    'tech-exploration','General tech discovery and curiosity',        'Discovery'),
  (4,'Visual Arts & Design','visual-arts',     'Digital art, UI/UX design, creative builds', 'Creative');

CREATE TABLE stacks (
  stack_id     INT          PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  realm_id     INT          NOT NULL REFERENCES realms(realm_id),
  name         VARCHAR(255) NOT NULL UNIQUE,
  code         VARCHAR(12)  NOT NULL,
  description  TEXT,
  is_active    BOOLEAN      DEFAULT true
);

-- ============================================================
-- GROUP 2 — USERS
-- ============================================================

CREATE TABLE users (
  user_id              BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  firstname            VARCHAR(100)  NOT NULL,
  lastname             VARCHAR(100)  NOT NULL,
  username             VARCHAR(50)   NOT NULL UNIQUE,
  email                VARCHAR(150)  NOT NULL UNIQUE,
  email_verified       BOOLEAN       DEFAULT false,
  account_status       account_status DEFAULT 'pending_verify',
  disable_reason       TEXT,
  disable_at           TIMESTAMPTZ,
  warn_at              TIMESTAMPTZ,
  nudge_at             TIMESTAMPTZ,
  scheduled_delete_at  TIMESTAMPTZ,
  reactivation_cost    NUMERIC(8,2)  DEFAULT 0,
  telephone            VARCHAR(25),
  gender               gender_type,
  role_id              SMALLINT      NOT NULL DEFAULT 1 REFERENCES roles(role_id),
  nationality_id       SMALLINT      DEFAULT 1 REFERENCES nationality(nationality_id),
  primary_pursuit_id   SMALLINT      REFERENCES pursuits(pursuit_id),
  niche_selected       BOOLEAN       DEFAULT false,
  niche_nudge_sent_at  TIMESTAMPTZ,
  password_hash        VARCHAR(255)  NOT NULL,
  last_seen_at         TIMESTAMPTZ,
  is_talent_visible    BOOLEAN       DEFAULT false,
  created_at           TIMESTAMPTZ   DEFAULT NOW(),
  updated_at           TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE user_profile (
  profile_id              BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id                 BIGINT        NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  tagline                 VARCHAR(160),
  user_current_role       VARCHAR(120),
  strongest_skill         VARCHAR(100),
  learning_goal           VARCHAR(255),
  stage_early             TEXT,
  stage_primary           TEXT,
  stage_secondary         TEXT,
  stage_current           TEXT,
  country                 VARCHAR(100),
  city                    VARCHAR(100),
  institution_name        VARCHAR(255),
  degree_type             degree_type,
  field_of_study          VARCHAR(255),
  study_start             DATE,
  study_end               DATE,
  is_currently_studying   BOOLEAN       DEFAULT false,
  profile_completion      SMALLINT      DEFAULT 0,
  created_at              TIMESTAMPTZ   DEFAULT NOW(),
  updated_at              TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE user_identity (
  identity_id       BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id           BIGINT        NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  display_uid       VARCHAR(14)   NOT NULL UNIQUE,
  national_id_hash  VARCHAR(255),
  passport_hash     VARCHAR(255),
  nida_verified     BOOLEAN       DEFAULT false,
  nida_verified_at  TIMESTAMPTZ,
  id_requested_at   TIMESTAMPTZ,
  is_verified       BOOLEAN       DEFAULT false,
  verified_at       TIMESTAMPTZ,
  created_at        TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE user_social_links (
  link_id       BIGINT           PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id       BIGINT           NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  platform      social_platform  NOT NULL,
  url           VARCHAR(255)     NOT NULL,
  display_name  VARCHAR(100),
  is_public     BOOLEAN          DEFAULT true,
  created_at    TIMESTAMPTZ      DEFAULT NOW(),
  UNIQUE (user_id, platform)
);

CREATE TABLE user_schedule (
  schedule_id      BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id          BIGINT       NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  active_days      VARCHAR(20)  DEFAULT '1111111',
  active_from      TIME         DEFAULT '06:00',
  active_until     TIME         DEFAULT '22:00',
  weekly_hour_cap  SMALLINT     DEFAULT 20,
  timezone         VARCHAR(50)  DEFAULT 'Africa/Kigali',
  created_at       TIMESTAMPTZ  DEFAULT NOW()
);

CREATE TABLE user_pursuits (
  id           BIGINT    PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id      BIGINT    NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  pursuit_id   SMALLINT  NOT NULL REFERENCES pursuits(pursuit_id),
  is_primary   BOOLEAN   DEFAULT false,
  joined_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, pursuit_id)
);

CREATE TABLE user_climbs (
  id         BIGINT    PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id    BIGINT    NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  climb_id   SMALLINT  NOT NULL REFERENCES climbs(climb_id),
  earned_at  TIMESTAMPTZ DEFAULT NOW(),
  is_current BOOLEAN   DEFAULT false
);

CREATE TABLE user_achievements (
  achievement_id  BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id         BIGINT        NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  code            VARCHAR(80)   NOT NULL,
  name            VARCHAR(120)  NOT NULL,
  category        VARCHAR(60),
  awarded_at      TIMESTAMPTZ   DEFAULT NOW(),
  awarded_by      VARCHAR(40)   DEFAULT 'system',
  is_visible      BOOLEAN       DEFAULT true
);

CREATE TABLE nekt_connections (
  id            BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  from_user_id  BIGINT       NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  to_user_id    BIGINT       NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  nekted_at     TIMESTAMPTZ  DEFAULT NOW(),
  UNIQUE (from_user_id, to_user_id),
  CHECK (from_user_id <> to_user_id)
);

CREATE TABLE guardian_links (
  link_id           BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  youth_user_id     BIGINT       NOT NULL REFERENCES users(user_id),
  guardian_user_id  BIGINT       NOT NULL REFERENCES users(user_id),
  relationship      VARCHAR(50),
  consent_youth     BOOLEAN      DEFAULT false,
  consent_guardian  BOOLEAN      DEFAULT false,
  data_scope        JSONB        DEFAULT '[]',
  linked_at         TIMESTAMPTZ  DEFAULT NOW(),
  dissolved_at      TIMESTAMPTZ
);

CREATE TABLE password_reset_tokens (
  token_id    BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id     BIGINT        NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  token       VARCHAR(128)  NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ   NOT NULL,
  used        BOOLEAN       DEFAULT false,
  created_at  TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE email_verify_tokens (
  token_id    BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id     BIGINT        NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  token       VARCHAR(128)  NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ   NOT NULL,
  used        BOOLEAN       DEFAULT false,
  created_at  TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE refresh_tokens (
  token_id       BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id        BIGINT        NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  token_hash     VARCHAR(255)  NOT NULL UNIQUE,
  device_label   VARCHAR(100),
  ip_address     INET,
  user_agent     TEXT,
  expires_at     TIMESTAMPTZ   NOT NULL,
  last_used_at   TIMESTAMPTZ,
  is_revoked     BOOLEAN       DEFAULT false,
  created_at     TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE login_attempts (
  attempt_id   BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  identifier   VARCHAR(150) NOT NULL,
  ip_address   INET,
  success      BOOLEAN      NOT NULL,
  locked_until TIMESTAMPTZ,
  attempted_at TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- GROUP 3 — CONTROLS (Settings)
-- ============================================================

CREATE TABLE user_controls (
  control_id           BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id              BIGINT       NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  notif_channel        notif_channel DEFAULT 'email',
  payment_sms          BOOLEAN      DEFAULT true,
  marketing_emails     BOOLEAN      DEFAULT true,
  assessment_notif     notif_channel DEFAULT 'email',
  launchpad_notif      notif_channel DEFAULT 'email',
  signal_sms           BOOLEAN      DEFAULT false,
  theme                VARCHAR(20)  DEFAULT 'system',
  color_palette        VARCHAR(30)  DEFAULT 'teal',
  font_size            VARCHAR(10)  DEFAULT 'medium',
  preferred_font       VARCHAR(40)  DEFAULT 'georgia',
  language             VARCHAR(5)   DEFAULT 'en',
  profile_visibility   VARCHAR(20)  DEFAULT 'nektizens'
                         CHECK (profile_visibility IN ('public','nektizens','private')),
  show_active_hours    BOOLEAN      DEFAULT true,
  show_liquidity       BOOLEAN      DEFAULT false,
  allow_sparks         BOOLEAN      DEFAULT true,
  allow_nekt           BOOLEAN      DEFAULT true,
  ai_training_consent  BOOLEAN      DEFAULT true,
  session_duration     VARCHAR(20)  DEFAULT '7d'
                         CHECK (session_duration IN ('1d','7d','30d','60d','session')),
  talent_searchable    BOOLEAN      DEFAULT false,
  created_at           TIMESTAMPTZ  DEFAULT NOW(),
  updated_at           TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- GROUP 4 — MEDIA & STORAGE
-- ============================================================

CREATE TABLE media_files (
  file_id           BIGINT           PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id           BIGINT           REFERENCES users(user_id) ON DELETE SET NULL,
  original_name     VARCHAR(255)     NOT NULL,
  file_type         VARCHAR(80),
  file_size_bytes   INT,
  storage_provider  storage_provider DEFAULT 'local',
  storage_path      VARCHAR(500)     NOT NULL,
  storage_bucket    VARCHAR(120),
  public_url        VARCHAR(500),
  is_avatar         BOOLEAN          DEFAULT false,
  is_autogen        BOOLEAN          DEFAULT false,
  checksum          VARCHAR(64),
  created_at        TIMESTAMPTZ      DEFAULT NOW()
);

CREATE TABLE storage_config (
  config_id     SMALLINT         PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  provider      storage_provider NOT NULL,
  endpoint_url  VARCHAR(255),
  bucket_name   VARCHAR(120),
  region        VARCHAR(60),
  is_active     BOOLEAN          DEFAULT false,
  created_at    TIMESTAMPTZ      DEFAULT NOW()
);
INSERT INTO storage_config (provider, is_active) VALUES ('local', true);

-- ============================================================
-- GROUP 5 — SESSIONS, TRACKING & ERRORS
-- ============================================================

CREATE TABLE user_sessions (
  session_id  VARCHAR(128) PRIMARY KEY,
  user_id     BIGINT       REFERENCES users(user_id) ON DELETE CASCADE,
  expires_at  TIMESTAMPTZ  NOT NULL,
  ip_address  INET,
  user_agent  TEXT,
  proxy_detected     BOOLEAN  DEFAULT false,
  vpn_detected       BOOLEAN  DEFAULT false,
  tor_detected       BOOLEAN  DEFAULT false,
  suspicious_flags   JSONB    DEFAULT '[]',
  data        JSONB,
  created_at  TIMESTAMPTZ  DEFAULT NOW()
);

CREATE TABLE activity_logs (
  id             BIGSERIAL    PRIMARY KEY,
  user_id        BIGINT       REFERENCES users(user_id) ON DELETE SET NULL,
  session_id     VARCHAR(128),
  action_type    TEXT         NOT NULL,
  resource_type  TEXT,
  resource_id    TEXT,
  ip_address     INET,
  user_agent     TEXT,
  metadata       JSONB,
  duration_ms    INT,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE server_errors (
  id             BIGSERIAL   PRIMARY KEY,
  request_id     TEXT,
  route          TEXT,
  method         VARCHAR(10),
  error_code     TEXT,
  error_message  TEXT,
  stack_trace    TEXT,
  user_id        BIGINT,
  source         TEXT        DEFAULT 'server' CHECK (source IN ('server','client')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GROUP 6 — SIGNALS (Notifications)
-- ============================================================

CREATE TABLE signals (
  signal_id        BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id          BIGINT        NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  type             VARCHAR(80)   NOT NULL,
  title            VARCHAR(200)  NOT NULL,
  body             TEXT,
  action_url       VARCHAR(255),
  is_read          BOOLEAN       DEFAULT false,
  delivered_sms    BOOLEAN       DEFAULT false,
  delivered_email  BOOLEAN       DEFAULT false,
  created_at       TIMESTAMPTZ   DEFAULT NOW()
);

-- ============================================================
-- GROUP 7 — CONTENT: BUILDS & BLACKBOARD
-- ============================================================

CREATE TABLE builds (
  build_id                  BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id                   BIGINT        NOT NULL REFERENCES users(user_id),
  title                     VARCHAR(255)  NOT NULL,
  build_type                build_type    NOT NULL DEFAULT 'build',
  description               TEXT,
  stack_id                  INT           REFERENCES stacks(stack_id),
  realm_id                  INT           REFERENCES realms(realm_id),
  pursuit_id                SMALLINT      REFERENCES pursuits(pursuit_id),
  track                     VARCHAR(30),
  is_published               BOOLEAN       DEFAULT false,
  is_private                BOOLEAN       DEFAULT true,
  is_assessment_build       BOOLEAN       DEFAULT false,
  fork_of                   BIGINT        REFERENCES builds(build_id),
  fork_count                INT           DEFAULT 0,
  get_paid_enabled          BOOLEAN       DEFAULT false,
  is_blackboard             BOOLEAN       DEFAULT false,
  board_background          VARCHAR(30)   DEFAULT 'slate',
  board_font                VARCHAR(30)   DEFAULT 'chalk',
  board_handwriting_style   VARCHAR(30)   DEFAULT 'default',
  current_version           INT           DEFAULT 1,
  watermark_text            VARCHAR(120),
  og_title                  VARCHAR(255),
  og_description            TEXT,
  og_image_url              VARCHAR(500),
  embed_enabled             BOOLEAN       DEFAULT false,
  submission_grace_ends_at  TIMESTAMPTZ,
  created_at                TIMESTAMPTZ   DEFAULT NOW(),
  updated_at                TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE content_events (
  event_id         BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  build_id         BIGINT        NOT NULL REFERENCES builds(build_id) ON DELETE CASCADE,
  user_id          BIGINT        NOT NULL REFERENCES users(user_id),
  event_type       VARCHAR(40)   NOT NULL
                     CHECK (event_type IN ('create','edit','publish','fork','erase','restore','branch')),
  event_version    INT           NOT NULL,
  snapshot         JSONB         NOT NULL,
  diff             JSONB,
  summary          VARCHAR(255),
  parent_event_id  BIGINT        REFERENCES content_events(event_id),
  created_at       TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE blackboard_exports (
  export_id      BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  build_id       BIGINT        NOT NULL REFERENCES builds(build_id),
  event_id       BIGINT        REFERENCES content_events(event_id),
  user_id        BIGINT        NOT NULL REFERENCES users(user_id),
  file_id        BIGINT        REFERENCES media_files(file_id),
  export_type    VARCHAR(10)   DEFAULT 'png' CHECK (export_type IN ('png','gif')),
  page_number    INT           DEFAULT 1,
  krew_id        BIGINT,
  watermark_text VARCHAR(120),
  created_at     TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE build_reactions (
  reaction_id    BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  build_id       BIGINT        NOT NULL REFERENCES builds(build_id) ON DELETE CASCADE,
  user_id        BIGINT        NOT NULL REFERENCES users(user_id),
  reaction_type  VARCHAR(20)   NOT NULL,
  created_at     TIMESTAMPTZ   DEFAULT NOW(),
  UNIQUE (build_id, user_id)
);

CREATE TABLE drafts (
  draft_id   BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id    BIGINT       NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  build_id   BIGINT       REFERENCES builds(build_id) ON DELETE CASCADE,
  note       TEXT,
  saved_at   TIMESTAMPTZ  DEFAULT NOW(),
  UNIQUE (user_id, build_id)
);

-- ============================================================
-- GROUP 8 — KREWS
-- ============================================================

CREATE TABLE krews (
  krew_id      BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name         VARCHAR(120)  NOT NULL,
  slug         VARCHAR(80)   NOT NULL UNIQUE,
  description  TEXT,
  is_temporary BOOLEAN       DEFAULT true,
  realm_id     INT           REFERENCES realms(realm_id),
  created_by   BIGINT        NOT NULL REFERENCES users(user_id),
  max_members  SMALLINT      DEFAULT 8,
  is_active    BOOLEAN       DEFAULT true,
  dissolved_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE krew_members (
  id         BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  krew_id    BIGINT       NOT NULL REFERENCES krews(krew_id) ON DELETE CASCADE,
  user_id    BIGINT       NOT NULL REFERENCES users(user_id),
  role       VARCHAR(30)  DEFAULT 'member' CHECK (role IN ('member','lead','observer')),
  joined_at  TIMESTAMPTZ  DEFAULT NOW(),
  left_at    TIMESTAMPTZ,
  UNIQUE (krew_id, user_id)
);

ALTER TABLE blackboard_exports
  ADD CONSTRAINT fk_blackboard_krew
  FOREIGN KEY (krew_id) REFERENCES krews(krew_id) ON DELETE SET NULL;

-- ============================================================
-- GROUP 9 — FAQTOR
-- ============================================================

CREATE TABLE faqtor_questions (
  question_id    BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id        BIGINT        NOT NULL REFERENCES users(user_id),
  realm_id       INT           REFERENCES realms(realm_id),
  title          VARCHAR(255)  NOT NULL,
  body           TEXT          NOT NULL,
  question_type  VARCHAR(20)   DEFAULT 'faq' CHECK (question_type IN ('faq','exam','project')),
  is_resolved    BOOLEAN       DEFAULT false,
  view_count     INT           DEFAULT 0,
  created_at     TIMESTAMPTZ   DEFAULT NOW(),
  updated_at     TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE faqtor_answers (
  answer_id      BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  question_id    BIGINT       NOT NULL REFERENCES faqtor_questions(question_id) ON DELETE CASCADE,
  user_id        BIGINT       NOT NULL REFERENCES users(user_id),
  body           TEXT         NOT NULL,
  is_accepted    BOOLEAN      DEFAULT false,
  helpful_count  INT          DEFAULT 0,
  created_at     TIMESTAMPTZ  DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- GROUP 10 — LAUNCHPADS
-- ============================================================

CREATE TABLE launchpad_listings (
  listing_id      BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  title           VARCHAR(255)  NOT NULL,
  track           VARCHAR(30)   NOT NULL,
  description     TEXT,
  price           NUMERIC(10,2) NOT NULL DEFAULT 0,
  currency        VARCHAR(10)   DEFAULT 'RWF',
  term            VARCHAR(60),
  level           VARCHAR(60),
  seats           INT,
  enrolled_count  INT           DEFAULT 0,
  start_date      DATE,
  end_date        DATE,
  is_active       BOOLEAN       DEFAULT true,
  created_by      BIGINT        REFERENCES users(user_id),
  created_at      TIMESTAMPTZ   DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   DEFAULT NOW()
);
INSERT INTO launchpad_listings (title, track, description, price, currency, term, level, seats, start_date, is_active)
VALUES ('Software Development — Cohort 1','software',
        'A 4-week intensive full-stack web development programme.',
        50000,'RWF','4 weeks','Beginner',20,'2026-05-01',true);

CREATE TABLE launchpad_applications (
  application_id  BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  listing_id      BIGINT        NOT NULL REFERENCES launchpad_listings(listing_id),
  user_id         BIGINT        NOT NULL REFERENCES users(user_id),
  status          VARCHAR(30)   DEFAULT 'pending'
                    CHECK (status IN ('pending','accepted','rejected','waitlisted')),
  school_name     VARCHAR(255),
  roll_number     VARCHAR(80),
  discount_code   VARCHAR(40),
  discount_pct    SMALLINT      DEFAULT 0,
  applied_at      TIMESTAMPTZ   DEFAULT NOW(),
  reviewed_at     TIMESTAMPTZ,
  reviewed_by     BIGINT        REFERENCES users(user_id),
  UNIQUE (listing_id, user_id)
);

-- ============================================================
-- GROUP 11 — PAYMENTS, LIQUIDITY & INVOICING
-- ============================================================

CREATE TABLE transactions (
  transaction_id          BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id                 BIGINT        NOT NULL REFERENCES users(user_id),
  amount                  NUMERIC(10,2) NOT NULL,
  currency                VARCHAR(10)   DEFAULT 'RWF',
  type                    tx_type       NOT NULL,
  gateway_provider        VARCHAR(40),
  gateway_transaction_id  VARCHAR(100),
  gateway_reference       VARCHAR(100),
  gateway_raw_response    JSONB,
  status                  tx_status     DEFAULT 'PENDING',
  is_installment          BOOLEAN       DEFAULT false,
  installment_number      SMALLINT,
  callback_received       BOOLEAN       DEFAULT false,
  callback_at             TIMESTAMPTZ,
  tax_amount              NUMERIC(8,2)  DEFAULT 0,
  related_listing_id      BIGINT        REFERENCES launchpad_listings(listing_id),
  related_build_id        BIGINT        REFERENCES builds(build_id),
  notes                   TEXT,
  created_at              TIMESTAMPTZ   DEFAULT NOW(),
  updated_at              TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE installment_plans (
  plan_id          BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id          BIGINT        NOT NULL REFERENCES users(user_id),
  listing_id       BIGINT        NOT NULL REFERENCES launchpad_listings(listing_id),
  total_amount     NUMERIC(10,2) NOT NULL,
  first_amount     NUMERIC(10,2) NOT NULL,
  second_amount    NUMERIC(10,2) NOT NULL,
  first_due_date   DATE,
  second_due_date  DATE,
  first_paid_at    TIMESTAMPTZ,
  second_paid_at   TIMESTAMPTZ,
  status           VARCHAR(20)   DEFAULT 'pending'
                     CHECK (status IN ('pending','partial','complete','overdue')),
  reminder_sent    BOOLEAN       DEFAULT false,
  created_at       TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE coupon_codes (
  coupon_id     BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  code          VARCHAR(40)   NOT NULL UNIQUE,
  discount_pct  SMALLINT      NOT NULL,
  max_uses      INT           DEFAULT 1,
  used_count    INT           DEFAULT 0,
  valid_from    TIMESTAMPTZ,
  valid_until   TIMESTAMPTZ,
  listing_id    BIGINT        REFERENCES launchpad_listings(listing_id),
  is_active     BOOLEAN       DEFAULT true,
  created_by    BIGINT        REFERENCES users(user_id),
  created_at    TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE user_liquidity (
  liquidity_id   BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id        BIGINT        NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  balance        NUMERIC(12,2) DEFAULT 0,
  total_inflow   NUMERIC(12,2) DEFAULT 0,
  total_outflow  NUMERIC(12,2) DEFAULT 0,
  last_updated   TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE liquidity_ledger (
  ledger_id       BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id         BIGINT        NOT NULL REFERENCES users(user_id),
  direction       VARCHAR(10)   NOT NULL CHECK (direction IN ('inflow','outflow')),
  amount          NUMERIC(10,2) NOT NULL,
  balance_after   NUMERIC(12,2) NOT NULL,
  reason          VARCHAR(100)  NOT NULL,
  reference_type  VARCHAR(60),
  reference_id    BIGINT,
  transaction_id  BIGINT        REFERENCES transactions(transaction_id),
  created_at      TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE invoices (
  invoice_id        BIGINT          PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  invoice_number    VARCHAR(30)     NOT NULL UNIQUE,
  user_id           BIGINT          NOT NULL REFERENCES users(user_id),
  listing_id        BIGINT          REFERENCES launchpad_listings(listing_id),
  transaction_id    BIGINT          REFERENCES transactions(transaction_id),
  status            invoice_status  DEFAULT 'draft',
  subtotal          NUMERIC(10,2)   NOT NULL,
  discount_amount   NUMERIC(10,2)   DEFAULT 0,
  tax_amount        NUMERIC(10,2)   DEFAULT 0,
  total_amount      NUMERIC(10,2)   NOT NULL,
  currency          VARCHAR(10)     DEFAULT 'RWF',
  issued_at         TIMESTAMPTZ,
  paid_at           TIMESTAMPTZ,
  due_date          DATE,
  notes             TEXT,
  fiscal_receipt_no    VARCHAR(50),
  fiscal_qr_code       TEXT,
  fiscal_stamp         VARCHAR(100),
  fiscal_submitted_at  TIMESTAMPTZ,
  created_at        TIMESTAMPTZ     DEFAULT NOW()
);

CREATE TABLE invoice_items (
  item_id      BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  invoice_id   BIGINT        NOT NULL REFERENCES invoices(invoice_id) ON DELETE CASCADE,
  description  VARCHAR(255)  NOT NULL,
  quantity     SMALLINT      DEFAULT 1,
  unit_price   NUMERIC(10,2) NOT NULL,
  total_price  NUMERIC(10,2) NOT NULL
);

CREATE TABLE sparks (
  spark_id        BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  from_user_id    BIGINT        NOT NULL REFERENCES users(user_id),
  to_user_id      BIGINT        NOT NULL REFERENCES users(user_id),
  build_id        BIGINT        REFERENCES builds(build_id),
  amount          NUMERIC(10,2) NOT NULL CHECK (amount >= 100),
  message         TEXT,
  is_anonymous    BOOLEAN       DEFAULT false,
  transaction_id  BIGINT        REFERENCES transactions(transaction_id),
  created_at      TIMESTAMPTZ   DEFAULT NOW(),
  CHECK (from_user_id <> to_user_id)
);

-- ============================================================
-- GROUP 12 — ASSESSMENTS
-- ============================================================

CREATE TABLE assessment_templates (
  template_id  BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name         VARCHAR(120)  NOT NULL,
  track        VARCHAR(30)   NOT NULL,
  stage        VARCHAR(20)   NOT NULL CHECK (stage IN ('entry','exit')),
  formats      JSONB         DEFAULT '[]',
  created_by   BIGINT        REFERENCES users(user_id),
  is_active    BOOLEAN       DEFAULT true,
  created_at   TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE assessment_questions (
  question_id     BIGINT           PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  template_id     BIGINT           NOT NULL REFERENCES assessment_templates(template_id),
  format          assessment_fmt   NOT NULL,
  question_text   TEXT             NOT NULL,
  question_type   question_type    NOT NULL,
  options         JSONB,
  correct_answer  TEXT,
  time_limit_sec  INT              DEFAULT 120,
  difficulty      difficulty_level DEFAULT 'easy',
  points          SMALLINT         DEFAULT 1,
  is_active       BOOLEAN          DEFAULT true,
  created_by      BIGINT           REFERENCES users(user_id),
  created_at      TIMESTAMPTZ      DEFAULT NOW()
);

CREATE TABLE launchpad_assessments (
  la_id            BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  listing_id       BIGINT        NOT NULL REFERENCES launchpad_listings(listing_id),
  template_id      BIGINT        NOT NULL REFERENCES assessment_templates(template_id),
  stage            VARCHAR(20)   NOT NULL CHECK (stage IN ('entry','exit')),
  question_count   INT           DEFAULT 10,
  pass_threshold   SMALLINT      DEFAULT 80,
  time_window_hrs  INT,
  navigator_id     BIGINT        REFERENCES users(user_id),
  is_active        BOOLEAN       DEFAULT true
);

CREATE TABLE assessment_attempts (
  attempt_id              BIGINT          PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id                 BIGINT          NOT NULL REFERENCES users(user_id),
  la_id                   BIGINT          NOT NULL REFERENCES launchpad_assessments(la_id),
  stage                   VARCHAR(20)     NOT NULL,
  status                  attempt_status  DEFAULT 'in_progress',
  score                   NUMERIC(5,2),
  max_score               NUMERIC(5,2),
  passed                  BOOLEAN,
  build_id                BIGINT          REFERENCES builds(build_id),
  grace_ends_at           TIMESTAMPTZ,
  navigator_approved_at   TIMESTAMPTZ,
  started_at              TIMESTAMPTZ     DEFAULT NOW(),
  submitted_at            TIMESTAMPTZ,
  graded_at               TIMESTAMPTZ,
  graded_by               BIGINT          REFERENCES users(user_id),
  feedback                TEXT,
  attempt_number          SMALLINT        DEFAULT 1,
  ip_address              INET,
  proxy_flagged           BOOLEAN         DEFAULT false
);

CREATE TABLE assessment_answers (
  answer_id        BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  attempt_id       BIGINT        NOT NULL REFERENCES assessment_attempts(attempt_id) ON DELETE CASCADE,
  question_id      BIGINT        NOT NULL REFERENCES assessment_questions(question_id),
  answer_text      TEXT,
  selected_option  INT,
  time_taken_sec   INT,
  is_correct       BOOLEAN,
  points_awarded   NUMERIC(5,2)
);

CREATE TABLE assessment_events (
  event_id      BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  attempt_id    BIGINT       NOT NULL REFERENCES assessment_attempts(attempt_id) ON DELETE CASCADE,
  user_id       BIGINT       NOT NULL REFERENCES users(user_id),
  event_type    VARCHAR(60)  NOT NULL,
  event_count   INT          DEFAULT 1,
  metadata      JSONB,
  logged_at     TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- GROUP 13 — MINI JOBS
-- ============================================================

CREATE TABLE mini_jobs (
  job_id           BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  title            VARCHAR(255)  NOT NULL,
  description      TEXT          NOT NULL,
  realm_id         INT           REFERENCES realms(realm_id),
  posted_by        BIGINT        NOT NULL REFERENCES users(user_id),
  reward_amount    NUMERIC(10,2) DEFAULT 0,
  currency         VARCHAR(10)   DEFAULT 'RWF',
  status           job_status    DEFAULT 'open',
  assigned_to      BIGINT        REFERENCES users(user_id),
  assigned_at      TIMESTAMPTZ,
  completed_at     TIMESTAMPTZ,
  deadline         TIMESTAMPTZ,
  is_group_job     BOOLEAN       DEFAULT false,
  max_assignees    SMALLINT      DEFAULT 1,
  is_members_only  BOOLEAN       DEFAULT true,
  requires_trust   BOOLEAN       DEFAULT true,
  created_at       TIMESTAMPTZ   DEFAULT NOW(),
  updated_at       TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE mini_job_assignees (
  id           BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  job_id       BIGINT       NOT NULL REFERENCES mini_jobs(job_id) ON DELETE CASCADE,
  user_id      BIGINT       NOT NULL REFERENCES users(user_id),
  assigned_at  TIMESTAMPTZ  DEFAULT NOW(),
  UNIQUE (job_id, user_id)
);

-- ============================================================
-- GROUP 14 — KOMPILE
-- ============================================================

CREATE TABLE kompile_projects (
  kompile_id        BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  title             VARCHAR(255)  NOT NULL,
  description       TEXT,
  owner_id          BIGINT        NOT NULL REFERENCES users(user_id),
  krew_id           BIGINT        REFERENCES krews(krew_id),
  status            VARCHAR(30)   DEFAULT 'draft'
                      CHECK (status IN ('draft','in_progress','review','finalized','archived')),
  is_pro            BOOLEAN       DEFAULT true,
  pro_paid_at       TIMESTAMPTZ,
  chapter_limit     INT           DEFAULT 10,
  free_chapters     INT           DEFAULT 2,
  ai_model          VARCHAR(40)   DEFAULT 'gateway',
  cover_prompt      TEXT,
  cover_file_id     BIGINT        REFERENCES media_files(file_id),
  plagiarism_score  NUMERIC(4,1),
  interview_passed  BOOLEAN       DEFAULT false,
  finalized_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ   DEFAULT NOW(),
  updated_at        TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE kompile_collaborators (
  id                 BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  kompile_id         BIGINT       NOT NULL REFERENCES kompile_projects(kompile_id),
  user_id            BIGINT       NOT NULL REFERENCES users(user_id),
  role               VARCHAR(30)  DEFAULT 'author' CHECK (role IN ('author','reviewer','observer')),
  approved_by_super  BOOLEAN      DEFAULT false,
  joined_at          TIMESTAMPTZ  DEFAULT NOW(),
  UNIQUE (kompile_id, user_id)
);

CREATE TABLE kompile_chapters (
  chapter_id      BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  kompile_id      BIGINT        NOT NULL REFERENCES kompile_projects(kompile_id),
  author_id       BIGINT        NOT NULL REFERENCES users(user_id),
  chapter_number  SMALLINT      NOT NULL,
  title           VARCHAR(255),
  raw_draft       TEXT,
  ai_polished     TEXT,
  ai_feedback     TEXT,
  word_count      INT           DEFAULT 0,
  ai_pct          NUMERIC(4,1)  DEFAULT 0,
  human_pct       NUMERIC(4,1)  DEFAULT 100,
  is_locked       BOOLEAN       DEFAULT false,
  is_finalized    BOOLEAN       DEFAULT false,
  created_at      TIMESTAMPTZ   DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   DEFAULT NOW()
);

-- ============================================================
-- GROUP 15 — STANCE / DROPCAST
-- ============================================================

CREATE TABLE stances (
  stance_id       BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id         BIGINT        NOT NULL REFERENCES users(user_id),
  title           VARCHAR(120)  NOT NULL,
  description     TEXT,
  file_id         BIGINT        REFERENCES media_files(file_id),
  duration_sec    SMALLINT,
  climb_required  SMALLINT      DEFAULT 2,
  is_published    BOOLEAN       DEFAULT false,
  view_count      INT           DEFAULT 0,
  og_image_url    VARCHAR(500),
  created_at      TIMESTAMPTZ   DEFAULT NOW()
);

-- ============================================================
-- GROUP 16 — AI / ML
-- ============================================================

CREATE TABLE user_skill_vectors (
  vector_id         BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id           BIGINT       NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  -- embedding column added after pgvector install:
  -- ALTER TABLE user_skill_vectors ADD COLUMN embedding vector(384);
  model_version     VARCHAR(20)  DEFAULT '0.0',
  confidence_score  NUMERIC(4,3) DEFAULT 0,
  computed_at       TIMESTAMPTZ  DEFAULT NOW()
);

CREATE TABLE user_interests (
  interest_id  BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id      BIGINT        NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  topic        VARCHAR(80)   NOT NULL,
  score        NUMERIC(5,3)  DEFAULT 0,
  source       VARCHAR(40)   DEFAULT 'behavior',
  updated_at   TIMESTAMPTZ   DEFAULT NOW(),
  UNIQUE (user_id, topic)
);

CREATE TABLE match_events (
  match_id          BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_a            BIGINT        NOT NULL REFERENCES users(user_id),
  user_b            BIGINT        NOT NULL REFERENCES users(user_id),
  similarity_score  NUMERIC(5,4),
  match_reason      JSONB,
  was_accepted      BOOLEAN,
  matched_at        TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE user_engagement_scores (
  score_id        BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id         BIGINT        NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  engagement_pct  SMALLINT      DEFAULT 100,
  last_active_at  TIMESTAMPTZ,
  sessions_30d    SMALLINT      DEFAULT 0,
  actions_30d     INT           DEFAULT 0,
  quality_score   NUMERIC(4,3)  DEFAULT 0,
  computed_at     TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE ai_gateway_keys (
  key_id        BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id       BIGINT        NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  provider      VARCHAR(30)   NOT NULL,
  encrypted_key TEXT          NOT NULL,
  is_active     BOOLEAN       DEFAULT true,
  last_used_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ   DEFAULT NOW(),
  UNIQUE (user_id, provider)
);

-- ============================================================
-- GROUP 17 — SITE CONTENT & HOMEPAGE
-- ============================================================

CREATE TABLE bulletins (
  bulletin_id   BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  title         VARCHAR(255)  NOT NULL,
  body          TEXT          NOT NULL,
  is_public     BOOLEAN       DEFAULT false,
  is_pinned     BOOLEAN       DEFAULT false,
  published_by  BIGINT        REFERENCES users(user_id),
  published_at  TIMESTAMPTZ,
  expires_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE insights (
  insight_id    BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  title         VARCHAR(255)  NOT NULL,
  slug          VARCHAR(120)  NOT NULL UNIQUE,
  body          TEXT          NOT NULL,
  excerpt       TEXT,
  cover_file_id BIGINT        REFERENCES media_files(file_id),
  author_id     BIGINT        REFERENCES users(user_id),
  is_published  BOOLEAN       DEFAULT false,
  published_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ   DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE site_announcements (
  announcement_id  BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  message          TEXT          NOT NULL,
  link_text        VARCHAR(80),
  link_url         VARCHAR(255),
  bg_color         VARCHAR(20)   DEFAULT 'teal',
  is_active        BOOLEAN       DEFAULT false,
  published_by     BIGINT        REFERENCES users(user_id),
  expires_at       TIMESTAMPTZ,
  created_at       TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE homepage_carousel (
  item_id      BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  slot_order   SMALLINT      NOT NULL,
  title        VARCHAR(120)  NOT NULL,
  subtitle     TEXT,
  cta_text     VARCHAR(60),
  cta_url      VARCHAR(255),
  image_path   VARCHAR(500),
  is_active    BOOLEAN       DEFAULT true,
  created_by   BIGINT        REFERENCES users(user_id),
  created_at   TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE marks (
  mark_id         BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  author_name     VARCHAR(120)  NOT NULL,
  author_role     VARCHAR(120),
  author_cohort   VARCHAR(80),
  author_user_id  BIGINT        REFERENCES users(user_id),
  quote           TEXT          NOT NULL,
  is_approved     BOOLEAN       DEFAULT false,
  is_featured     BOOLEAN       DEFAULT false,
  approved_by     BIGINT        REFERENCES users(user_id),
  display_order   SMALLINT      DEFAULT 0,
  created_at      TIMESTAMPTZ   DEFAULT NOW()
);

-- ============================================================
-- GROUP 18 — SITE CONFIG & i18n
-- ============================================================

CREATE TABLE site_config (
  key          TEXT  PRIMARY KEY,
  value        TEXT,
  description  TEXT,
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_by   BIGINT       REFERENCES users(user_id)
);
INSERT INTO site_config (key, value, description) VALUES
  ('active_slogan',              '1',     'Which slogan to display (1-4)'),
  ('slogan_rotate',              'true',  'Auto-rotate slogans'),
  ('maintenance_mode',           'false', 'Site maintenance mode'),
  ('registration_open',          'true',  'Allow new registrations'),
  ('max_upload_mb',              '10',    'Max file upload size in MB'),
  ('default_language',           'en',    'Platform default language'),
  ('fiscal_reporting_enabled',   'false', 'Enable Ledgr fiscal reporting'),
  ('redis_enabled',              'false', 'Enable Redis cache'),
  ('ai_enabled',                 'false', 'Enable AI microservice'),
  ('ad_bar_enabled',             'false', 'Show sponsored ad bar'),
  ('kompile_payment_gate',       'true',  'Trigger Kompile payment at chapter 3'),
  ('talent_feature_enabled',     'false', 'Enable organization talent search')
ON CONFLICT (key) DO NOTHING;

CREATE TABLE translations (
  translation_id  BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  lang_code       VARCHAR(5)    NOT NULL,
  key             VARCHAR(255)  NOT NULL,
  value           TEXT          NOT NULL,
  is_approved     BOOLEAN       DEFAULT false,
  created_at      TIMESTAMPTZ   DEFAULT NOW(),
  UNIQUE (lang_code, key)
);
INSERT INTO translations (lang_code, key, value, is_approved) VALUES
  ('en','nav.feed','Feed',true),
  ('en','nav.builds','Builds',true),
  ('en','nav.realms','Realms',true),
  ('en','nav.faqtor','FAQtor',true),
  ('en','nav.launchpads','Launchpads',true),
  ('en','signals.title','Signals',true),
  ('en','controls.title','Controls',true),
  ('en','liquidity.title','Liquidity',true),
  ('fr','nav.feed','Fil',true),
  ('fr','nav.builds','Constructions',true),
  ('fr','nav.realms','Royaumes',true),
  ('fr','nav.launchpads','Lanceurs',true),
  ('fr','signals.title','Signaux',true),
  ('sw','nav.feed','[sw:nav.feed]',false),
  ('rw','nav.feed','[rw:nav.feed]',false);

-- ============================================================
-- GROUP 19 — CERTIFICATIONS & DIGITAL SIGNATURES
-- ============================================================

CREATE TABLE cert_templates (
  template_id   BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name          VARCHAR(120)  NOT NULL,
  year          SMALLINT      NOT NULL,
  html_template TEXT          NOT NULL,
  preview_path  VARCHAR(500),
  is_active     BOOLEAN       DEFAULT false,
  locked_at     TIMESTAMPTZ,
  locked_by     BIGINT        REFERENCES users(user_id),
  created_by    BIGINT        REFERENCES users(user_id),
  created_at    TIMESTAMPTZ   DEFAULT NOW(),
  UNIQUE (year)
);
INSERT INTO cert_templates (name, year, html_template, is_active)
VALUES ('InConnect Certification 2026', 2026, '<!-- Template uploaded via admin -->', true);

CREATE TABLE certifications (
  cert_id       BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id       BIGINT        NOT NULL REFERENCES users(user_id),
  listing_id    BIGINT        NOT NULL REFERENCES launchpad_listings(listing_id),
  attempt_id    BIGINT        REFERENCES assessment_attempts(attempt_id),
  cert_number   VARCHAR(40)   NOT NULL UNIQUE,
  issued_at     TIMESTAMPTZ   DEFAULT NOW(),
  expires_at    TIMESTAMPTZ,
  pdf_path      VARCHAR(500),
  is_revoked    BOOLEAN       DEFAULT false,
  revoked_reason TEXT
);

CREATE TABLE signing_keys (
  key_id          BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name            VARCHAR(80)   NOT NULL,
  public_key_pem  TEXT          NOT NULL,
  key_fingerprint VARCHAR(128)  NOT NULL UNIQUE,
  algorithm       VARCHAR(20)   DEFAULT 'RSA-PSS-SHA256',
  purpose         VARCHAR(40)   DEFAULT 'certification',
  is_active       BOOLEAN       DEFAULT true,
  created_by      BIGINT        REFERENCES users(user_id),
  expires_at      DATE,
  created_at      TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE cert_signatures (
  sig_id           BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  cert_id          BIGINT        NOT NULL REFERENCES certifications(cert_id),
  signing_key_id   BIGINT        NOT NULL REFERENCES signing_keys(key_id),
  signature_hash   VARCHAR(512)  NOT NULL,
  signed_payload   JSONB         NOT NULL,
  signed_at        TIMESTAMPTZ   DEFAULT NOW(),
  signer_user_id   BIGINT        REFERENCES users(user_id)
);
CREATE RULE cert_signatures_no_update AS ON UPDATE TO cert_signatures DO INSTEAD NOTHING;
CREATE RULE cert_signatures_no_delete AS ON DELETE TO cert_signatures DO INSTEAD NOTHING;

CREATE TABLE navigator_applications (
  application_id   BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id          BIGINT        NOT NULL REFERENCES users(user_id),
  specialization   VARCHAR(120),
  experience_years SMALLINT,
  motivation       TEXT,
  portfolio_url    VARCHAR(255),
  status           VARCHAR(20)   DEFAULT 'pending'
                     CHECK (status IN ('pending','approved','rejected')),
  reviewed_by      BIGINT        REFERENCES users(user_id),
  reviewed_at      TIMESTAMPTZ,
  notes            TEXT,
  created_at       TIMESTAMPTZ   DEFAULT NOW()
);

-- ============================================================
-- GROUP 20 — COMPLIANCE & FINANCIAL AUDIT
-- ============================================================

CREATE TABLE financial_audit (
  audit_id        BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  event_type      VARCHAR(60)   NOT NULL,
  user_id         BIGINT        REFERENCES users(user_id),
  transaction_id  BIGINT        REFERENCES transactions(transaction_id),
  invoice_id      BIGINT        REFERENCES invoices(invoice_id),
  amount          NUMERIC(12,2) NOT NULL,
  currency        VARCHAR(10)   DEFAULT 'RWF',
  tax_rate        NUMERIC(5,2)  DEFAULT 0,
  tax_amount      NUMERIC(10,2) DEFAULT 0,
  gross_amount    NUMERIC(12,2),
  net_amount      NUMERIC(12,2),
  country_code    CHAR(2)       DEFAULT 'RW',
  gateway_ref     VARCHAR(100),
  description     TEXT,
  fiscal_year     SMALLINT,
  fiscal_month    SMALLINT,
  recorded_by     VARCHAR(40)   DEFAULT 'system',
  created_at      TIMESTAMPTZ   DEFAULT NOW()
);
CREATE RULE financial_audit_no_update AS ON UPDATE TO financial_audit DO INSTEAD NOTHING;
CREATE RULE financial_audit_no_delete AS ON DELETE TO financial_audit DO INSTEAD NOTHING;

CREATE TABLE tax_config (
  config_id          BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  country_code       CHAR(2)      NOT NULL UNIQUE,
  country_name       VARCHAR(100) NOT NULL,
  vat_rate           NUMERIC(5,2) DEFAULT 0,
  withholding_rate   NUMERIC(5,2) DEFAULT 0,
  filing_frequency   VARCHAR(20)  DEFAULT 'monthly',
  authority_name     VARCHAR(100),
  is_active          BOOLEAN      DEFAULT true,
  created_at         TIMESTAMPTZ  DEFAULT NOW()
);
INSERT INTO tax_config (country_code, country_name, vat_rate, withholding_rate, filing_frequency, authority_name) VALUES
  ('RW','Rwanda',   18.0,3.0,'monthly',  'Rwanda Revenue Authority (RRA)'),
  ('UG','Uganda',   18.0,6.0,'monthly',  'Uganda Revenue Authority (URA)'),
  ('KE','Kenya',    16.0,5.0,'monthly',  'Kenya Revenue Authority (KRA)'),
  ('TZ','Tanzania', 18.0,5.0,'monthly',  'Tanzania Revenue Authority (TRA)'),
  ('BI','Burundi',  18.0,0.0,'quarterly','Office Burundais des Recettes (OBR)');

CREATE TABLE tax_reminders (
  reminder_id    BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  country_code   CHAR(2)       NOT NULL REFERENCES tax_config(country_code),
  period_label   VARCHAR(30)   NOT NULL,
  due_date       DATE          NOT NULL,
  total_revenue  NUMERIC(12,2),
  total_tax      NUMERIC(12,2),
  status         VARCHAR(20)   DEFAULT 'pending'
                   CHECK (status IN ('pending','filed','paid')),
  filed_at       TIMESTAMPTZ,
  filed_by       BIGINT        REFERENCES users(user_id),
  notes          TEXT,
  created_at     TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE security_audit (
  sec_audit_id   BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  event_type     VARCHAR(80)   NOT NULL,
  user_id        BIGINT        REFERENCES users(user_id),
  performed_by   BIGINT        REFERENCES users(user_id),
  ip_address     INET,
  user_agent     TEXT,
  resource_type  VARCHAR(60),
  resource_id    BIGINT,
  old_value      JSONB,
  new_value      JSONB,
  risk_level     VARCHAR(10)   DEFAULT 'low'
                   CHECK (risk_level IN ('low','medium','high','critical')),
  proxy_detected BOOLEAN       DEFAULT false,
  vpn_detected   BOOLEAN       DEFAULT false,
  tor_detected   BOOLEAN       DEFAULT false,
  is_flagged     BOOLEAN       DEFAULT false,
  created_at     TIMESTAMPTZ   DEFAULT NOW()
);
CREATE RULE security_audit_no_update AS ON UPDATE TO security_audit DO INSTEAD NOTHING;
CREATE RULE security_audit_no_delete AS ON DELETE TO security_audit DO INSTEAD NOTHING;

CREATE TABLE content_reports (
  report_id      BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  reported_by    BIGINT        NOT NULL REFERENCES users(user_id),
  resource_type  VARCHAR(60)   NOT NULL,
  resource_id    BIGINT        NOT NULL,
  reason         VARCHAR(60)   NOT NULL,
  details        TEXT,
  status         VARCHAR(20)   DEFAULT 'pending'
                   CHECK (status IN ('pending','reviewed','dismissed','actioned')),
  resolved_by    BIGINT        REFERENCES users(user_id),
  resolved_at    TIMESTAMPTZ,
  created_at     TIMESTAMPTZ   DEFAULT NOW()
);

-- ============================================================
-- GROUP 21 — STATUS & INCIDENTS
-- ============================================================

CREATE TABLE status_incidents (
  id                BIGSERIAL          PRIMARY KEY,
  title             TEXT               NOT NULL,
  description       TEXT,
  severity          incident_severity  NOT NULL DEFAULT 'minor',
  started_at        TIMESTAMPTZ        NOT NULL DEFAULT NOW(),
  resolved_at       TIMESTAMPTZ,
  resolution_notes  TEXT,
  created_by        BIGINT             REFERENCES users(user_id),
  created_at        TIMESTAMPTZ        NOT NULL DEFAULT NOW()
);

CREATE TABLE status_updates (
  id           BIGSERIAL        PRIMARY KEY,
  incident_id  BIGINT           NOT NULL REFERENCES status_incidents(id) ON DELETE CASCADE,
  message      TEXT             NOT NULL,
  status       incident_status  NOT NULL DEFAULT 'investigating',
  posted_at    TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  posted_by    BIGINT           REFERENCES users(user_id)
);

-- ============================================================
-- GROUP 22 — TALENT & ORGANIZATIONS (Phase 2 — schema reserved)
-- ============================================================

CREATE TABLE organizations (
  org_id        BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name          VARCHAR(255)  NOT NULL,
  slug          VARCHAR(80)   NOT NULL UNIQUE,
  description   TEXT,
  website       VARCHAR(255),
  country_code  CHAR(2),
  is_verified   BOOLEAN       DEFAULT false,
  verified_at   TIMESTAMPTZ,
  created_by    BIGINT        REFERENCES users(user_id),
  created_at    TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE org_agreements (
  agreement_id  BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  org_id        BIGINT        NOT NULL REFERENCES organizations(org_id),
  agreed_by     BIGINT        REFERENCES users(user_id),
  terms_version VARCHAR(20)   NOT NULL,
  agreed_at     TIMESTAMPTZ   DEFAULT NOW(),
  is_active     BOOLEAN       DEFAULT true
);

CREATE TABLE talent_reaches (
  reach_id      BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  org_id        BIGINT        NOT NULL REFERENCES organizations(org_id),
  user_id       BIGINT        NOT NULL REFERENCES users(user_id),
  message       TEXT,
  status        reach_status  DEFAULT 'pending',
  sent_at       TIMESTAMPTZ   DEFAULT NOW(),
  responded_at  TIMESTAMPTZ,
  UNIQUE (org_id, user_id)
);

-- ============================================================
-- GROUP 23 — REALM LEADERBOARD (weekly snapshot)
-- ============================================================

CREATE TABLE realm_leaderboard (
  entry_id       BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  realm_id       INT           NOT NULL REFERENCES realms(realm_id),
  user_id        BIGINT        NOT NULL REFERENCES users(user_id),
  week_start     DATE          NOT NULL,
  builds_count   INT           DEFAULT 0,
  sparks_received NUMERIC(12,2) DEFAULT 0,
  reactions_received INT       DEFAULT 0,
  rank           SMALLINT,
  created_at     TIMESTAMPTZ   DEFAULT NOW(),
  UNIQUE (realm_id, user_id, week_start)
);

-- ============================================================
-- ALL INDEXES
-- ============================================================
CREATE INDEX idx_users_email              ON users(email);
CREATE INDEX idx_users_username           ON users(username);
CREATE INDEX idx_users_status             ON users(account_status);
CREATE INDEX idx_users_role               ON users(role_id);
CREATE INDEX idx_builds_user              ON builds(user_id);
CREATE INDEX idx_builds_published         ON builds(is_published, is_private);
CREATE INDEX idx_builds_realm             ON builds(realm_id);
CREATE INDEX idx_content_events_build     ON content_events(build_id, event_version);
CREATE INDEX idx_transactions_user        ON transactions(user_id);
CREATE INDEX idx_transactions_status      ON transactions(status);
CREATE INDEX idx_liquidity_ledger_user    ON liquidity_ledger(user_id, created_at DESC);
CREATE INDEX idx_signals_user_unread      ON signals(user_id, is_read);
CREATE INDEX idx_activity_user            ON activity_logs(user_id);
CREATE INDEX idx_activity_session         ON activity_logs(session_id);
CREATE INDEX idx_activity_created         ON activity_logs(created_at DESC);
CREATE INDEX idx_activity_resource        ON activity_logs(resource_type, resource_id);
CREATE INDEX idx_nekt_from                ON nekt_connections(from_user_id);
CREATE INDEX idx_nekt_to                  ON nekt_connections(to_user_id);
CREATE INDEX idx_reset_token              ON password_reset_tokens(token);
CREATE INDEX idx_verify_token             ON email_verify_tokens(token);
CREATE INDEX idx_refresh_token_hash       ON refresh_tokens(token_hash);
CREATE INDEX idx_login_attempts_ident     ON login_attempts(identifier, attempted_at DESC);
CREATE INDEX idx_assessment_attempts      ON assessment_attempts(user_id, la_id);
CREATE INDEX idx_sparks_to_user           ON sparks(to_user_id);
CREATE INDEX idx_mini_jobs_status         ON mini_jobs(status, is_members_only);
CREATE INDEX idx_krew_members             ON krew_members(krew_id);
CREATE INDEX idx_marks_featured           ON marks(is_featured, is_approved);
CREATE INDEX idx_carousel_order           ON homepage_carousel(slot_order, is_active);
CREATE INDEX idx_translations_lang        ON translations(lang_code, key);
CREATE INDEX idx_stances_user             ON stances(user_id, is_published);
CREATE INDEX idx_kompile_owner            ON kompile_projects(owner_id);
CREATE INDEX idx_kompile_chapters         ON kompile_chapters(kompile_id, chapter_number);
CREATE INDEX idx_content_reports          ON content_reports(status, resource_type);
CREATE INDEX idx_certifications_user      ON certifications(user_id);
CREATE INDEX idx_financial_audit_date     ON financial_audit(created_at DESC);
CREATE INDEX idx_financial_audit_fiscal   ON financial_audit(fiscal_year, fiscal_month);
CREATE INDEX idx_security_audit_date      ON security_audit(created_at DESC);
CREATE INDEX idx_security_audit_risk      ON security_audit(risk_level, is_flagged);
CREATE INDEX idx_user_interests           ON user_interests(user_id, score DESC);
CREATE INDEX idx_server_errors_created    ON server_errors(created_at DESC);
CREATE INDEX idx_server_errors_user       ON server_errors(user_id);
CREATE INDEX idx_server_errors_code       ON server_errors(error_code);
CREATE INDEX idx_status_updates_incident  ON status_updates(incident_id);
CREATE INDEX idx_realm_leaderboard_week   ON realm_leaderboard(realm_id, week_start, rank);
CREATE INDEX idx_talent_reaches_org       ON talent_reaches(org_id, status);

-- ============================================================
-- SEED — DEFAULT ADMIN
-- ============================================================
-- Default password hash = 'ChangeMe2026!' — change immediately after first run
INSERT INTO users (firstname, lastname, username, email, telephone, role_id, nationality_id, primary_pursuit_id, password_hash, email_verified, account_status)
VALUES ('InConnect','Admin','ic_admin','admin@inconnect.com','250780000000',5,1,1,
        '$2b$12$K8GWJXhRFb0qvuDi7M.JMeyG2s5VWRPyJVJWKEoKzQnNt7u3Cd9jG',true,'active');

INSERT INTO user_identity (user_id, display_uid, is_verified, verified_at)
VALUES (1,'ICADMIN0001',true,NOW());

INSERT INTO user_profile    (user_id) VALUES (1);
INSERT INTO user_liquidity  (user_id) VALUES (1);
INSERT INTO user_controls   (user_id) VALUES (1);
INSERT INTO user_engagement_scores (user_id) VALUES (1);

-- ============================================================
-- GRANTS
-- ============================================================
GRANT ALL ON ALL TABLES    IN SCHEMA public TO nekt_keeper;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO nekt_keeper;
