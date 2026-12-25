BEGIN;

ALTER TABLE service_requests
  ADD COLUMN IF NOT EXISTS preferred_time TIME,
  ADD COLUMN IF NOT EXISTS additional_notes TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS provider_profiles_price_idx ON provider_profiles (indicative_price);

COMMIT;
