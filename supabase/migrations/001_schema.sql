-- ============================================================================
-- CAKETATTVA — Phase 1 Database Schema (001_schema.sql)
-- Complete PostgreSQL schema for D2C Artisanal Patisserie & Bespoke Cake Studio
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.staff_role AS ENUM (
    'super_admin',
    'store_manager',
    'product_manager',
    'order_manager',
    'delivery_staff',
    'accountant'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.order_status AS ENUM (
    'pending_payment',
    'pending_design_review',
    'confirmed',
    'baking',
    'decorating',
    'ready',
    'out_for_delivery',
    'delivered',
    'cancelled',
    'rejected'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_method AS ENUM ('razorpay', 'cod');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_status AS ENUM (
    'pending',
    'authorized',
    'captured',
    'failed',
    'refunded',
    'partially_refunded',
    'cod_pending',
    'cod_collected'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.fulfillment_type AS ENUM ('delivery', 'pickup');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.dietary_type AS ENUM ('egg', 'eggless');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.design_review_status AS ENUM (
    'not_required',
    'pending',
    'approved',
    'rejected'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- 2. UTILITY TRIGGER FUNCTION (updated_at)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. PROFILES & RBAC STAFF MEMBERS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT UNIQUE,
  phone TEXT,
  avatar_url TEXT,
  preferred_locale TEXT NOT NULL DEFAULT 'en' CHECK (preferred_locale IN ('en', 'kn', 'hi')),
  loyalty_points INTEGER NOT NULL DEFAULT 0 CHECK (loyalty_points >= 0),
  referral_code TEXT UNIQUE,
  referred_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.staff_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.staff_role NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_zone_ids UUID[] NOT NULL DEFAULT '{}',
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_staff_members_updated_at
  BEFORE UPDATE ON public.staff_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_staff_members_user_role ON public.staff_members(user_id, role) WHERE is_active = TRUE;

-- ----------------------------------------------------------------------------
-- 4. CONFIGURABLE BUSINESS SETTINGS (No hardcoded GSTIN/FSSAI/rates/pincodes)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.business_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  brand_name TEXT NOT NULL DEFAULT 'CAKETATTVA',
  tagline TEXT NOT NULL DEFAULT 'THE CAKE EXPERIENCE',
  support_email TEXT,
  support_phone TEXT,
  whatsapp_number TEXT,
  store_address TEXT,
  store_city TEXT,
  store_state TEXT,
  store_pincode TEXT,

  -- Tax & Legal Compliance (explicitly configurable, off/null until verified)
  is_gst_registered BOOLEAN NOT NULL DEFAULT FALSE,
  gstin TEXT,
  fssai_number TEXT,
  legal_entity_name TEXT,
  invoice_prefix TEXT NOT NULL DEFAULT 'CT',
  invoice_fy_label TEXT NOT NULL DEFAULT '2026-27',
  next_invoice_seq INTEGER NOT NULL DEFAULT 1 CHECK (next_invoice_seq >= 1),
  hsn_cakes TEXT NOT NULL DEFAULT '1905',
  hsn_chocolates TEXT NOT NULL DEFAULT '1806',
  default_gst_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (default_gst_rate_pct >= 0 AND default_gst_rate_pct <= 28),
  chocolates_gst_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (chocolates_gst_rate_pct >= 0 AND chocolates_gst_rate_pct <= 28),
  prices_include_tax BOOLEAN NOT NULL DEFAULT TRUE,

  -- Payment & COD Rules
  cod_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  cod_max_order_amount NUMERIC(10,2) NOT NULL DEFAULT 2000.00 CHECK (cod_max_order_amount >= 0),
  cod_blocked_for_custom BOOLEAN NOT NULL DEFAULT TRUE,

  -- Delivery & Operations
  free_delivery_threshold NUMERIC(10,2) NOT NULL DEFAULT 1499.00 CHECK (free_delivery_threshold >= 0),
  default_delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 99.00 CHECK (default_delivery_fee >= 0),
  midnight_slot_surcharge NUMERIC(10,2) NOT NULL DEFAULT 199.00 CHECK (midnight_slot_surcharge >= 0),
  daily_kitchen_capacity INTEGER NOT NULL DEFAULT 40 CHECK (daily_kitchen_capacity >= 1),

  -- Tattva Rewards & Referrals
  loyalty_points_per_100 INTEGER NOT NULL DEFAULT 10 CHECK (loyalty_points_per_100 >= 0),
  loyalty_point_value_inr NUMERIC(6,2) NOT NULL DEFAULT 1.00 CHECK (loyalty_point_value_inr >= 0),
  referral_bonus_inr NUMERIC(8,2) NOT NULL DEFAULT 150.00 CHECK (referral_bonus_inr >= 0),

  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE TRIGGER trg_business_settings_updated_at
  BEFORE UPDATE ON public.business_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. CATALOG: CATEGORIES, MOODS, PRODUCTS, VARIANTS, ADD-ONS, BANNERS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  description_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  parent_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  category_type TEXT NOT NULL DEFAULT 'primary' CHECK (category_type IN ('primary', 'addon')),
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categories_parent ON public.categories(parent_id);

CREATE TABLE IF NOT EXISTS public.moods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  subtitle_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  image_url TEXT,
  variant TEXT NOT NULL DEFAULT 'light' CHECK (variant IN ('dark', 'light')),
  accent_color TEXT,
  filter_tags TEXT[] NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  sku TEXT NOT NULL UNIQUE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  subcategory_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name_en TEXT NOT NULL,
  name_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  short_tagline_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  description_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  ingredients_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  allergens TEXT[] NOT NULL DEFAULT '{}',
  storage_instructions_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  hsn_code TEXT,
  gst_rate_override NUMERIC(5,2) CHECK (gst_rate_override IS NULL OR (gst_rate_override >= 0 AND gst_rate_override <= 28)),
  base_price NUMERIC(10,2) NOT NULL CHECK (base_price >= 0),
  compare_at_price NUMERIC(10,2) CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
  is_customizable BOOLEAN NOT NULL DEFAULT TRUE,
  requires_photo_upload BOOLEAN NOT NULL DEFAULT FALSE,
  requires_design_review BOOLEAN NOT NULL DEFAULT FALSE,
  allows_cod BOOLEAN NOT NULL DEFAULT TRUE,
  is_eggless_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_egg_available BOOLEAN NOT NULL DEFAULT TRUE,
  eggless_surcharge NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (eggless_surcharge >= 0),
  lead_time_hours INTEGER NOT NULL DEFAULT 4 CHECK (lead_time_hours >= 0),
  same_day_eligible BOOLEAN NOT NULL DEFAULT TRUE,
  daily_stock_limit INTEGER CHECK (daily_stock_limit IS NULL OR daily_stock_limit >= 0),
  stock_remaining INTEGER CHECK (stock_remaining IS NULL OR stock_remaining >= 0),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_hero_flavor BOOLEAN NOT NULL DEFAULT FALSE,
  hero_flavor_label TEXT,
  hero_watermark_word TEXT,
  mood_tags TEXT[] NOT NULL DEFAULT '{}',
  flavor_tags TEXT[] NOT NULL DEFAULT '{}',
  occasion_tags TEXT[] NOT NULL DEFAULT '{}',
  dna_layers JSONB NOT NULL DEFAULT '[]'::jsonb,
  turntable_frames JSONB NOT NULL DEFAULT '[]'::jsonb,
  primary_image_url TEXT,
  gallery_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  rating_avg NUMERIC(3,2) NOT NULL DEFAULT 0.00,
  review_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id, is_active);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products(is_featured, is_hero_flavor) WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  weight_grams INTEGER CHECK (weight_grams IS NULL OR weight_grams > 0),
  servings_text TEXT,
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  compare_at_price NUMERIC(10,2) CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
  sku_suffix TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product ON public.product_variants(product_id);

CREATE TABLE IF NOT EXISTS public.product_addons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  description_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  addon_type TEXT NOT NULL CHECK (addon_type IN ('candle', 'topper', 'card', 'chocolate_sweet')),
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.homepage_banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  placement TEXT NOT NULL CHECK (placement IN ('hero', 'promo_strip', 'footer_cta')),
  eyebrow_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  title_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  subtitle_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  cta_label_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  cta_href TEXT,
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 6. CUSTOMER DATA: ADDRESSES, REMINDERS, WISHLISTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Home',
  recipient_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address_line1 TEXT NOT NULL,
  address_line2 TEXT,
  landmark TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customer_addresses_user ON public.customer_addresses(user_id);

CREATE TABLE IF NOT EXISTS public.celebration_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  person_name TEXT NOT NULL,
  occasion_type TEXT NOT NULL DEFAULT 'Birthday',
  celebration_date DATE NOT NULL,
  notify_days_before INTEGER NOT NULL DEFAULT 3 CHECK (notify_days_before >= 1 AND notify_days_before <= 30),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_celebration_reminders_user ON public.celebration_reminders(user_id);

CREATE TABLE IF NOT EXISTS public.wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

-- ----------------------------------------------------------------------------
-- 7. DELIVERY ZONES, SLOTS & PROMOTIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.delivery_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_name TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL UNIQUE,
  delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (delivery_fee >= 0),
  free_above NUMERIC(10,2),
  same_day_supported BOOLEAN NOT NULL DEFAULT TRUE,
  cod_supported BOOLEAN NOT NULL DEFAULT TRUE,
  estimated_minutes INTEGER NOT NULL DEFAULT 90,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS idx_delivery_zones_pincode ON public.delivery_zones(pincode) WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS public.delivery_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_midnight_slot BOOLEAN NOT NULL DEFAULT FALSE,
  surcharge NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (surcharge >= 0),
  max_orders INTEGER NOT NULL DEFAULT 15 CHECK (max_orders >= 1),
  cutoff_hours_before INTEGER NOT NULL DEFAULT 2 CHECK (cutoff_hours_before >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('flat', 'percent')),
  discount_value NUMERIC(10,2) NOT NULL CHECK (discount_value > 0),
  max_discount NUMERIC(10,2),
  min_order_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  first_order_only BOOLEAN NOT NULL DEFAULT FALSE,
  usage_limit INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0,
  valid_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- ----------------------------------------------------------------------------
-- 8. ORDERS, LINE ITEMS, STATUS HISTORY, PAYMENTS, GST INVOICES
-- ----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START 1001;

CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  guest_email TEXT,
  guest_phone TEXT,
  status public.order_status NOT NULL DEFAULT 'pending_payment',
  fulfillment_type public.fulfillment_type NOT NULL DEFAULT 'delivery',
  delivery_address_snapshot JSONB,
  delivery_pincode TEXT,
  delivery_date DATE NOT NULL,
  delivery_slot_id UUID REFERENCES public.delivery_slots(id) ON DELETE SET NULL,
  delivery_slot_label TEXT,
  assigned_delivery_staff_id UUID REFERENCES public.staff_members(id) ON DELETE SET NULL,
  is_gift BOOLEAN NOT NULL DEFAULT FALSE,
  gift_message TEXT,
  hide_price_on_slip BOOLEAN NOT NULL DEFAULT FALSE,
  customer_gstin TEXT,
  customer_company_name TEXT,
  coupon_code TEXT,
  loyalty_points_used INTEGER NOT NULL DEFAULT 0,
  loyalty_discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  subtotal NUMERIC(10,2) NOT NULL CHECK (subtotal >= 0),
  discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  slot_surcharge NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  tax_cgst NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  tax_sgst NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  tax_igst NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  total_amount NUMERIC(10,2) NOT NULL CHECK (total_amount >= 0),
  payment_method public.payment_method NOT NULL,
  payment_status public.payment_status NOT NULL DEFAULT 'pending',
  requires_design_review BOOLEAN NOT NULL DEFAULT FALSE,
  design_review_status public.design_review_status NOT NULL DEFAULT 'not_required',
  design_review_notes TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_orders_user ON public.orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status, delivery_date);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_staff ON public.orders(assigned_delivery_staff_id, delivery_date);

CREATE OR REPLACE FUNCTION public.assign_order_number()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.order_number IS NULL OR NEW.order_number = '' THEN
    NEW.order_number := 'CT-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(NEXTVAL('public.order_number_seq')::TEXT, 5, '0');
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_orders_assign_number
  BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.assign_order_number();

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  variant_label TEXT,
  dietary_type public.dietary_type NOT NULL DEFAULT 'eggless',
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  unit_price NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
  eggless_surcharge NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  addons_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  addons_total NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  inscription_text TEXT,
  custom_photo_url TEXT,
  custom_builder_spec JSONB,
  hsn_code TEXT,
  tax_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  line_total NUMERIC(10,2) NOT NULL CHECK (line_total >= 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);

CREATE TABLE IF NOT EXISTS public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  from_status public.order_status,
  to_status public.order_status NOT NULL,
  note TEXT,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON public.order_status_history(order_id, created_at);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  provider public.payment_method NOT NULL,
  razorpay_order_id TEXT UNIQUE,
  razorpay_payment_id TEXT UNIQUE,
  razorpay_signature TEXT,
  amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status public.payment_status NOT NULL DEFAULT 'pending',
  refund_id TEXT,
  refund_amount NUMERIC(10,2) DEFAULT 0.00,
  raw_payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_payments_order ON public.payments(order_id);

CREATE TABLE IF NOT EXISTS public.gst_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL UNIQUE,
  order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE RESTRICT,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  seller_legal_name TEXT,
  seller_gstin TEXT,
  seller_state TEXT,
  buyer_name TEXT NOT NULL,
  buyer_gstin TEXT,
  buyer_company TEXT,
  place_of_supply_state TEXT,
  is_interstate BOOLEAN NOT NULL DEFAULT FALSE,
  taxable_value NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  cgst_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  sgst_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  igst_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  pdf_storage_path TEXT,
  emailed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 9. REVIEWS, LOYALTY, SUPPORT, AUDIT LOGS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  author_display_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL,
  is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  is_featured_on_home BOOLEAN NOT NULL DEFAULT FALSE,
  admin_reply TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON public.reviews(product_id, is_approved);

CREATE TABLE IF NOT EXISTS public.loyalty_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  points_delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.support_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 10. AUTH SIGNUP PROFILE SYNC & GUEST-TO-USER ORDER LINKING
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  generated_code TEXT;
BEGIN
  generated_code := 'TATTVA' || UPPER(SUBSTRING(REPLACE(NEW.id::TEXT, '-', '') FROM 1 FOR 6));

  INSERT INTO public.profiles (id, full_name, email, phone, avatar_url, referral_code)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'),
    NEW.email,
    NEW.phone,
    NEW.raw_user_meta_data ->> 'avatar_url',
    generated_code
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(EXCLUDED.email, public.profiles.email),
    full_name = COALESCE(public.profiles.full_name, EXCLUDED.full_name);

  -- Automatic Guest-to-User linking via verified email
  IF NEW.email IS NOT NULL THEN
    UPDATE public.orders
    SET user_id = NEW.id
    WHERE user_id IS NULL
      AND LOWER(guest_email) = LOWER(NEW.email);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 11. STORAGE BUCKETS
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-media', 'product-media', TRUE, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('custom-cake-uploads', 'custom-cake-uploads', FALSE, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('invoices', 'invoices', FALSE, 10485760, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;
