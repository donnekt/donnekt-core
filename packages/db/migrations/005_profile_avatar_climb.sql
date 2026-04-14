-- Add avatar_url to user_profile for direct access without media_files join
ALTER TABLE user_profile
  ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500);

-- Add current_climb_id denormalized to user_profile for fast reads
ALTER TABLE user_profile
  ADD COLUMN IF NOT EXISTS current_climb_id SMALLINT REFERENCES climbs(climb_id) DEFAULT 1;

-- Seed all existing users with climb 1 (Beginner) as current climb
UPDATE user_profile SET current_climb_id = 1 WHERE current_climb_id IS NULL;

-- user_controls: add broadcast_consent for Foundry (from FOUNDRY.md)
ALTER TABLE user_controls
  ADD COLUMN IF NOT EXISTS broadcast_consent BOOLEAN DEFAULT false;

-- user_liquidity: add future_fund_balance for youth contributors (from FOUNDRY.md)
ALTER TABLE user_liquidity
  ADD COLUMN IF NOT EXISTS future_fund_balance NUMERIC(12,2) DEFAULT 0;

-- site_config: Foundry feature flag
INSERT INTO site_config (key, value, description, is_public)
VALUES ('foundry_enabled', 'false', 'Enable Foundry missions feature', false)
ON CONFLICT (key) DO NOTHING;
