-- GROUP 24 — FOUNDRY (schema reserved, feature flagged off)

CREATE TABLE IF NOT EXISTS foundries (
  foundry_id      BIGINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  title           VARCHAR(255)  NOT NULL,
  brief           TEXT          NOT NULL,
  org_id          BIGINT        REFERENCES organizations(org_id),
  posted_by       BIGINT        NOT NULL REFERENCES users(user_id),
  realm_id        INT           REFERENCES realms(realm_id),
  krew_id         BIGINT        REFERENCES krews(krew_id),
  status          VARCHAR(30)   DEFAULT 'open'
                    CHECK (status IN ('open','assembling','active','review','completed','cancelled')),
  total_reward    NUMERIC(12,2) DEFAULT 0,
  currency        VARCHAR(10)   DEFAULT 'RWF',
  min_members     SMALLINT      DEFAULT 3,
  max_members     SMALLINT      DEFAULT 10,
  min_climb       SMALLINT      DEFAULT 1,
  lead_min_climb  SMALLINT      DEFAULT 3,
  requires_niches JSONB         DEFAULT '[]',
  data_licensable BOOLEAN       DEFAULT false,
  deadline        TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  output_summary  TEXT,
  output_rating   SMALLINT,
  created_at      TIMESTAMPTZ   DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS foundry_members (
  id                       BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  foundry_id               BIGINT       NOT NULL REFERENCES foundries(foundry_id),
  user_id                  BIGINT       NOT NULL REFERENCES users(user_id),
  niche_role               VARCHAR(80),
  is_lead                  BOOLEAN      DEFAULT false,
  reward_share             NUMERIC(5,2) DEFAULT 0,
  broadcast_consent        BOOLEAN      DEFAULT false,
  is_youth_contributor     BOOLEAN      DEFAULT false,
  guardian_broadcast_consent BOOLEAN    DEFAULT false,
  contribution_score       NUMERIC(5,2) DEFAULT 0,
  joined_at                TIMESTAMPTZ  DEFAULT NOW(),
  left_at                  TIMESTAMPTZ,
  UNIQUE (foundry_id, user_id)
);

CREATE TABLE IF NOT EXISTS foundry_process_log (
  log_id          BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  foundry_id      BIGINT       NOT NULL REFERENCES foundries(foundry_id),
  user_id         BIGINT       NOT NULL REFERENCES users(user_id),
  entry_type      VARCHAR(40)  NOT NULL
                    CHECK (entry_type IN
                      ('proposal','objection','decision','rejection','question','solution','note','constraint')),
  body            TEXT         NOT NULL,
  parent_log_id   BIGINT       REFERENCES foundry_process_log(log_id),
  is_key_decision BOOLEAN      DEFAULT false,
  is_licensable   BOOLEAN      DEFAULT false,
  created_at      TIMESTAMPTZ  DEFAULT NOW()
);
CREATE RULE foundry_process_log_no_update AS ON UPDATE TO foundry_process_log DO INSTEAD NOTHING;
CREATE RULE foundry_process_log_no_delete AS ON DELETE TO foundry_process_log DO INSTEAD NOTHING;

CREATE TABLE IF NOT EXISTS foundry_licenses (
  license_id        BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  foundry_id        BIGINT       NOT NULL REFERENCES foundries(foundry_id),
  licensee_org_id   BIGINT       REFERENCES organizations(org_id),
  licensee_name     VARCHAR(120),
  license_fee       NUMERIC(12,2),
  currency          VARCHAR(10)  DEFAULT 'USD',
  revenue_share_pct NUMERIC(5,2) DEFAULT 70,
  terms_summary     TEXT,
  signed_at         TIMESTAMPTZ,
  expires_at        TIMESTAMPTZ,
  royalties_paid    NUMERIC(12,2) DEFAULT 0,
  created_at        TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS summits (
  summit_id     BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  title         VARCHAR(255) NOT NULL,
  description   TEXT,
  location      VARCHAR(255),
  event_date    DATE,
  is_virtual    BOOLEAN      DEFAULT false,
  max_attendees SMALLINT,
  created_by    BIGINT       REFERENCES users(user_id),
  created_at    TIMESTAMPTZ  DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS summit_invitations (
  invitation_id BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  summit_id     BIGINT       NOT NULL REFERENCES summits(summit_id),
  user_id       BIGINT       NOT NULL REFERENCES users(user_id),
  basis         TEXT,
  status        VARCHAR(20)  DEFAULT 'pending'
                  CHECK (status IN ('pending','accepted','declined')),
  responded_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ  DEFAULT NOW(),
  UNIQUE (summit_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_foundries_status   ON foundries(status, realm_id);
CREATE INDEX IF NOT EXISTS idx_foundry_members    ON foundry_members(foundry_id, user_id);
CREATE INDEX IF NOT EXISTS idx_foundry_log        ON foundry_process_log(foundry_id, created_at);
CREATE INDEX IF NOT EXISTS idx_foundry_log_key    ON foundry_process_log(foundry_id, is_key_decision);
CREATE INDEX IF NOT EXISTS idx_summit_invites     ON summit_invitations(summit_id, status);

GRANT ALL ON TABLE foundries,foundry_members,foundry_process_log,
  foundry_licenses,summits,summit_invitations TO nekt_keeper;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO nekt_keeper;
