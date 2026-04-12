CREATE TABLE IF NOT EXISTS data_requests (
  request_id    BIGINT       PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id       BIGINT       NOT NULL REFERENCES users(user_id),
  request_type  VARCHAR(30)  NOT NULL
                  CHECK (request_type IN ('access','erasure','portability','rectification','restrict','object')),
  status        VARCHAR(20)  DEFAULT 'pending'
                  CHECK (status IN ('pending','in_progress','completed','denied')),
  details       TEXT,
  denial_reason TEXT,
  requested_at  TIMESTAMPTZ  DEFAULT NOW(),
  due_at        TIMESTAMPTZ,
  completed_at  TIMESTAMPTZ,
  handled_by    BIGINT       REFERENCES users(user_id)
);

CREATE INDEX IF NOT EXISTS idx_data_requests_user   ON data_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_data_requests_status ON data_requests(status, due_at);

GRANT ALL ON TABLE data_requests TO nekt_keeper;
GRANT ALL ON SEQUENCE data_requests_request_id_seq TO nekt_keeper;
