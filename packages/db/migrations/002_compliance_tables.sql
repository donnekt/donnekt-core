-- Compliance tables required by Rwanda Law 058/2021 and EAC data protection frameworks
-- Run after 001_initial.sql

CREATE TABLE data_requests (
  request_id    BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id       BIGINT       NOT NULL REFERENCES users(user_id),
  request_type  VARCHAR(30)  NOT NULL
                  CHECK (request_type IN ('access','erasure','portability','rectification','restrict','object')),
  status        VARCHAR(20)  DEFAULT 'pending'
                  CHECK (status IN ('pending','in_progress','completed','denied')),
  details       TEXT,
  denial_reason TEXT,
  requested_at  TIMESTAMPTZ  DEFAULT NOW(),
  due_at        TIMESTAMPTZ  GENERATED ALWAYS AS (requested_at + INTERVAL '30 days') STORED,
  completed_at  TIMESTAMPTZ,
  handled_by    BIGINT       REFERENCES users(user_id)
);
CREATE INDEX idx_data_requests_user   ON data_requests(user_id);
CREATE INDEX idx_data_requests_status ON data_requests(status, due_at);

CREATE TABLE consent_log (
  log_id        BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id       BIGINT       NOT NULL REFERENCES users(user_id),
  consent_type  VARCHAR(60)  NOT NULL,
  action        VARCHAR(10)  NOT NULL CHECK (action IN ('granted','revoked','updated')),
  version       VARCHAR(20),
  ip_address    INET,
  user_agent    TEXT,
  metadata      JSONB,
  created_at    TIMESTAMPTZ  DEFAULT NOW()
);
CREATE RULE consent_log_no_update AS ON UPDATE TO consent_log DO INSTEAD NOTHING;
CREATE RULE consent_log_no_delete AS ON DELETE TO consent_log DO INSTEAD NOTHING;
CREATE INDEX idx_consent_log_user ON consent_log(user_id, consent_type);

CREATE TABLE breach_notifications (
  notification_id    BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  incident_id        BIGINT       NOT NULL REFERENCES status_incidents(id),
  recipient_type     VARCHAR(20)  NOT NULL
                       CHECK (recipient_type IN ('ncsa','odpc','pdpo','user','internal')),
  recipient_ref      VARCHAR(120),
  channel            VARCHAR(20)  CHECK (channel IN ('email','portal','sms','letter')),
  sent_at            TIMESTAMPTZ,
  confirmed_at       TIMESTAMPTZ,
  suppressed         BOOLEAN      DEFAULT false,
  suppression_reason TEXT,
  created_at         TIMESTAMPTZ  DEFAULT NOW()
);
CREATE INDEX idx_breach_notifications_incident ON breach_notifications(incident_id);

CREATE TABLE policy_versions (
  version_id         BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  policy_type        VARCHAR(40)  NOT NULL
                       CHECK (policy_type IN ('privacy','terms','cookie','ai_usage')),
  version_number     VARCHAR(20)  NOT NULL,
  published_at       TIMESTAMPTZ  DEFAULT NOW(),
  is_current         BOOLEAN      DEFAULT false,
  summary_of_changes TEXT,
  full_text_path     VARCHAR(255),
  UNIQUE (policy_type, version_number)
);

INSERT INTO policy_versions (policy_type, version_number, is_current, summary_of_changes) VALUES
  ('privacy',  '1.0', true, 'Initial publication'),
  ('terms',    '1.0', true, 'Initial publication'),
  ('cookie',   '1.0', true, 'Initial publication'),
  ('ai_usage', '1.0', true, 'Initial publication');

GRANT ALL ON TABLE data_requests        TO nekt_keeper;
GRANT ALL ON TABLE consent_log          TO nekt_keeper;
GRANT ALL ON TABLE breach_notifications TO nekt_keeper;
GRANT ALL ON TABLE policy_versions      TO nekt_keeper;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO nekt_keeper;
