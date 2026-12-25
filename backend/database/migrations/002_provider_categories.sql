BEGIN;

CREATE TABLE IF NOT EXISTS provider_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT provider_categories_provider_category_unique UNIQUE (provider_id, category_id)
);

CREATE INDEX IF NOT EXISTS provider_categories_category_idx ON provider_categories (category_id);

COMMIT;
