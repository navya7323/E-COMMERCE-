-- ============================================================================
-- CAKETATTVA — Phase 5 Migration: Customer Username Auth, Server-Side Admin
-- Verification & Customer Enquiries Management
-- File: supabase/migrations/005_auth_security_enquiries.sql
-- ============================================================================

-- 1. Add username and optional default address to public.profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS username TEXT,
  ADD COLUMN IF NOT EXISTS address TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_username_lower
  ON public.profiles (LOWER(username))
  WHERE username IS NOT NULL;

-- 2. Update handle_new_user() to safely store customer profile metadata on signup
--    Always enforces role = 'customer' on public signup (never trusts metadata for role).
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

-- 3. Secure RPC: Check username availability without exposing profile rows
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

GRANT EXECUTE ON FUNCTION public.is_username_available(TEXT) TO anon, authenticated;

-- 4. Secure RPC: Resolve customer login identifier (email or username) -> email
--    Scoped to active customer accounts when resolving by username so admin accounts
--    cannot be enumerated or logged in via customer username lookup.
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

  SELECT email
    INTO v_email
  FROM public.profiles
  WHERE LOWER(username) = LOWER(v_clean)
    AND is_active = TRUE
    AND role = 'customer'
  LIMIT 1;

  RETURN LOWER(v_email);
END;
$$;

GRANT EXECUTE ON FUNCTION public.resolve_login_email(TEXT) TO anon, authenticated;

-- 5. Secure Server-Side Admin Role Verification RPC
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

  SELECT role, is_active
    INTO v_role, v_active
  FROM public.profiles
  WHERE id = v_uid
  LIMIT 1;

  RETURN jsonb_build_object(
    'authorized', (
      v_active IS TRUE
      AND v_role IN ('super_admin', 'store_manager', 'product_manager', 'order_manager', 'accountant')
    ),
    'role', v_role::TEXT,
    'is_active', COALESCE(v_active, FALSE)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_admin_access() TO authenticated;

-- 6. Customer Enquiries Table (`public.support_inquiries`) with strict RLS
CREATE TABLE IF NOT EXISTS public.support_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  email TEXT NOT NULL CHECK (char_length(trim(email)) >= 5),
  phone TEXT,
  subject TEXT NOT NULL CHECK (char_length(trim(subject)) >= 2),
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 5),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_inquiries_status ON public.support_inquiries(status, created_at DESC);

DROP TRIGGER IF EXISTS trg_support_inquiries_updated_at ON public.support_inquiries;
CREATE TRIGGER trg_support_inquiries_updated_at
  BEFORE UPDATE ON public.support_inquiries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.support_inquiries ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON public.support_inquiries TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.support_inquiries TO authenticated;

DROP POLICY IF EXISTS "support_inquiries_insert_public" ON public.support_inquiries;
CREATE POLICY "support_inquiries_insert_public"
  ON public.support_inquiries FOR INSERT
  WITH CHECK (
    user_id IS NULL OR user_id = auth.uid()
  );

DROP POLICY IF EXISTS "support_inquiries_select_own_or_admin" ON public.support_inquiries;
CREATE POLICY "support_inquiries_select_own_or_admin"
  ON public.support_inquiries FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.current_user_role() IN ('super_admin', 'store_manager', 'order_manager')
  );

DROP POLICY IF EXISTS "support_inquiries_admin_update" ON public.support_inquiries;
CREATE POLICY "support_inquiries_admin_update"
  ON public.support_inquiries FOR UPDATE
  USING (public.current_user_role() IN ('super_admin', 'store_manager', 'order_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager', 'order_manager'));

DROP POLICY IF EXISTS "support_inquiries_admin_delete" ON public.support_inquiries;
CREATE POLICY "support_inquiries_admin_delete"
  ON public.support_inquiries FOR DELETE
  USING (public.current_user_role() IN ('super_admin', 'store_manager'));

-- 7. Enforce authenticated order placement when guest checkout is disabled
--    Customers can only create and view orders tied to their own auth.uid().
DROP POLICY IF EXISTS "orders_insert" ON public.orders;
CREATE POLICY "orders_insert" ON public.orders FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND auth.uid() IS NOT NULL
  );

CREATE OR REPLACE FUNCTION public.place_storefront_order(p_order JSONB, p_items JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_allow_guest BOOLEAN;
  v_order public.orders%ROWTYPE;
  v_item JSONB;
  v_prod_id UUID;
  v_var_id UUID;
BEGIN
  v_user_id := auth.uid();
  SELECT allow_guest_checkout INTO v_allow_guest FROM public.business_settings WHERE id = 1;

  IF v_user_id IS NULL AND COALESCE(v_allow_guest, FALSE) = FALSE THEN
    RAISE EXCEPTION 'Authentication required before placing an order.';
  END IF;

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
    COALESCE(v_user_id, NULLIF(p_order->>'user_id', '')::UUID),
    COALESCE(NULLIF(TRIM(p_order->>'customer_name'), ''), 'Valued Customer'),
    COALESCE(NULLIF(TRIM(p_order->>'customer_email'), ''), 'customer@caketattva.local'),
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
