-- Added date_of_birth to users (exists in app code, missing from DB)
ALTER TABLE users ADD COLUMN IF NOT EXISTS date_of_birth DATE;

-- user_liquidity uses last_updated per schema, but service code
-- also references updated_at — align by adding it as alias
ALTER TABLE user_liquidity ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- user_controls: ai_training_consent already in schema but double-check
-- user_profile: city already in schema — nothing to add

-- user_engagement_scores: verify columns exist
ALTER TABLE user_engagement_scores
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sessions_30d   SMALLINT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS actions_30d    INT      DEFAULT 0,
  ADD COLUMN IF NOT EXISTS quality_score  NUMERIC(4,3) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS computed_at    TIMESTAMPTZ DEFAULT NOW();
