-- ============================================================================
-- CAKETATTVA — CONSOLIDATED SUPABASE DATABASE SETUP SCRIPT
-- File: database_setup.sql
-- Purpose: Complete PostgreSQL schema, historical order snapshots, RBAC RLS,
--          storage buckets, triggers, and initial seed data for CAKETATTVA.
-- Instructions: Paste and execute directly in the Supabase SQL Editor.
-- ============================================================================

-- ============================================================================
-- SECTION 1: EXTENSIONS & CUSTOM ENUMS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM (
    'customer',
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
    'pending_design_review',
    'confirmed',
    'baking',
    'decorating',
    'ready_for_dispatch',
    'out_for_delivery',
    'delivered',
    'cancelled',
    'refunded'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_status AS ENUM (
    'pending',
    'paid',
    'failed',
    'refunded',
    'partially_refunded'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.payment_method AS ENUM ('razorpay', 'cod');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.fulfillment_type AS ENUM ('home_delivery', 'store_pickup');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.dietary_type AS ENUM ('eggless', 'contains_egg');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.discount_type AS ENUM ('percentage', 'flat');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.notification_channel AS ENUM ('in_app', 'email', 'whatsapp', 'sms');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ============================================================================
-- SECTION 2: CORE IDENTITY, RBAC & CUSTOMER TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  username TEXT UNIQUE,
  email TEXT UNIQUE,
  phone TEXT,
  address TEXT,
  role public.user_role NOT NULL DEFAULT 'customer',
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  loyalty_points INTEGER NOT NULL DEFAULT 0 CHECK (loyalty_points >= 0),
  referral_code TEXT UNIQUE,
  preferred_locale TEXT NOT NULL DEFAULT 'en' CHECK (preferred_locale IN ('en', 'kn', 'hi')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_username_lower
  ON public.profiles (LOWER(username))
  WHERE username IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Home',
  recipient_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address_line1 TEXT NOT NULL,
  address_line2 TEXT,
  landmark TEXT,
  pincode TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.customer_celebrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  person_name TEXT NOT NULL,
  occasion_type TEXT NOT NULL DEFAULT 'Birthday',
  celebration_date DATE NOT NULL,
  notify_days_before INTEGER NOT NULL DEFAULT 3 CHECK (notify_days_before >= 1 AND notify_days_before <= 30),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.staff_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role public.user_role NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  permission_key TEXT NOT NULL,
  can_read BOOLEAN NOT NULL DEFAULT TRUE,
  can_write BOOLEAN NOT NULL DEFAULT FALSE,
  can_delete BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (role, user_id, permission_key)
);


-- ============================================================================
-- SECTION 3: CATALOG, BRANDS/COLLECTIONS, VARIANTS & SUPPLIERS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT,
  description TEXT,
  logo_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  name_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  description TEXT,
  description_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  mood_tag TEXT,
  image_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subcategories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  name_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  description_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  gstin TEXT,
  address TEXT,
  supplied_items_category TEXT,
  payment_terms TEXT,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  subcategory_id UUID REFERENCES public.subcategories(id) ON DELETE SET NULL,
  brand_id UUID REFERENCES public.brands(id) ON DELETE SET NULL,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  name_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  tagline TEXT,
  description TEXT,
  description_i18n JSONB NOT NULL DEFAULT '{}'::jsonb,
  base_mrp NUMERIC(10,2) NOT NULL CHECK (base_mrp >= 0),
  base_price NUMERIC(10,2) NOT NULL CHECK (base_price >= 0),
  hsn_code TEXT,
  gst_rate_id UUID, -- Foreign key attached in Section 4 after gst_rates creation
  dietary_default public.dietary_type NOT NULL DEFAULT 'eggless',
  is_customizable BOOLEAN NOT NULL DEFAULT TRUE,
  requires_design_approval BOOLEAN NOT NULL DEFAULT FALSE,
  lead_time_hours INTEGER NOT NULL DEFAULT 4 CHECK (lead_time_hours >= 0),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  mood_tag TEXT,
  dna_layers JSONB NOT NULL DEFAULT '[]'::jsonb,
  turntable_frames JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku TEXT NOT NULL UNIQUE,
  weight_label TEXT NOT NULL,
  dietary_type public.dietary_type NOT NULL DEFAULT 'eggless',
  flavor_option TEXT,
  color_finish TEXT,
  mrp NUMERIC(10,2) NOT NULL CHECK (mrp >= 0),
  selling_price NUMERIC(10,2) NOT NULL CHECK (selling_price >= 0),
  stock_quantity INTEGER NOT NULL DEFAULT 10 CHECK (stock_quantity >= 0),
  daily_baking_limit INTEGER NOT NULL DEFAULT 20 CHECK (daily_baking_limit >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 3 CHECK (low_stock_threshold >= 0),
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.product_variants ADD COLUMN IF NOT EXISTS image_url TEXT;

CREATE TABLE IF NOT EXISTS public.inventory_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  change_qty INTEGER NOT NULL,
  reason TEXT NOT NULL,
  performed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- SECTION 4: TAX (GST), SHIPPING, COUPONS & BUSINESS SETTINGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.gst_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slab_name TEXT NOT NULL,
  hsn_code TEXT NOT NULL,
  cgst_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (cgst_percent >= 0 AND cgst_percent <= 28),
  sgst_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (sgst_percent >= 0 AND sgst_percent <= 28),
  igst_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (igst_percent >= 0 AND igst_percent <= 28),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (slab_name, hsn_code)
);

-- Link products.gst_rate_id -> gst_rates.id safely
DO $$ BEGIN
  ALTER TABLE public.products
    ADD CONSTRAINT fk_products_gst_rate
    FOREIGN KEY (gst_rate_id) REFERENCES public.gst_rates(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.shipping_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city TEXT NOT NULL,
  pincode TEXT NOT NULL UNIQUE,
  delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (delivery_fee >= 0),
  free_delivery_above NUMERIC(10,2),
  min_lead_time_hours INTEGER NOT NULL DEFAULT 4 CHECK (min_lead_time_hours >= 0),
  cod_allowed BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.delivery_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_label TEXT NOT NULL UNIQUE,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  extra_charge NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (extra_charge >= 0),
  max_orders_per_slot INTEGER NOT NULL DEFAULT 15 CHECK (max_orders_per_slot >= 1),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  discount_type public.discount_type NOT NULL DEFAULT 'percentage',
  discount_value NUMERIC(10,2) NOT NULL CHECK (discount_value > 0),
  min_order_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (min_order_amount >= 0),
  max_discount_amount NUMERIC(10,2),
  usage_limit INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  valid_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.business_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name TEXT NOT NULL DEFAULT 'CAKETATTVA',
  tagline TEXT NOT NULL DEFAULT 'THE CAKE EXPERIENCE',
  legal_business_name TEXT,
  gstin TEXT,
  fssai_number TEXT,
  business_state TEXT,
  business_state_code TEXT,
  address TEXT,
  support_email TEXT,
  support_phone TEXT,
  whatsapp_number TEXT,
  invoice_prefix TEXT NOT NULL DEFAULT 'CT',
  next_invoice_seq INTEGER NOT NULL DEFAULT 1 CHECK (next_invoice_seq >= 1),
  cod_max_order_amount NUMERIC(10,2) NOT NULL DEFAULT 2000.00 CHECK (cod_max_order_amount >= 0),
  allow_guest_checkout BOOLEAN NOT NULL DEFAULT TRUE,
  maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);


-- ============================================================================
-- SECTION 5: ORDERS, HISTORICAL SNAPSHOTS, INVOICES & REVIEWS
-- ============================================================================

CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START 1001;
CREATE SEQUENCE IF NOT EXISTS public.invoice_number_seq START 1;

CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_delivery_staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  fulfillment_type public.fulfillment_type NOT NULL DEFAULT 'home_delivery',
  shipping_address_snapshot JSONB,
  delivery_date DATE NOT NULL,
  delivery_slot_snapshot TEXT,
  subtotal NUMERIC(10,2) NOT NULL CHECK (subtotal >= 0),
  discount_total NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (discount_total >= 0),
  coupon_code_snapshot TEXT,
  delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (delivery_fee >= 0),
  slot_surcharge NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (slot_surcharge >= 0),
  cgst_total NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (cgst_total >= 0),
  sgst_total NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (sgst_total >= 0),
  igst_total NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (igst_total >= 0),
  grand_total NUMERIC(10,2) NOT NULL CHECK (grand_total >= 0),
  payment_method public.payment_method NOT NULL DEFAULT 'razorpay',
  payment_status public.payment_status NOT NULL DEFAULT 'pending',
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  order_status public.order_status NOT NULL DEFAULT 'confirmed',
  is_gift BOOLEAN NOT NULL DEFAULT FALSE,
  gift_message TEXT,
  customer_gstin TEXT,
  customer_company_name TEXT,
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Immutable Historical Order Line Snapshots
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name_snapshot TEXT NOT NULL,
  variant_label_snapshot TEXT,
  hsn_code_snapshot TEXT,
  mrp_snapshot NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  unit_price_snapshot NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  cake_inscription TEXT,
  custom_photo_url TEXT,
  addons_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  cgst_rate_snapshot NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  sgst_rate_snapshot NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  igst_rate_snapshot NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  line_tax_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  line_total NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL UNIQUE,
  order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE RESTRICT,
  invoice_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  seller_details_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  buyer_details_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  tax_summary_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  total_amount NUMERIC(10,2) NOT NULL CHECK (total_amount >= 0),
  pdf_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.product_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT NOT NULL,
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  admin_reply TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- SECTION 6: STOREFRONT CMS, NOTIFICATIONS & AUDIT ACTIVITY LOGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.banners_and_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_type TEXT NOT NULL CHECK (section_type IN ('announcement_bar', 'hero_slide', 'mood_arch', 'promo_banner', 'cta_block')),
  eyebrow TEXT,
  title TEXT NOT NULL,
  subtitle TEXT,
  cta_label TEXT,
  cta_href TEXT,
  image_url TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_role public.user_role,
  channel public.notification_channel NOT NULL DEFAULT 'in_app',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'system',
  reference_id TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role public.user_role,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  old_data JSONB,
  new_data JSONB,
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
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================================
-- SECTION 7: INDEXES, FUNCTIONS & TRIGGERS
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_user ON public.customer_addresses(user_id);
CREATE INDEX IF NOT EXISTS idx_subcategories_cat ON public.subcategories(category_id);
CREATE INDEX IF NOT EXISTS idx_products_cat_sub ON public.products(category_id, subcategory_id, is_active);
CREATE INDEX IF NOT EXISTS idx_products_brand ON public.products(brand_id);
CREATE INDEX IF NOT EXISTS idx_product_images_prod ON public.product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_prod ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_logs_var ON public.inventory_logs(variant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_shipping_zones_pincode ON public.shipping_zones(pincode) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_orders_number ON public.orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_status_date ON public.orders(order_status, delivery_date);
CREATE INDEX IF NOT EXISTS idx_orders_user ON public.orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_created ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_number ON public.invoices(invoice_number);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications(recipient_user_id, target_role, is_read);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON public.activity_logs(created_at DESC);

-- 7.1 Automatic updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'customer_addresses', 'customer_celebrations', 'staff_permissions',
    'brands', 'categories', 'subcategories', 'suppliers', 'products', 'product_variants',
    'gst_rates', 'shipping_zones', 'delivery_slots', 'coupons', 'business_settings',
    'orders', 'product_reviews', 'banners_and_sections'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();',
      t, t
    );
  END LOOP;
END $$;

-- 7.2 Auto-create profile on Supabase Auth signup (always enforces role = 'customer')
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  gen_ref TEXT;
  v_username TEXT;
  v_phone TEXT;
  v_full_name TEXT;
  v_address TEXT;
BEGIN
  gen_ref := 'TATTVA' || UPPER(SUBSTRING(REPLACE(NEW.id::TEXT, '-', '') FROM 1 FOR 6));
  v_username := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'username', '')), '');
  v_phone := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'phone', NEW.phone, '')), '');
  v_full_name := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', '')), '');
  v_address := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'address', '')), '');

  INSERT INTO public.profiles (id, full_name, username, email, phone, address, role, avatar_url, referral_code)
  VALUES (
    NEW.id,
    v_full_name,
    LOWER(v_username),
    LOWER(NEW.email),
    v_phone,
    v_address,
    'customer',
    NEW.raw_user_meta_data ->> 'avatar_url',
    gen_ref
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(EXCLUDED.email, public.profiles.email),
    full_name = COALESCE(public.profiles.full_name, EXCLUDED.full_name),
    username = COALESCE(public.profiles.username, EXCLUDED.username),
    phone = COALESCE(public.profiles.phone, EXCLUDED.phone),
    address = COALESCE(public.profiles.address, EXCLUDED.address);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7.3 Sequential Order Number Generator (skips any already-used numbers safely)
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  candidate TEXT;
BEGIN
  IF NEW.order_number IS NULL OR NEW.order_number = '' THEN
    LOOP
      candidate := 'CT-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(NEXTVAL('public.order_number_seq')::TEXT, 5, '0');
      EXIT WHEN NOT EXISTS (SELECT 1 FROM public.orders WHERE order_number = candidate);
    END LOOP;
    NEW.order_number := candidate;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_generate_number ON public.orders;
CREATE TRIGGER trg_orders_generate_number
  BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.generate_order_number();

-- 7.4 Sequential GST Invoice Number Function
CREATE OR REPLACE FUNCTION public.generate_sequential_invoice_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prefix TEXT;
  seq_num INTEGER;
  fy_str TEXT;
BEGIN
  SELECT invoice_prefix, next_invoice_seq
    INTO prefix, seq_num
  FROM public.business_settings
  WHERE id = 1
  FOR UPDATE;

  prefix := COALESCE(prefix, 'CT');
  seq_num := COALESCE(seq_num, 1);

  UPDATE public.business_settings
  SET next_invoice_seq = seq_num + 1
  WHERE id = 1;

  fy_str := TO_CHAR(NOW(), 'YYYY') || '-' || TO_CHAR((NOW() + INTERVAL '1 year'), 'YY');
  RETURN prefix || '/' || fy_str || '/' || LPAD(seq_num::TEXT, 4, '0');
END;
$$;

-- 7.5 Audit Activity Log Trigger for Critical Admin Mutations
CREATE OR REPLACE FUNCTION public.log_admin_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID;
  v_role public.user_role;
  v_entity_id TEXT;
BEGIN
  v_actor := auth.uid();
  SELECT role INTO v_role FROM public.profiles WHERE id = v_actor LIMIT 1;

  IF TG_OP = 'DELETE' THEN
    v_entity_id := OLD.id::TEXT;
  ELSE
    v_entity_id := NEW.id::TEXT;
  END IF;

  INSERT INTO public.activity_logs (actor_id, actor_role, action, entity_type, entity_id, old_data, new_data)
  VALUES (
    v_actor,
    v_role,
    TG_OP,
    TG_TABLE_NAME,
    v_entity_id,
    CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN TO_JSONB(OLD) ELSE NULL END,
    CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN TO_JSONB(NEW) ELSE NULL END
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

DO $$
DECLARE
  audit_tbl TEXT;
BEGIN
  FOREACH audit_tbl IN ARRAY ARRAY[
    'products', 'product_variants', 'orders', 'coupons', 'business_settings', 'gst_rates', 'shipping_zones'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_audit ON public.%I;', audit_tbl, audit_tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_audit AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.log_admin_mutation();',
      audit_tbl, audit_tbl
    );
  END LOOP;
END $$;


-- ============================================================================
-- SECTION 8: ROW LEVEL SECURITY (RLS) POLICIES & ROLE GRANTS
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT INSERT ON public.orders, public.order_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- Atomic Storefront Order Placement RPC (supports both signed-in and guest COD/Razorpay orders safely)
CREATE OR REPLACE FUNCTION public.place_storefront_order(p_order JSONB, p_items JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_order public.orders%ROWTYPE;
  v_item JSONB;
  v_prod_id UUID;
  v_var_id UUID;
BEGIN
  v_user_id := COALESCE(auth.uid(), NULLIF(p_order->>'user_id', '')::UUID);

  INSERT INTO public.orders (
    order_number,
    user_id,
    customer_name,
    customer_email,
    customer_phone,
    fulfillment_type,
    shipping_address_snapshot,
    delivery_date,
    delivery_slot_snapshot,
    subtotal,
    discount_total,
    coupon_code_snapshot,
    delivery_fee,
    slot_surcharge,
    cgst_total,
    sgst_total,
    igst_total,
    grand_total,
    payment_method,
    payment_status,
    order_status,
    is_gift,
    gift_message,
    customer_gstin,
    customer_company_name
  ) VALUES (
    '',
    v_user_id,
    COALESCE(NULLIF(TRIM(p_order->>'customer_name'), ''), 'Valued Guest'),
    COALESCE(NULLIF(TRIM(p_order->>'customer_email'), ''), 'guest@caketattva.local'),
    COALESCE(NULLIF(TRIM(p_order->>'customer_phone'), ''), '0000000000'),
    COALESCE(NULLIF(p_order->>'fulfillment_type', ''), 'home_delivery')::public.fulfillment_type,
    CASE WHEN p_order->'shipping_address_snapshot' IS NULL OR jsonb_typeof(p_order->'shipping_address_snapshot') = 'null'
      THEN NULL ELSE p_order->'shipping_address_snapshot' END,
    COALESCE(NULLIF(p_order->>'delivery_date', '')::DATE, CURRENT_DATE),
    NULLIF(p_order->>'delivery_slot_snapshot', ''),
    COALESCE((p_order->>'subtotal')::NUMERIC, 0),
    COALESCE((p_order->>'discount_total')::NUMERIC, 0),
    NULLIF(p_order->>'coupon_code_snapshot', ''),
    COALESCE((p_order->>'delivery_fee')::NUMERIC, 0),
    COALESCE((p_order->>'slot_surcharge')::NUMERIC, 0),
    COALESCE((p_order->>'cgst_total')::NUMERIC, 0),
    COALESCE((p_order->>'sgst_total')::NUMERIC, 0),
    COALESCE((p_order->>'igst_total')::NUMERIC, 0),
    COALESCE((p_order->>'grand_total')::NUMERIC, 0),
    COALESCE(NULLIF(p_order->>'payment_method', ''), 'cod')::public.payment_method,
    COALESCE(NULLIF(p_order->>'payment_status', ''), 'pending')::public.payment_status,
    COALESCE(NULLIF(p_order->>'order_status', ''), 'confirmed')::public.order_status,
    COALESCE((p_order->>'is_gift')::BOOLEAN, FALSE),
    NULLIF(p_order->>'gift_message', ''),
    NULLIF(p_order->>'customer_gstin', ''),
    NULLIF(p_order->>'customer_company_name', '')
  )
  RETURNING * INTO v_order;

  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_items, '[]'::jsonb)) LOOP
    v_prod_id := CASE
      WHEN COALESCE(v_item->>'product_id', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        THEN (v_item->>'product_id')::UUID
      ELSE NULL
    END;
    v_var_id := CASE
      WHEN COALESCE(v_item->>'variant_id', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        THEN (v_item->>'variant_id')::UUID
      ELSE NULL
    END;

    INSERT INTO public.order_items (
      order_id,
      product_id,
      variant_id,
      product_name_snapshot,
      variant_label_snapshot,
      hsn_code_snapshot,
      mrp_snapshot,
      unit_price_snapshot,
      quantity,
      cake_inscription,
      custom_photo_url,
      addons_snapshot,
      cgst_rate_snapshot,
      sgst_rate_snapshot,
      igst_rate_snapshot,
      line_tax_amount,
      line_total
    ) VALUES (
      v_order.id,
      v_prod_id,
      v_var_id,
      COALESCE(v_item->>'product_name_snapshot', 'Artisanal Cake'),
      NULLIF(v_item->>'variant_label_snapshot', ''),
      COALESCE(NULLIF(v_item->>'hsn_code_snapshot', ''), '1905'),
      COALESCE((v_item->>'mrp_snapshot')::NUMERIC, 0),
      COALESCE((v_item->>'unit_price_snapshot')::NUMERIC, 0),
      GREATEST(1, COALESCE((v_item->>'quantity')::INTEGER, 1)),
      NULLIF(v_item->>'cake_inscription', ''),
      NULLIF(v_item->>'custom_photo_url', ''),
      COALESCE(v_item->'addons_snapshot', '[]'::jsonb),
      COALESCE((v_item->>'cgst_rate_snapshot')::NUMERIC, 0),
      COALESCE((v_item->>'sgst_rate_snapshot')::NUMERIC, 0),
      COALESCE((v_item->>'igst_rate_snapshot')::NUMERIC, 0),
      COALESCE((v_item->>'line_tax_amount')::NUMERIC, 0),
      COALESCE((v_item->>'line_total')::NUMERIC, 0)
    );
  END LOOP;

  RETURN jsonb_build_object(
    'id', v_order.id,
    'order_number', v_order.order_number,
    'created_at', v_order.created_at
  );
END;
$$;

-- Automatic Work-in-Progress Order Lifecycle Progression (advances 1 stage every 5 minutes => completes within 25–30 minutes)
CREATE OR REPLACE FUNCTION public.sync_auto_order_statuses()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pipeline TEXT[] := ARRAY[
    'pending_design_review',
    'confirmed',
    'baking',
    'decorating',
    'ready_for_dispatch',
    'out_for_delivery',
    'delivered'
  ];
  r RECORD;
  v_idx INTEGER;
  v_steps INTEGER;
  v_new_idx INTEGER;
  v_next_status TEXT;
  v_updated_count INTEGER := 0;
BEGIN
  FOR r IN
    SELECT id, order_status::TEXT AS current_status, payment_method, payment_status,
           COALESCE(updated_at, created_at) AS anchor_ts
    FROM public.orders
    WHERE order_status IN (
      'pending_design_review',
      'confirmed',
      'baking',
      'decorating',
      'ready_for_dispatch',
      'out_for_delivery'
    )
      AND COALESCE(updated_at, created_at) <= NOW() - INTERVAL '5 minutes'
  LOOP
    v_idx := array_position(v_pipeline, r.current_status);
    IF v_idx IS NULL OR v_idx >= array_length(v_pipeline, 1) THEN
      CONTINUE;
    END IF;

    v_steps := FLOOR(EXTRACT(EPOCH FROM (NOW() - r.anchor_ts)) / 300)::INTEGER;
    IF v_steps < 1 THEN
      CONTINUE;
    END IF;

    v_new_idx := LEAST(array_length(v_pipeline, 1), v_idx + v_steps);
    v_next_status := v_pipeline[v_new_idx];

    IF v_next_status <> r.current_status THEN
      UPDATE public.orders
      SET
        order_status = v_next_status::public.order_status,
        payment_status = CASE
          WHEN v_next_status = 'delivered' AND r.payment_method = 'cod' THEN 'paid'::public.payment_status
          ELSE r.payment_status
        END
      WHERE id = r.id;

      v_updated_count := v_updated_count + 1;
    END IF;
  END LOOP;

  RETURN v_updated_count;
END;
$$;

-- Safe Public Order Tracker Lookup by Exact Order Number
CREATE OR REPLACE FUNCTION public.get_track_order(p_order_number TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order JSONB;
  v_items JSONB;
  v_order_id UUID;
BEGIN
  PERFORM public.sync_auto_order_statuses();

  SELECT to_jsonb(o), o.id
    INTO v_order, v_order_id
  FROM public.orders o
  WHERE UPPER(o.order_number) = UPPER(TRIM(COALESCE(p_order_number, '')))
  LIMIT 1;

  IF v_order_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(oi) ORDER BY oi.created_at ASC), '[]'::jsonb)
    INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = v_order_id;

  RETURN v_order || jsonb_build_object('items', v_items);
END;
$$;

GRANT EXECUTE ON FUNCTION public.sync_auto_order_statuses() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_storefront_order(JSONB, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_track_order(TEXT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.profiles
  WHERE id = auth.uid()
    AND is_active = TRUE
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = TRUE
      AND role IN ('super_admin', 'store_manager', 'product_manager', 'order_manager', 'delivery_staff', 'accountant')
  );
$$;

GRANT EXECUTE ON FUNCTION public.current_user_role() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin_or_staff() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_sequential_invoice_number() TO authenticated;

CREATE OR REPLACE FUNCTION public.is_username_available(p_username TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE LOWER(username) = LOWER(TRIM(COALESCE(p_username, '')))
  );
$$;

CREATE OR REPLACE FUNCTION public.resolve_login_email(p_identifier TEXT)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean TEXT := TRIM(COALESCE(p_identifier, ''));
  v_email TEXT;
BEGIN
  IF v_clean = '' THEN
    RETURN NULL;
  END IF;
  IF POSITION('@' IN v_clean) > 0 THEN
    RETURN LOWER(v_clean);
  END IF;
  SELECT email INTO v_email
  FROM public.profiles
  WHERE LOWER(username) = LOWER(v_clean)
    AND is_active = TRUE
    AND role = 'customer'
  LIMIT 1;
  RETURN LOWER(v_email);
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_admin_access()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_role public.user_role;
  v_active BOOLEAN;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('authorized', FALSE, 'role', NULL, 'is_active', FALSE);
  END IF;
  SELECT role, is_active INTO v_role, v_active FROM public.profiles WHERE id = v_uid LIMIT 1;
  RETURN jsonb_build_object(
    'authorized', (v_active IS TRUE AND v_role IN ('super_admin', 'store_manager', 'product_manager', 'order_manager', 'accountant')),
    'role', v_role::TEXT,
    'is_active', COALESCE(v_active, FALSE)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_username_available(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_login_email(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_admin_access() TO authenticated;

-- Enable RLS on ALL 24 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_celebrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subcategories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners_and_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_inquiries ENABLE ROW LEVEL SECURITY;

-- Profiles
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles FOR SELECT
  USING (id = auth.uid() OR public.current_user_role() IN ('super_admin', 'store_manager', 'order_manager', 'accountant'));

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles FOR UPDATE
  USING (id = auth.uid() OR public.current_user_role() = 'super_admin')
  WITH CHECK (id = auth.uid() OR public.current_user_role() = 'super_admin');

-- Customer Addresses & Celebrations
DROP POLICY IF EXISTS "customer_addresses_policy" ON public.customer_addresses;
CREATE POLICY "customer_addresses_policy" ON public.customer_addresses FOR ALL
  USING (user_id = auth.uid() OR public.current_user_role() IN ('super_admin', 'store_manager'))
  WITH CHECK (user_id = auth.uid() OR public.current_user_role() IN ('super_admin', 'store_manager'));

DROP POLICY IF EXISTS "customer_celebrations_policy" ON public.customer_celebrations;
CREATE POLICY "customer_celebrations_policy" ON public.customer_celebrations FOR ALL
  USING (user_id = auth.uid() OR public.current_user_role() IN ('super_admin', 'store_manager'))
  WITH CHECK (user_id = auth.uid() OR public.current_user_role() IN ('super_admin', 'store_manager'));

-- Staff Permissions
DROP POLICY IF EXISTS "staff_permissions_select" ON public.staff_permissions;
CREATE POLICY "staff_permissions_select" ON public.staff_permissions FOR SELECT
  USING (public.is_admin_or_staff());

DROP POLICY IF EXISTS "staff_permissions_manage" ON public.staff_permissions;
CREATE POLICY "staff_permissions_manage" ON public.staff_permissions FOR ALL
  USING (public.current_user_role() = 'super_admin')
  WITH CHECK (public.current_user_role() = 'super_admin');

-- Catalog Tables (brands, categories, subcategories, products, product_images, product_variants)
DROP POLICY IF EXISTS "brands_read" ON public.brands;
CREATE POLICY "brands_read" ON public.brands FOR SELECT
  USING (is_active = TRUE OR public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'));
DROP POLICY IF EXISTS "brands_write" ON public.brands;
CREATE POLICY "brands_write" ON public.brands FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'));

DROP POLICY IF EXISTS "categories_read" ON public.categories;
CREATE POLICY "categories_read" ON public.categories FOR SELECT
  USING (is_active = TRUE OR public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'));
DROP POLICY IF EXISTS "categories_write" ON public.categories;
CREATE POLICY "categories_write" ON public.categories FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'));

DROP POLICY IF EXISTS "subcategories_read" ON public.subcategories;
CREATE POLICY "subcategories_read" ON public.subcategories FOR SELECT
  USING (is_active = TRUE OR public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'));
DROP POLICY IF EXISTS "subcategories_write" ON public.subcategories;
CREATE POLICY "subcategories_write" ON public.subcategories FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'));

DROP POLICY IF EXISTS "suppliers_read" ON public.suppliers;
CREATE POLICY "suppliers_read" ON public.suppliers FOR SELECT
  USING (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'));
DROP POLICY IF EXISTS "suppliers_write" ON public.suppliers;
CREATE POLICY "suppliers_write" ON public.suppliers FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'));

DROP POLICY IF EXISTS "products_read" ON public.products;
CREATE POLICY "products_read" ON public.products FOR SELECT
  USING (is_active = TRUE OR public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager', 'order_manager'));
DROP POLICY IF EXISTS "products_write" ON public.products;
CREATE POLICY "products_write" ON public.products FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'));

DROP POLICY IF EXISTS "product_images_read" ON public.product_images;
CREATE POLICY "product_images_read" ON public.product_images FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "product_images_write" ON public.product_images;
CREATE POLICY "product_images_write" ON public.product_images FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'));

DROP POLICY IF EXISTS "product_variants_read" ON public.product_variants;
CREATE POLICY "product_variants_read" ON public.product_variants FOR SELECT
  USING (is_active = TRUE OR public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'));
DROP POLICY IF EXISTS "product_variants_write" ON public.product_variants;
CREATE POLICY "product_variants_write" ON public.product_variants FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'));

DROP POLICY IF EXISTS "inventory_logs_read_write" ON public.inventory_logs;
CREATE POLICY "inventory_logs_read_write" ON public.inventory_logs FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'));

-- GST Rates, Shipping Zones, Delivery Slots, Coupons, Business Settings
DROP POLICY IF EXISTS "gst_rates_read" ON public.gst_rates;
CREATE POLICY "gst_rates_read" ON public.gst_rates FOR SELECT
  USING (is_active = TRUE OR public.current_user_role() IN ('super_admin', 'store_manager', 'accountant', 'product_manager'));
DROP POLICY IF EXISTS "gst_rates_write" ON public.gst_rates;
CREATE POLICY "gst_rates_write" ON public.gst_rates FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager'));

DROP POLICY IF EXISTS "shipping_zones_read" ON public.shipping_zones;
CREATE POLICY "shipping_zones_read" ON public.shipping_zones FOR SELECT
  USING (is_active = TRUE OR public.current_user_role() IN ('super_admin', 'store_manager'));
DROP POLICY IF EXISTS "shipping_zones_write" ON public.shipping_zones;
CREATE POLICY "shipping_zones_write" ON public.shipping_zones FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager'));

DROP POLICY IF EXISTS "delivery_slots_read" ON public.delivery_slots;
CREATE POLICY "delivery_slots_read" ON public.delivery_slots FOR SELECT
  USING (is_active = TRUE OR public.current_user_role() IN ('super_admin', 'store_manager'));
DROP POLICY IF EXISTS "delivery_slots_write" ON public.delivery_slots;
CREATE POLICY "delivery_slots_write" ON public.delivery_slots FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager'));

DROP POLICY IF EXISTS "coupons_read" ON public.coupons;
CREATE POLICY "coupons_read" ON public.coupons FOR SELECT
  USING (is_active = TRUE OR public.current_user_role() IN ('super_admin', 'store_manager'));
DROP POLICY IF EXISTS "coupons_write" ON public.coupons;
CREATE POLICY "coupons_write" ON public.coupons FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager'));

DROP POLICY IF EXISTS "business_settings_read" ON public.business_settings;
CREATE POLICY "business_settings_read" ON public.business_settings FOR SELECT
  USING (TRUE);
DROP POLICY IF EXISTS "business_settings_write" ON public.business_settings;
CREATE POLICY "business_settings_write" ON public.business_settings FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager'));

-- Orders, Order Items, Invoices, Reviews
DROP POLICY IF EXISTS "orders_select" ON public.orders;
CREATE POLICY "orders_select" ON public.orders FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.current_user_role() IN ('super_admin', 'store_manager', 'order_manager', 'accountant')
    OR (public.current_user_role() = 'delivery_staff' AND assigned_delivery_staff_id = auth.uid())
  );

DROP POLICY IF EXISTS "orders_insert" ON public.orders;
CREATE POLICY "orders_insert" ON public.orders FOR INSERT
  WITH CHECK (user_id = auth.uid() OR user_id IS NULL);

DROP POLICY IF EXISTS "orders_update" ON public.orders;
CREATE POLICY "orders_update" ON public.orders FOR UPDATE
  USING (
    public.current_user_role() IN ('super_admin', 'store_manager', 'order_manager')
    OR (public.current_user_role() = 'delivery_staff' AND assigned_delivery_staff_id = auth.uid())
  )
  WITH CHECK (
    public.current_user_role() IN ('super_admin', 'store_manager', 'order_manager')
    OR (public.current_user_role() = 'delivery_staff' AND assigned_delivery_staff_id = auth.uid())
  );

DROP POLICY IF EXISTS "order_items_select" ON public.order_items;
CREATE POLICY "order_items_select" ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (
          o.user_id = auth.uid()
          OR public.current_user_role() IN ('super_admin', 'store_manager', 'order_manager', 'accountant')
          OR (public.current_user_role() = 'delivery_staff' AND o.assigned_delivery_staff_id = auth.uid())
        )
    )
  );

DROP POLICY IF EXISTS "order_items_insert" ON public.order_items;
CREATE POLICY "order_items_insert" ON public.order_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR o.user_id IS NULL)
    )
  );

DROP POLICY IF EXISTS "invoices_select" ON public.invoices;
CREATE POLICY "invoices_select" ON public.invoices FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (
          o.user_id = auth.uid()
          OR public.current_user_role() IN ('super_admin', 'store_manager', 'accountant')
        )
    )
  );

DROP POLICY IF EXISTS "invoices_write" ON public.invoices;
CREATE POLICY "invoices_write" ON public.invoices FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager'));

DROP POLICY IF EXISTS "product_reviews_select" ON public.product_reviews;
CREATE POLICY "product_reviews_select" ON public.product_reviews FOR SELECT
  USING (is_approved = TRUE OR user_id = auth.uid() OR public.current_user_role() IN ('super_admin', 'store_manager'));
DROP POLICY IF EXISTS "product_reviews_insert" ON public.product_reviews;
CREATE POLICY "product_reviews_insert" ON public.product_reviews FOR INSERT
  WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "product_reviews_admin_update" ON public.product_reviews;
CREATE POLICY "product_reviews_admin_update" ON public.product_reviews FOR UPDATE
  USING (public.current_user_role() IN ('super_admin', 'store_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager'));
DROP POLICY IF EXISTS "product_reviews_admin_delete" ON public.product_reviews;
CREATE POLICY "product_reviews_admin_delete" ON public.product_reviews FOR DELETE
  USING (public.current_user_role() IN ('super_admin', 'store_manager'));

-- CMS Banners, Notifications, Activity Logs
DROP POLICY IF EXISTS "banners_read" ON public.banners_and_sections;
CREATE POLICY "banners_read" ON public.banners_and_sections FOR SELECT
  USING (is_active = TRUE OR public.current_user_role() IN ('super_admin', 'store_manager'));
DROP POLICY IF EXISTS "banners_write" ON public.banners_and_sections;
CREATE POLICY "banners_write" ON public.banners_and_sections FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager'));

DROP POLICY IF EXISTS "notifications_select" ON public.notifications;
CREATE POLICY "notifications_select" ON public.notifications FOR SELECT
  USING (
    recipient_user_id = auth.uid()
    OR target_role = public.current_user_role()
    OR public.current_user_role() IN ('super_admin', 'store_manager')
  );
DROP POLICY IF EXISTS "notifications_update" ON public.notifications;
CREATE POLICY "notifications_update" ON public.notifications FOR UPDATE
  USING (
    recipient_user_id = auth.uid()
    OR target_role = public.current_user_role()
    OR public.current_user_role() IN ('super_admin', 'store_manager', 'order_manager')
  );
DROP POLICY IF EXISTS "notifications_insert" ON public.notifications;
CREATE POLICY "notifications_insert" ON public.notifications FOR INSERT
  WITH CHECK (public.is_admin_or_staff());

DROP POLICY IF EXISTS "activity_logs_select" ON public.activity_logs;
CREATE POLICY "activity_logs_select" ON public.activity_logs FOR SELECT
  USING (public.current_user_role() IN ('super_admin', 'store_manager', 'accountant'));

DROP POLICY IF EXISTS "support_inquiries_insert_public" ON public.support_inquiries;
CREATE POLICY "support_inquiries_insert_public" ON public.support_inquiries FOR INSERT
  WITH CHECK (user_id IS NULL OR user_id = auth.uid());

DROP POLICY IF EXISTS "support_inquiries_select_own_or_admin" ON public.support_inquiries;
CREATE POLICY "support_inquiries_select_own_or_admin" ON public.support_inquiries FOR SELECT
  USING (user_id = auth.uid() OR public.current_user_role() IN ('super_admin', 'store_manager', 'order_manager'));

DROP POLICY IF EXISTS "support_inquiries_admin_update" ON public.support_inquiries;
CREATE POLICY "support_inquiries_admin_update" ON public.support_inquiries FOR UPDATE
  USING (public.current_user_role() IN ('super_admin', 'store_manager', 'order_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager', 'order_manager'));


-- ============================================================================
-- SECTION 9: STORAGE BUCKETS & STORAGE RLS POLICIES
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-media', 'product-media', TRUE, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('banners', 'banners', TRUE, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('custom-cake-uploads', 'custom-cake-uploads', FALSE, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('invoices', 'invoices', FALSE, 10485760, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "storage_product_media_read" ON storage.objects;
CREATE POLICY "storage_product_media_read" ON storage.objects FOR SELECT
  USING (bucket_id = 'product-media');
DROP POLICY IF EXISTS "storage_product_media_write" ON storage.objects;
CREATE POLICY "storage_product_media_write" ON storage.objects FOR ALL
  USING (bucket_id = 'product-media' AND public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'))
  WITH CHECK (bucket_id = 'product-media' AND public.current_user_role() IN ('super_admin', 'store_manager', 'product_manager'));

DROP POLICY IF EXISTS "storage_banners_read" ON storage.objects;
CREATE POLICY "storage_banners_read" ON storage.objects FOR SELECT
  USING (bucket_id = 'banners');
DROP POLICY IF EXISTS "storage_banners_write" ON storage.objects;
CREATE POLICY "storage_banners_write" ON storage.objects FOR ALL
  USING (bucket_id = 'banners' AND public.current_user_role() IN ('super_admin', 'store_manager'))
  WITH CHECK (bucket_id = 'banners' AND public.current_user_role() IN ('super_admin', 'store_manager'));

DROP POLICY IF EXISTS "storage_custom_uploads_insert" ON storage.objects;
CREATE POLICY "storage_custom_uploads_insert" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'custom-cake-uploads' AND auth.role() = 'authenticated');
DROP POLICY IF EXISTS "storage_custom_uploads_read" ON storage.objects;
CREATE POLICY "storage_custom_uploads_read" ON storage.objects FOR SELECT
  USING (
    bucket_id = 'custom-cake-uploads'
    AND (
      auth.uid()::TEXT = (storage.foldername(name))[1]
      OR public.current_user_role() IN ('super_admin', 'store_manager', 'order_manager')
    )
  );

DROP POLICY IF EXISTS "storage_invoices_read" ON storage.objects;
CREATE POLICY "storage_invoices_read" ON storage.objects FOR SELECT
  USING (
    bucket_id = 'invoices'
    AND (
      auth.uid()::TEXT = (storage.foldername(name))[1]
      OR public.current_user_role() IN ('super_admin', 'store_manager', 'accountant')
    )
  );


-- ============================================================================
-- SECTION 10: INITIAL CONFIGURATION & ESSENTIAL SEED DATA
-- ============================================================================

-- 10.1 Business Settings Singleton (Legal/Tax fields left as NULL/placeholder for Admin completion)
INSERT INTO public.business_settings (
  id, store_name, tagline, legal_business_name, gstin, fssai_number,
  business_state, business_state_code, address, support_email, support_phone,
  whatsapp_number, invoice_prefix, next_invoice_seq, cod_max_order_amount,
  allow_guest_checkout, maintenance_mode
) VALUES (
  1, 'CAKETATTVA', 'THE CAKE EXPERIENCE', NULL, NULL, NULL,
  'Karnataka', '29', NULL, NULL, NULL,
  NULL, 'CT', 1, 2000.00,
  TRUE, FALSE
) ON CONFLICT (id) DO NOTHING;

-- 10.2 Standard Bakery & Confectionery GST Slabs (Editable in /admin/tax-settings)
INSERT INTO public.gst_rates (slab_name, hsn_code, cgst_percent, sgst_percent, igst_percent) VALUES
  ('Bakery & Cakes (5%)', '1905', 2.50, 2.50, 5.00),
  ('Chocolates & Confectionery (18%)', '1806', 9.00, 9.00, 18.00)
ON CONFLICT (slab_name, hsn_code) DO NOTHING;

-- 10.3 CAKETATTVA Brands / Collections
INSERT INTO public.brands (slug, name, tagline, description, display_order) VALUES
  ('caketattva-signature', 'CAKETATTVA Signature', 'Timeless artisanal layer cakes', 'Our flagship house-baked celebration cakes crafted daily.', 1),
  ('belgian-couverture-series', 'Belgian Couverture Series', 'Pure 54% & 70% dark chocolate craft', 'Single-origin couverture truffles, ganaches, and cocoa creations.', 2),
  ('festive-hampers', 'Festive Hampers', 'Curated patisserie & confectionery gifting', 'Luxury gift boxes blending artisanal chocolates and mithai-inspired treats.', 3)
ON CONFLICT (slug) DO NOTHING;

-- 10.4 Categories (5 CAKETATTVA Signature Bakery Menu Categories)
INSERT INTO public.categories (id, slug, name, name_i18n, description, description_i18n, mood_tag, display_order) VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'chocolate-cakes',
    'Chocolate Cakes',
    '{"en":"Chocolate Cakes","kn":"ಚಾಕೊಲೇಟ್ ಕೇಕ್‌ಗಳು","hi":"चॉकलेट केक"}',
    'Decadent chocolate sponge and silky ganache cakes.',
    '{"en":"Decadent chocolate sponge and silky ganache cakes.","kn":"ರಿಚ್ ಚಾಕೊಲೇಟ್ ಸ್ಪಂಜ್ ಮತ್ತು ಗಾನಾಶ್ ಕೇಕ್‌ಗಳು.","hi":"रिच चॉकलेट स्पंज और सिल्की गनाश केक।"}',
    'i-need-chocolate', 1
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'fresh-cream-cakes',
    'Fresh Cream Cakes',
    '{"en":"Fresh Cream Cakes","kn":"ಫ್ರೆಶ್ ಕ್ರೀಮ್ ಕೇಕ್‌ಗಳು","hi":"फ्रेश क्रीम केक"}',
    'Light whipped fresh cream cakes layered with fruits and classics.',
    '{"en":"Light whipped fresh cream cakes layered with fruits and classics.","kn":"ತಾಜಾ ಹಣ್ಣುಗಳು ಮತ್ತು ವಿಪ್ಡ್ ಕ್ರೀಮ್ ಕೇಕ್‌ಗಳು.","hi":"ताज़े फलों और व्हीप्ड क्रीम से सजे हल्के केक।"}',
    'im-celebrating', 2
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'cheese-cakes',
    'Cheese Cakes',
    '{"en":"Cheese Cakes","kn":"ಚೀಸ್ ಕೇಕ್‌ಗಳು","hi":"चीज़ केक"}',
    'Velvety cream cheese baked and chilled classics.',
    '{"en":"Velvety cream cheese baked and chilled classics.","kn":"ಮೃದುವಾದ ಕ್ರೀಮ್ ಚೀಸ್ ಕೇಕ್‌ಗಳು.","hi":"क्रीमी और मखमली चीज़केक।"}',
    'i-want-something-beautiful', 3
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'mousse-cakes',
    'Mousse Cakes',
    '{"en":"Mousse Cakes","kn":"ಮೌಸ್ ಕೇಕ್‌ಗಳು","hi":"मूस केक"}',
    'Feather-light whipped chocolate, coffee, and hazelnut mousse layers.',
    '{"en":"Feather-light whipped chocolate, coffee, and hazelnut mousse layers.","kn":"ಹಗುರವಾದ ಚಾಕೊಲೇಟ್ ಮತ್ತು ಹೇಜಲ್‌ನಟ್ ಮೌಸ್ ಕೇಕ್‌ಗಳು.","hi":"हल्के और एयरी चॉकलेट व हेज़लनट मूस केक।"}',
    'i-need-chocolate', 4
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'photo-cakes',
    'Photo Cakes',
    '{"en":"Photo Cakes","kn":"ಫೋಟೋ ಕೇಕ್‌ಗಳು","hi":"फोटो केक"}',
    'Custom edible photo cakes crafted on signature chocolate bases.',
    '{"en":"Custom edible photo cakes crafted on signature chocolate bases.","kn":"ನಿಮ್ಮ ನೆಚ್ಚಿನ ಫೋಟೋ ಪ್ರಿಂಟ್ ಇರುವ ಕಸ್ಟಮ್ ಕೇಕ್‌ಗಳು.","hi":"आपके पसंदीदा एडिबल फोटो प्रिंट वाले कस्टम केक।"}',
    'im-celebrating', 5
  )
ON CONFLICT (slug) DO NOTHING;

-- 10.5 Subcategories
INSERT INTO public.subcategories (category_id, slug, name, name_i18n, display_order) VALUES
  ('11111111-1111-4111-8111-111111111101', 'chocolate', 'Chocolate', '{"en":"Chocolate","kn":"ಚಾಕೊಲೇಟ್","hi":"चॉकलेट"}', 1),
  ('11111111-1111-4111-8111-111111111101', 'vanilla', 'Vanilla', '{"en":"Vanilla","kn":"ವೆನಿಲ್ಲಾ","hi":"वनीला"}', 2),
  ('11111111-1111-4111-8111-111111111101', 'red-velvet', 'Red Velvet', '{"en":"Red Velvet","kn":"ರೆಡ್ ವೆಲ್ವೆಟ್","hi":"रेड वेलवेट"}', 3),
  ('11111111-1111-4111-8111-111111111102', 'birthday', 'Birthday', '{"en":"Birthday","kn":"ಹುಟ್ಟುಹಬ್ಬ","hi":"जन्मदिन"}', 1),
  ('11111111-1111-4111-8111-111111111102', 'wedding', 'Wedding', '{"en":"Wedding","kn":"ಮದುವೆ","hi":"शादी"}', 2),
  ('11111111-1111-4111-8111-111111111102', 'anniversary', 'Anniversary', '{"en":"Anniversary","kn":"ವಾರ್ಷಿಕೋತ್ಸವ","hi":"वर्षगांठ"}', 3),
  ('11111111-1111-4111-8111-111111111103', 'brownies', 'Brownies', '{"en":"Brownies","kn":"ಬ್ರೌನಿಗಳು","hi":"ब्राउनी"}', 1),
  ('11111111-1111-4111-8111-111111111103', 'cupcakes', 'Cupcakes', '{"en":"Cupcakes","kn":"ಕಪ್‌ಕೇಕ್‌ಗಳು","hi":"कपकेक"}', 2),
  ('11111111-1111-4111-8111-111111111103', 'pastries', 'Pastries', '{"en":"Pastries","kn":"ಪೇಸ್ಟ್ರಿಗಳು","hi":"पेस्ट्री"}', 3),
  ('11111111-1111-4111-8111-111111111104', 'photo-cakes', 'Photo Cakes', '{"en":"Photo Cakes","kn":"ಫೋಟೋ ಕೇಕ್‌ಗಳು","hi":"फोटो केक"}', 1),
  ('11111111-1111-4111-8111-111111111104', 'theme-cakes', 'Theme Cakes', '{"en":"Theme Cakes","kn":"ಥೀಮ್ ಕೇಕ್‌ಗಳು","hi":"थीम केक"}', 2)
ON CONFLICT (slug) DO NOTHING;

-- 10.6 Delivery Time Slots
INSERT INTO public.delivery_slots (slot_label, start_time, end_time, extra_charge, max_orders_per_slot) VALUES
  ('10:00 AM - 01:00 PM', '10:00', '13:00', 0.00, 15),
  ('01:00 PM - 04:00 PM', '13:00', '16:00', 0.00, 15),
  ('04:00 PM - 07:00 PM', '16:00', '19:00', 0.00, 20),
  ('07:00 PM - 10:00 PM', '19:00', '22:00', 0.00, 18),
  ('Midnight 11:00 PM - 12:00 AM', '23:00', '23:59', 199.00, 8)
ON CONFLICT (slot_label) DO NOTHING;

-- 10.7 Initial Karnataka Shipping Zones (Admin-editable in /admin/shipping)
INSERT INTO public.shipping_zones (city, pincode, delivery_fee, free_delivery_above, min_lead_time_hours, cod_allowed) VALUES
  ('Udupi', '576101', 49.00, 1499.00, 4, TRUE),
  ('Manipal', '576104', 49.00, 1499.00, 4, TRUE),
  ('Mangaluru', '575001', 79.00, 1799.00, 5, TRUE),
  ('Mysuru', '570001', 99.00, 1999.00, 6, TRUE),
  ('Bengaluru', '560001', 99.00, 1999.00, 4, TRUE)
ON CONFLICT (pincode) DO NOTHING;

-- 10.8 Default Homepage CMS Sections
INSERT INTO public.banners_and_sections (section_type, eyebrow, title, subtitle, cta_label, cta_href, display_order) VALUES
  ('hero_slide', 'DON''T JUST', 'HAVE A SLICE. HAVE A MOMENT.', 'More than just cakes — we create edible moments, crafted with love, for your most special days.', 'Explore Collection', '/our-cakes', 1),
  ('cta_block', 'IT''S MORE THAN CAKE', 'MAKE SOMETHING WORTH REMEMBERING.', 'Design a custom photo or tiered centerpiece with our pastry chefs.', 'CREATE YOUR CAKE', '/create-your-cake', 2)
ON CONFLICT DO NOTHING;

-- 10.9 Starter Welcome Coupon
INSERT INTO public.coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit)
VALUES ('FIRSTSLICE', 'Welcome 10% off on your first CAKETATTVA celebration order', 'percentage', 10.00, 799.00, 250.00, 500)
ON CONFLICT (code) DO NOTHING;
