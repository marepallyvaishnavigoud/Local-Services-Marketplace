CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('customer', 'provider')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_email_unique UNIQUE (email)
);

CREATE TABLE IF NOT EXISTS provider_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  service_areas TEXT[] NOT NULL DEFAULT '{}',
  indicative_price NUMERIC(12, 2) CHECK (indicative_price IS NULL OR indicative_price >= 0),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS provider_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT provider_categories_provider_category_unique UNIQUE (provider_id, category_id)
);

CREATE TABLE IF NOT EXISTS service_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  provider_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  description TEXT NOT NULL,
  service_address TEXT NOT NULL,
  requested_date DATE NOT NULL,
  preferred_time TIME,
  additional_notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'in_progress', 'completed', 'cancelled', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT service_request_distinct_parties CHECK (customer_id <> provider_id)
);

CREATE TABLE IF NOT EXISTS status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  old_status TEXT CHECK (old_status IS NULL OR old_status IN ('pending', 'accepted', 'in_progress', 'completed', 'cancelled', 'rejected')),
  new_status TEXT NOT NULL CHECK (new_status IN ('pending', 'accepted', 'in_progress', 'completed', 'cancelled', 'rejected')),
  reason TEXT,
  changed_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL UNIQUE REFERENCES service_requests(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  provider_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT review_distinct_parties CHECK (customer_id <> provider_id)
);

CREATE INDEX IF NOT EXISTS provider_profiles_available_idx ON provider_profiles (is_available);
CREATE INDEX IF NOT EXISTS provider_profiles_price_idx ON provider_profiles (indicative_price);
CREATE INDEX IF NOT EXISTS provider_profiles_service_areas_idx ON provider_profiles USING GIN (service_areas);
CREATE INDEX IF NOT EXISTS provider_categories_category_idx ON provider_categories (category_id);
CREATE INDEX IF NOT EXISTS service_requests_customer_created_idx ON service_requests (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS service_requests_provider_status_idx ON service_requests (provider_id, status);
CREATE INDEX IF NOT EXISTS service_requests_category_idx ON service_requests (category_id);
CREATE INDEX IF NOT EXISTS status_history_request_changed_idx ON status_history (request_id, changed_at DESC);
CREATE INDEX IF NOT EXISTS reviews_provider_created_idx ON reviews (provider_id, created_at DESC);
CREATE INDEX IF NOT EXISTS status_history_changed_by_idx ON status_history (changed_by);
CREATE INDEX IF NOT EXISTS reviews_customer_created_idx ON reviews (customer_id, created_at DESC);
