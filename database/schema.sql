-- =============================================================================
-- AMS PRODUCTS — PRODUCTION DATABASE SCHEMA (PostgreSQL / Supabase Ready)
-- =============================================================================
-- Covers:
--   1. Admin authentication & roles
--   2. Store settings & payment gateway configurations
--   3. Product categories & catalog
--   4. Product media (thumbnails, screenshots gallery, demo videos)
--   5. Version changelogs
--   6. Orders & payment webhook records (one-time full-access purchases)
--   7. Release alert newsletter subscribers
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Auto-update updated_at timestamp trigger
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- -----------------------------------------------------------------------------
-- 1. ADMINS (Use Supabase Auth in production or hash passwords with Argon2/bcrypt)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           TEXT NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  full_name       TEXT NOT NULL,
  role            TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'editor')),
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_admins_updated_at
  BEFORE UPDATE ON admins
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. STORE SETTINGS (Singleton config row)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS store_settings (
  id                INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  brand_name        TEXT NOT NULL DEFAULT 'AMS Products',
  tagline           TEXT NOT NULL DEFAULT 'Software Showcase',
  announcement      TEXT,
  contact_email     TEXT,
  default_currency  TEXT NOT NULL DEFAULT 'USD',
  trending_tags     TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_store_settings_updated_at
  BEFORE UPDATE ON store_settings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. PAYMENT METHODS / PROVIDERS
-- Note: NEVER store secret API keys or webhook secrets in client-accessible tables.
--       Keep secrets in server environment variables (.env / Vault).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payment_providers (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code                TEXT NOT NULL UNIQUE CHECK (
                        code IN ('stripe', 'razorpay', 'lemonsqueezy', 'gumroad', 'dodo', 'custom')
                      ),
  display_name        TEXT NOT NULL,
  is_enabled          BOOLEAN NOT NULL DEFAULT FALSE,
  is_default          BOOLEAN NOT NULL DEFAULT FALSE,
  mode                TEXT NOT NULL DEFAULT 'test' CHECK (mode IN ('test', 'live')),
  public_key          TEXT,         -- e.g. Stripe pk_live_... or Razorpay rzp_live_...
  checkout_base_url   TEXT,         -- e.g. https://yourstore.lemonsqueezy.com/buy/
  supported_currencies TEXT[] NOT NULL DEFAULT ARRAY['USD']::TEXT[],
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_payment_providers_updated_at
  BEFORE UPDATE ON payment_providers
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. CATEGORIES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT NOT NULL UNIQUE,
  label       TEXT NOT NULL,
  sort_order  INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 5. PRODUCTS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug              TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  short_title       TEXT NOT NULL,
  category_id       UUID REFERENCES categories(id) ON DELETE SET NULL,
  tagline           TEXT NOT NULL,
  description_html  TEXT,           -- Supports inline uploaded images anywhere in content
  badge             TEXT,           -- New, Bestseller, Featured, Updated, Deal, Free
  badge_type        TEXT,           -- new, hot, featured, updated, deal, free
  is_featured       BOOLEAN NOT NULL DEFAULT FALSE,
  is_published      BOOLEAN NOT NULL DEFAULT TRUE,

  -- Simple one-time full-access pricing
  price_cents       INT NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
  original_price_cents INT CHECK (original_price_cents IS NULL OR original_price_cents >= 0),
  currency          TEXT NOT NULL DEFAULT 'USD',

  -- Links & delivery
  thumbnail_url     TEXT,
  demo_url          TEXT,
  demo_video_url    TEXT,           -- MP4/WebM URL (S3/R2/Supabase Storage) or YouTube/Vimeo/Loom
  docs_url          TEXT,
  buy_url           TEXT,           -- Direct hosted checkout link (optional fallback)
  download_file_key TEXT,           -- Private object storage key for .zip delivery after payment
  payment_provider_id UUID REFERENCES payment_providers(id) ON DELETE SET NULL,
  external_price_id TEXT,           -- e.g. Stripe price_... or Lemon Squeezy variant ID

  -- Version & metadata
  version           TEXT NOT NULL DEFAULT 'v1.0.0',
  release_date      DATE DEFAULT CURRENT_DATE,
  file_size         TEXT,
  included_text     TEXT DEFAULT 'Full source code + docs + updates',
  rating            NUMERIC(2,1) NOT NULL DEFAULT 5.0 CHECK (rating >= 0 AND rating <= 5),
  review_count      INT NOT NULL DEFAULT 0,
  download_count    INT NOT NULL DEFAULT 0,

  features          TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  tech_stack        TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  compatibility     TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  tags              TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],

  created_by        UUID REFERENCES admins(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_published_featured ON products(is_published, is_featured);
CREATE INDEX IF NOT EXISTS idx_products_tags ON products USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_products_release_date ON products(release_date DESC);

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. PRODUCT MEDIA (Screenshots gallery, demo videos, inline description images)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS product_media (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  media_type    TEXT NOT NULL CHECK (media_type IN ('screenshot', 'video', 'inline_image')),
  url           TEXT NOT NULL,      -- Public CDN URL (Supabase Storage / Cloudflare R2 / S3)
  storage_key   TEXT,               -- Object storage key for cleanup on delete
  caption       TEXT,
  mime_type     TEXT,
  file_size_bytes BIGINT,
  sort_order    INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_media_product ON product_media(product_id, media_type, sort_order);

-- -----------------------------------------------------------------------------
-- 7. PRODUCT CHANGELOGS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS product_changelogs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  version       TEXT NOT NULL,
  release_date  DATE NOT NULL DEFAULT CURRENT_DATE,
  notes         TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_changelogs_product ON product_changelogs(product_id, release_date DESC);

-- -----------------------------------------------------------------------------
-- 8. ORDERS (One-time purchases + secure download tracking)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number          TEXT NOT NULL UNIQUE,
  product_id            UUID REFERENCES products(id) ON DELETE SET NULL,
  provider_code         TEXT NOT NULL, -- stripe, razorpay, lemonsqueezy, gumroad, dodo
  provider_payment_id   TEXT UNIQUE,
  customer_email        TEXT NOT NULL,
  customer_name         TEXT,
  amount_cents          INT NOT NULL CHECK (amount_cents >= 0),
  currency              TEXT NOT NULL DEFAULT 'USD',
  status                TEXT NOT NULL DEFAULT 'pending' CHECK (
                          status IN ('pending', 'paid', 'failed', 'refunded')
                        ),
  download_token        TEXT UNIQUE,   -- Short-lived token for signed .zip download endpoint
  download_expires_at   TIMESTAMPTZ,
  downloaded_times      INT NOT NULL DEFAULT 0,
  paid_at               TIMESTAMPTZ,
  metadata              JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_product ON orders(product_id);

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. NEWSLETTER SUBSCRIBERS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT NOT NULL UNIQUE,
  source        TEXT DEFAULT 'footer',
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 10. INITIAL SEED DEFAULTS
-- -----------------------------------------------------------------------------
INSERT INTO store_settings (id, brand_name, tagline, announcement, contact_email, trending_tags)
VALUES (
  1,
  'AMS Products',
  'Software Showcase',
  'One-time purchase — full access, clean source code, live demos & instant downloads.',
  'support@amsproducts.com',
  ARRAY['SaaS', 'CRM', 'Flutter', 'Electron', 'AI', 'POS', 'Next.js', 'REST API']
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO categories (slug, label, sort_order) VALUES
  ('web-apps', 'Web Apps', 1),
  ('mobile-apps', 'Mobile Apps', 2),
  ('desktop', 'Desktop Software', 3),
  ('apis-scripts', 'APIs & Scripts', 4),
  ('ui-kits', 'UI Kits', 5)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO payment_providers (code, display_name, is_enabled, is_default, supported_currencies) VALUES
  ('lemonsqueezy', 'Lemon Squeezy', TRUE, TRUE, ARRAY['USD', 'EUR', 'GBP', 'INR']),
  ('stripe', 'Stripe Checkout', FALSE, FALSE, ARRAY['USD', 'EUR', 'GBP', 'INR']),
  ('razorpay', 'Razorpay', FALSE, FALSE, ARRAY['INR', 'USD']),
  ('gumroad', 'Gumroad', FALSE, FALSE, ARRAY['USD']),
  ('dodo', 'Dodo Payments', FALSE, FALSE, ARRAY['USD', 'INR'])
ON CONFLICT (code) DO NOTHING;
