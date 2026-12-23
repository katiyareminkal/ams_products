-- =============================================================================
-- AMS PRODUCTS — DEDICATED SCHEMA SETUP (`ams_products`)
-- =============================================================================
-- Safe to run inside an existing Supabase project without touching `public`.
--
-- BEFORE/AFTER RUNNING:
--   1. Go to Project Settings -> Data API (or API) -> Exposed schemas
--      and add `ams_products`, then click Save.
--   2. In Authentication -> Users, create or note your admin user email.
--   3. Run:
--        INSERT INTO ams_products.admins (email, role)
--        VALUES ('your-email@example.com', 'owner');
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS ams_products;
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION ams_products.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. ADMINS (Linked to shared Supabase Auth users)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ams_products.admins (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL UNIQUE,
  role        TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'editor')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper function used by RLS policies
CREATE OR REPLACE FUNCTION ams_products.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM ams_products.admins
    WHERE (user_id = auth.uid() OR lower(email) = lower(auth.jwt() ->> 'email'))
  );
$$;

GRANT EXECUTE ON FUNCTION ams_products.is_admin() TO anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. STORE SETTINGS (Singleton)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ams_products.store_settings (
  id                INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  brand_name        TEXT NOT NULL DEFAULT 'AMS Products',
  tagline           TEXT NOT NULL DEFAULT 'Software Showcase',
  announcement      TEXT DEFAULT 'One-time purchase — full access, clean source code, live demos & instant downloads.',
  contact_email     TEXT DEFAULT 'support@amsproducts.com',
  default_currency  TEXT NOT NULL DEFAULT 'USD',
  trending_tags     TEXT[] NOT NULL DEFAULT ARRAY['SaaS', 'CRM', 'Flutter', 'Electron', 'AI', 'POS', 'Next.js', 'REST API'],
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_store_settings_updated_at ON ams_products.store_settings;
CREATE TRIGGER trg_store_settings_updated_at
  BEFORE UPDATE ON ams_products.store_settings
  FOR EACH ROW EXECUTE FUNCTION ams_products.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. PAYMENT PROVIDERS (Public settings only — keep secrets in Edge Function env)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ams_products.payment_providers (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code                TEXT NOT NULL UNIQUE CHECK (
                        code IN ('lemonsqueezy', 'stripe', 'razorpay', 'gumroad', 'dodo', 'custom')
                      ),
  display_name        TEXT NOT NULL,
  is_enabled          BOOLEAN NOT NULL DEFAULT FALSE,
  is_default          BOOLEAN NOT NULL DEFAULT FALSE,
  mode                TEXT NOT NULL DEFAULT 'test' CHECK (mode IN ('test', 'live')),
  public_key          TEXT DEFAULT '',
  checkout_base_url   TEXT DEFAULT '',
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 4. CATEGORIES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ams_products.categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT NOT NULL UNIQUE,
  label       TEXT NOT NULL,
  sort_order  INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 5. PRODUCTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ams_products.products (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                  TEXT NOT NULL UNIQUE,
  name                  TEXT NOT NULL,
  short_title           TEXT NOT NULL,
  category_slug         TEXT REFERENCES ams_products.categories(slug) ON UPDATE CASCADE ON DELETE SET NULL,
  tagline               TEXT NOT NULL,
  description_html      TEXT DEFAULT '',
  badge                 TEXT DEFAULT '',
  badge_type            TEXT DEFAULT '',
  is_featured           BOOLEAN NOT NULL DEFAULT FALSE,
  is_published          BOOLEAN NOT NULL DEFAULT TRUE,

  price                 NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  original_price        NUMERIC(10,2) CHECK (original_price IS NULL OR original_price >= 0),
  payment_provider      TEXT DEFAULT '',

  thumbnail_url         TEXT DEFAULT '',
  demo_video_url        TEXT DEFAULT '',
  screenshots           TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  demo_url              TEXT DEFAULT '',
  buy_url               TEXT DEFAULT '',
  docs_url              TEXT DEFAULT '',
  download_file_path    TEXT DEFAULT '', -- Private path inside `ams-files` bucket

  version               TEXT NOT NULL DEFAULT 'v1.0.0',
  updated_label         TEXT DEFAULT '',
  release_date          DATE DEFAULT CURRENT_DATE,
  file_size             TEXT DEFAULT '25 MB',
  included_text         TEXT DEFAULT 'Full source code + docs + updates',
  rating                NUMERIC(2,1) NOT NULL DEFAULT 5.0 CHECK (rating >= 0 AND rating <= 5),
  reviews               INT NOT NULL DEFAULT 0,
  sales                 INT NOT NULL DEFAULT 0,

  features              TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  stack                 TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  compatibility         TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  tags                  TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  changelogs            JSONB NOT NULL DEFAULT '[]'::JSONB,

  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ams_products_category_slug ON ams_products.products(category_slug);
CREATE INDEX IF NOT EXISTS idx_ams_products_published_featured ON ams_products.products(is_published, is_featured);

DROP TRIGGER IF EXISTS trg_products_updated_at ON ams_products.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON ams_products.products
  FOR EACH ROW EXECUTE FUNCTION ams_products.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. ORDERS (Created server-side by payment webhook Edge Function)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ams_products.orders (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number          TEXT NOT NULL UNIQUE,
  product_id            UUID REFERENCES ams_products.products(id) ON DELETE SET NULL,
  product_slug          TEXT,
  provider_code         TEXT NOT NULL,
  provider_payment_id   TEXT UNIQUE,
  customer_email        TEXT NOT NULL,
  amount                NUMERIC(10,2) NOT NULL DEFAULT 0,
  currency              TEXT NOT NULL DEFAULT 'USD',
  status                TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
  download_token        TEXT UNIQUE,
  download_expires_at   TIMESTAMPTZ,
  downloaded_times      INT NOT NULL DEFAULT 0,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ams_orders_email ON ams_products.orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_ams_orders_token ON ams_products.orders(download_token);

-- -----------------------------------------------------------------------------
-- 7. NEWSLETTER SUBSCRIBERS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ams_products.newsletter_subscribers (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       TEXT NOT NULL UNIQUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
ALTER TABLE ams_products.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE ams_products.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE ams_products.payment_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE ams_products.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE ams_products.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE ams_products.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE ams_products.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "AMS admins read own" ON ams_products.admins;
CREATE POLICY "AMS admins read own" ON ams_products.admins FOR SELECT USING (ams_products.is_admin());

DROP POLICY IF EXISTS "AMS public read settings" ON ams_products.store_settings;
CREATE POLICY "AMS public read settings" ON ams_products.store_settings FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "AMS admin write settings" ON ams_products.store_settings;
CREATE POLICY "AMS admin write settings" ON ams_products.store_settings FOR ALL USING (ams_products.is_admin()) WITH CHECK (ams_products.is_admin());

DROP POLICY IF EXISTS "AMS public read providers" ON ams_products.payment_providers;
CREATE POLICY "AMS public read providers" ON ams_products.payment_providers FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "AMS admin write providers" ON ams_products.payment_providers;
CREATE POLICY "AMS admin write providers" ON ams_products.payment_providers FOR ALL USING (ams_products.is_admin()) WITH CHECK (ams_products.is_admin());

DROP POLICY IF EXISTS "AMS public read categories" ON ams_products.categories;
CREATE POLICY "AMS public read categories" ON ams_products.categories FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "AMS admin write categories" ON ams_products.categories;
CREATE POLICY "AMS admin write categories" ON ams_products.categories FOR ALL USING (ams_products.is_admin()) WITH CHECK (ams_products.is_admin());

DROP POLICY IF EXISTS "AMS public read products" ON ams_products.products;
CREATE POLICY "AMS public read products" ON ams_products.products FOR SELECT USING (is_published = TRUE OR ams_products.is_admin());
DROP POLICY IF EXISTS "AMS admin write products" ON ams_products.products;
CREATE POLICY "AMS admin write products" ON ams_products.products FOR ALL USING (ams_products.is_admin()) WITH CHECK (ams_products.is_admin());

DROP POLICY IF EXISTS "AMS admin manage orders" ON ams_products.orders;
CREATE POLICY "AMS admin manage orders" ON ams_products.orders FOR ALL USING (ams_products.is_admin()) WITH CHECK (ams_products.is_admin());

DROP POLICY IF EXISTS "AMS public subscribe newsletter" ON ams_products.newsletter_subscribers;
CREATE POLICY "AMS public subscribe newsletter" ON ams_products.newsletter_subscribers FOR INSERT WITH CHECK (TRUE);
DROP POLICY IF EXISTS "AMS admin read newsletter" ON ams_products.newsletter_subscribers;
CREATE POLICY "AMS admin read newsletter" ON ams_products.newsletter_subscribers FOR SELECT USING (ams_products.is_admin());

-- =============================================================================
-- PREFIXED STORAGE BUCKETS (Won't clash with your other app)
-- =============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('ams-media', 'ams-media', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('ams-files', 'ams-files', FALSE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "AMS public read media" ON storage.objects;
CREATE POLICY "AMS public read media" ON storage.objects
  FOR SELECT USING (bucket_id = 'ams-media');

DROP POLICY IF EXISTS "AMS admin write media" ON storage.objects;
CREATE POLICY "AMS admin write media" ON storage.objects
  FOR ALL USING (bucket_id = 'ams-media' AND ams_products.is_admin())
  WITH CHECK (bucket_id = 'ams-media' AND ams_products.is_admin());

DROP POLICY IF EXISTS "AMS admin manage private files" ON storage.objects;
CREATE POLICY "AMS admin manage private files" ON storage.objects
  FOR ALL USING (bucket_id = 'ams-files' AND ams_products.is_admin())
  WITH CHECK (bucket_id = 'ams-files' AND ams_products.is_admin());

-- =============================================================================
-- SEED DEFAULT DATA
-- =============================================================================
INSERT INTO ams_products.store_settings (id, brand_name, tagline, announcement, contact_email)
VALUES (1, 'AMS Products', 'Software Showcase', 'One-time purchase — full access, clean source code, live demos & instant downloads.', 'support@amsproducts.com')
ON CONFLICT (id) DO NOTHING;

INSERT INTO ams_products.categories (slug, label, sort_order) VALUES
  ('web-apps', 'Web Apps', 1),
  ('mobile-apps', 'Mobile Apps', 2),
  ('desktop', 'Desktop Software', 3),
  ('apis-scripts', 'APIs & Scripts', 4),
  ('ui-kits', 'UI Kits', 5)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO ams_products.payment_providers (code, display_name, is_enabled, is_default) VALUES
  ('lemonsqueezy', 'Lemon Squeezy', TRUE, TRUE),
  ('stripe', 'Stripe Checkout', FALSE, FALSE),
  ('razorpay', 'Razorpay', FALSE, FALSE),
  ('gumroad', 'Gumroad', FALSE, FALSE),
  ('dodo', 'Dodo Payments', FALSE, FALSE),
  ('custom', 'Custom Checkout URL', FALSE, FALSE)
ON CONFLICT (code) DO NOTHING;

-- =============================================================================
-- SCHEMA & TABLE GRANTS (RLS policies above still protect every table)
-- =============================================================================
GRANT USAGE ON SCHEMA ams_products TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA ams_products TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA ams_products TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA ams_products GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA ams_products GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
