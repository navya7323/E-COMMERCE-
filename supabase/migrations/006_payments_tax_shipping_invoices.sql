-- ============================================================================
-- CAKETATTVA — Phase 8 Migration: Razorpay Payments, Refunds, Immutable GST
-- Invoices, Webhook Idempotency, Shipping Tracking & Server-Authoritative RPCs
-- File: supabase/migrations/006_payments_tax_shipping_invoices.sql
-- ============================================================================

-- 1. Ensure 'pending_payment' exists in public.order_status enum
ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'pending_payment';

-- 2. Extend public.business_settings with full Tax, Shipping, COD, Razorpay & Invoice controls
ALTER TABLE public.business_settings
  ADD COLUMN IF NOT EXISTS trade_name TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS pincode TEXT,
  ADD COLUMN IF NOT EXISTS pan TEXT,
  ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS is_gst_registered BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS prices_include_tax BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS default_gst_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 5.00 CHECK (default_gst_rate_pct >= 0 AND default_gst_rate_pct <= 28),
  ADD COLUMN IF NOT EXISTS chocolates_gst_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 18.00 CHECK (chocolates_gst_rate_pct >= 0 AND chocolates_gst_rate_pct <= 28),
  ADD COLUMN IF NOT EXISTS hsn_cakes TEXT NOT NULL DEFAULT '1905',
  ADD COLUMN IF NOT EXISTS hsn_chocolates TEXT NOT NULL DEFAULT '1806',
  ADD COLUMN IF NOT EXISTS invoice_fy_label TEXT NOT NULL DEFAULT '2026-27',
  ADD COLUMN IF NOT EXISTS invoice_terms TEXT,
  ADD COLUMN IF NOT EXISTS invoice_footer_notes TEXT,
  ADD COLUMN IF NOT EXISTS razorpay_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS razorpay_mode TEXT NOT NULL DEFAULT 'test' CHECK (razorpay_mode IN ('test', 'live')),
  ADD COLUMN IF NOT EXISTS cod_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS cod_blocked_for_custom BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS cod_min_order_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (cod_min_order_amount >= 0),
  ADD COLUMN IF NOT EXISTS default_delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 49.00 CHECK (default_delivery_fee >= 0),
  ADD COLUMN IF NOT EXISTS free_delivery_threshold NUMERIC(10,2) NOT NULL DEFAULT 1499.00 CHECK (free_delivery_threshold >= 0),
  ADD COLUMN IF NOT EXISTS midnight_slot_surcharge NUMERIC(10,2) NOT NULL DEFAULT 199.00 CHECK (midnight_slot_surcharge >= 0),
  ADD COLUMN IF NOT EXISTS shipping_is_taxable BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS shipping_hsn_code TEXT NOT NULL DEFAULT '9968',
  ADD COLUMN IF NOT EXISTS shipping_gst_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 5.00 CHECK (shipping_gst_rate_pct >= 0 AND shipping_gst_rate_pct <= 28),
  ADD COLUMN IF NOT EXISTS send_email_on_order BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS send_email_on_payment BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE public.business_settings
SET is_gst_registered = (NULLIF(TRIM(COALESCE(gstin, '')), '') IS NOT NULL)
WHERE id = 1;

-- 3. Extend public.products with explicit GST rate slab & tax-inclusive flag
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS gst_rate NUMERIC(5,2) CHECK (gst_rate IN (0, 5, 12, 18, 28)),
  ADD COLUMN IF NOT EXISTS is_tax_inclusive BOOLEAN NOT NULL DEFAULT TRUE;

-- 4. Extend public.shipping_zones with state for accurate CGST+SGST vs IGST Place-of-Supply
ALTER TABLE public.shipping_zones
  ADD COLUMN IF NOT EXISTS state TEXT NOT NULL DEFAULT 'Karnataka';

-- 5. Extend public.orders with design review, stock tracking, invoice snapshot, refund & shipping tracking metadata
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS requires_design_review BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS refunded_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (refunded_amount >= 0),
  ADD COLUMN IF NOT EXISTS refund_reason TEXT,
  ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS invoice_number_snapshot TEXT,
  ADD COLUMN IF NOT EXISTS stock_deducted BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS stock_restored BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS shipping_carrier TEXT,
  ADD COLUMN IF NOT EXISTS tracking_id TEXT,
  ADD COLUMN IF NOT EXISTS tracking_url TEXT,
  ADD COLUMN IF NOT EXISTS shipping_status TEXT NOT NULL DEFAULT 'pending' CHECK (shipping_status IN ('pending', 'packed', 'shipped', 'in_transit', 'delivered', 'returned'));

CREATE INDEX IF NOT EXISTS idx_orders_razorpay_order_id ON public.orders(razorpay_order_id) WHERE razorpay_order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_razorpay_payment_id ON public.orders(razorpay_payment_id) WHERE razorpay_payment_id IS NOT NULL;

-- 6. Normalized Payment Attempts & Reconciliation Table
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  provider TEXT NOT NULL DEFAULT 'razorpay',
  razorpay_order_id TEXT UNIQUE,
  razorpay_payment_id TEXT UNIQUE,
  razorpay_signature TEXT,
  razorpay_refund_id TEXT,
  amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  amount_paise INTEGER NOT NULL DEFAULT 0 CHECK (amount_paise >= 0),
  refunded_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (refunded_amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  method TEXT,
  status TEXT NOT NULL DEFAULT 'created',
  error_code TEXT,
  error_description TEXT,
  failure_reason TEXT,
  items_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  verified_at TIMESTAMPTZ,
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure legacy public.payments (e.g., from 001_schema.sql) is cleanly upgraded with all Phase 8 columns
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS razorpay_refund_id TEXT,
  ADD COLUMN IF NOT EXISTS amount_paise INTEGER NOT NULL DEFAULT 0 CHECK (amount_paise >= 0),
  ADD COLUMN IF NOT EXISTS refunded_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (refunded_amount >= 0),
  ADD COLUMN IF NOT EXISTS method TEXT,
  ADD COLUMN IF NOT EXISTS error_code TEXT,
  ADD COLUMN IF NOT EXISTS error_description TEXT,
  ADD COLUMN IF NOT EXISTS failure_reason TEXT,
  ADD COLUMN IF NOT EXISTS items_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'payments' AND column_name = 'provider' AND data_type = 'USER-DEFINED'
  ) THEN
    ALTER TABLE public.payments ALTER COLUMN provider DROP DEFAULT;
    ALTER TABLE public.payments ALTER COLUMN provider TYPE TEXT USING provider::TEXT;
  END IF;
  ALTER TABLE public.payments ALTER COLUMN provider SET DEFAULT 'razorpay';

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'payments' AND column_name = 'status' AND data_type = 'USER-DEFINED'
  ) THEN
    ALTER TABLE public.payments ALTER COLUMN status DROP DEFAULT;
    ALTER TABLE public.payments ALTER COLUMN status TYPE TEXT USING status::TEXT;
  END IF;
  ALTER TABLE public.payments ALTER COLUMN status SET DEFAULT 'created';
END $$;

ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_status_check;
ALTER TABLE public.payments
  ADD CONSTRAINT payments_status_check
  CHECK (status IN ('created', 'attempted', 'authorized', 'paid', 'failed', 'cancelled', 'refunded', 'partially_refunded', 'pending', 'captured', 'cod_pending', 'cod_collected'));

CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments(user_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_payments_updated_at ON public.payments;
CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 7. Normalized Refunds Table (tracks partial/full refunds and initiating admin)
CREATE TABLE IF NOT EXISTS public.refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID REFERENCES public.payments(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  razorpay_refund_id TEXT UNIQUE,
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed')),
  initiated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.refunds
  ADD COLUMN IF NOT EXISTS payment_id UUID REFERENCES public.payments(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS initiated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS processed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_refunds_order_id ON public.refunds(order_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_refunds_updated_at ON public.refunds;
CREATE TRIGGER trg_refunds_updated_at
  BEFORE UPDATE ON public.refunds
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 8. Webhook Events Idempotency Log
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL DEFAULT 'razorpay',
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  status TEXT NOT NULL DEFAULT 'processed',
  processed BOOLEAN NOT NULL DEFAULT FALSE,
  processing_error TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (provider, event_id)
);

ALTER TABLE public.webhook_events
  ADD COLUMN IF NOT EXISTS processed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS processing_error TEXT,
  ADD COLUMN IF NOT EXISTS received_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_webhook_events_order ON public.webhook_events(razorpay_order_id);

-- 9. Extend public.invoices & Enforce Immutability
ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS payment_id UUID REFERENCES public.payments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS line_items_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS round_off NUMERIC(10,2) NOT NULL DEFAULT 0.00;

CREATE OR REPLACE FUNCTION public.prevent_invoice_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Invoices are immutable financial records and cannot be modified or deleted.';
END;
$$;

DROP TRIGGER IF EXISTS trg_invoices_immutable ON public.invoices;
CREATE TRIGGER trg_invoices_immutable
  BEFORE UPDATE OR DELETE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.prevent_invoice_mutation();

-- 10. Honor business_settings.invoice_fy_label in generate_sequential_invoice_number()
CREATE OR REPLACE FUNCTION public.generate_sequential_invoice_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prefix TEXT;
  v_fy TEXT;
  v_seq INTEGER;
BEGIN
  SELECT invoice_prefix, invoice_fy_label, next_invoice_seq
    INTO v_prefix, v_fy, v_seq
  FROM public.business_settings
  WHERE id = 1
  FOR UPDATE;

  v_prefix := COALESCE(NULLIF(TRIM(v_prefix), ''), 'CT');
  v_fy := COALESCE(NULLIF(TRIM(v_fy), ''), TO_CHAR(NOW(), 'YYYY') || '-' || TO_CHAR((NOW() + INTERVAL '1 year'), 'YY'));
  v_seq := COALESCE(v_seq, 1);

  UPDATE public.business_settings
  SET next_invoice_seq = v_seq + 1
  WHERE id = 1;

  RETURN v_prefix || '/' || v_fy || '/' || LPAD(v_seq::TEXT, 4, '0');
END;
$$;

-- 11. RLS & Grants (zero direct client writes to payment status, refunds, invoices, or webhook_events)
GRANT SELECT ON public.payments, public.refunds, public.webhook_events TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.payments, public.refunds, public.webhook_events, public.invoices FROM anon, authenticated;

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payments_select" ON public.payments;
CREATE POLICY "payments_select" ON public.payments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (
          o.user_id = auth.uid()
          OR public.current_user_role() IN ('super_admin', 'store_manager', 'order_manager', 'accountant')
        )
    )
  );

DROP POLICY IF EXISTS "payments_admin_manage" ON public.payments;

DROP POLICY IF EXISTS "refunds_select" ON public.refunds;
CREATE POLICY "refunds_select" ON public.refunds FOR SELECT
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

DROP POLICY IF EXISTS "webhook_events_admin_select" ON public.webhook_events;
CREATE POLICY "webhook_events_admin_select" ON public.webhook_events FOR SELECT
  USING (public.current_user_role() IN ('super_admin', 'store_manager', 'accountant'));

DROP POLICY IF EXISTS "invoices_write" ON public.invoices;

-- 12. Stock Restoration Helper (idempotent guard via stock_deducted & stock_restored)
CREATE OR REPLACE FUNCTION public.restore_order_stock(p_order_id UUID, p_reason TEXT DEFAULT 'Order cancelled/failed')
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_item RECORD;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  IF NOT v_order.stock_deducted OR v_order.stock_restored THEN
    RETURN FALSE;
  END IF;

  FOR v_item IN
    SELECT variant_id, quantity
    FROM public.order_items
    WHERE order_id = p_order_id AND variant_id IS NOT NULL
  LOOP
    UPDATE public.product_variants
    SET stock_quantity = stock_quantity + v_item.quantity
    WHERE id = v_item.variant_id;

    INSERT INTO public.inventory_logs (variant_id, change_qty, reason)
    VALUES (v_item.variant_id, v_item.quantity, COALESCE(p_reason, 'Stock restored') || ' (' || v_order.order_number || ')');
  END LOOP;

  UPDATE public.orders
  SET stock_restored = TRUE
  WHERE id = p_order_id;

  RETURN TRUE;
END;
$$;

-- 13. Atomic Idempotent Payment Confirmation RPC (used by verify-razorpay-payment & razorpay-webhook)
CREATE OR REPLACE FUNCTION public.confirm_razorpay_payment(
  p_order_id UUID,
  p_razorpay_order_id TEXT,
  p_razorpay_payment_id TEXT,
  p_razorpay_signature TEXT,
  p_method TEXT,
  p_raw_payload JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_next_status public.order_status;
  v_already_paid BOOLEAN := FALSE;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  v_already_paid := (v_order.payment_status = 'paid');

  UPDATE public.payments
  SET razorpay_payment_id = COALESCE(p_razorpay_payment_id, razorpay_payment_id),
      razorpay_signature = COALESCE(NULLIF(p_razorpay_signature, ''), razorpay_signature),
      method = COALESCE(p_method, method),
      status = 'paid',
      verified_at = COALESCE(verified_at, NOW()),
      raw_payload = COALESCE(p_raw_payload, raw_payload)
  WHERE razorpay_order_id = p_razorpay_order_id;

  IF NOT FOUND THEN
    INSERT INTO public.payments (
      order_id, user_id, provider, razorpay_order_id, razorpay_payment_id, razorpay_signature,
      amount, amount_paise, currency, method, status, verified_at, raw_payload
    ) VALUES (
      v_order.id, v_order.user_id, 'razorpay', p_razorpay_order_id, p_razorpay_payment_id, NULLIF(p_razorpay_signature, ''),
      v_order.grand_total, ROUND(v_order.grand_total * 100)::INTEGER, 'INR', p_method, 'paid', NOW(), COALESCE(p_raw_payload, '{}'::jsonb)
    )
    ON CONFLICT (razorpay_payment_id) DO NOTHING;
  END IF;

  IF v_already_paid THEN
    RETURN jsonb_build_object(
      'already_confirmed', TRUE,
      'order_id', v_order.id,
      'order_number', v_order.order_number,
      'order_status', v_order.order_status,
      'payment_status', v_order.payment_status
    );
  END IF;

  v_next_status := CASE
    WHEN v_order.order_status = 'pending_payment' THEN
      CASE WHEN v_order.requires_design_review THEN 'pending_design_review'::public.order_status ELSE 'confirmed'::public.order_status END
    ELSE v_order.order_status
  END;

  UPDATE public.orders
  SET payment_status = 'paid'::public.payment_status,
      razorpay_order_id = p_razorpay_order_id,
      razorpay_payment_id = p_razorpay_payment_id,
      order_status = v_next_status
  WHERE id = v_order.id;

  RETURN jsonb_build_object(
    'already_confirmed', FALSE,
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'order_status', v_next_status,
    'payment_status', 'paid'
  );
END;
$$;

-- 14. Server-Authoritative Order Placement RPC
-- Validates prices, stock, coupons, delivery zones/slots, COD/Razorpay toggles, and per-item GST (CGST+SGST vs IGST) server-side.
CREATE OR REPLACE FUNCTION public.place_storefront_order(p_order JSONB, p_items JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_auth_uid UUID := auth.uid();
  v_user_id UUID;
  v_biz public.business_settings%ROWTYPE;
  v_payment_method public.payment_method;
  v_fulfillment_type public.fulfillment_type;
  v_delivery_date DATE;
  v_delivery_slot_id UUID;
  v_slot_label TEXT := NULL;
  v_zone_state TEXT := NULL;
  v_zone_free_above NUMERIC(10,2) := NULL;
  v_zone_fee NUMERIC(10,2) := NULL;
  v_zone_cod_allowed BOOLEAN := TRUE;
  v_zone_pincode TEXT := NULL;
  v_has_zone BOOLEAN := FALSE;
  v_active_zone_count INTEGER := 0;
  v_pincode TEXT;
  v_delivery_state TEXT;
  v_coupon_code TEXT;
  v_coupon public.coupons%ROWTYPE;

  v_item JSONB;
  v_prod_id UUID;
  v_var_id UUID;
  v_qty INTEGER;
  v_variant public.product_variants%ROWTYPE;
  v_product public.products%ROWTYPE;
  v_gst_slab public.gst_rates%ROWTYPE;
  v_prod_name TEXT := NULL;
  v_addon JSONB;
  v_addons_total NUMERIC(10,2);
  v_unit_price NUMERIC(10,2);
  v_mrp NUMERIC(10,2);
  v_hsn TEXT;
  v_item_gst_rate NUMERIC(5,2);
  v_item_inclusive BOOLEAN;
  v_line_total NUMERIC(10,2);

  v_subtotal NUMERIC(10,2) := 0;
  v_discount NUMERIC(10,2) := 0;
  v_subtotal_after_discount NUMERIC(10,2) := 0;
  v_delivery_fee NUMERIC(10,2) := 0;
  v_slot_surcharge NUMERIC(10,2) := 0;
  v_cgst_total NUMERIC(10,2) := 0;
  v_sgst_total NUMERIC(10,2) := 0;
  v_igst_total NUMERIC(10,2) := 0;
  v_total_tax NUMERIC(10,2) := 0;
  v_grand_total NUMERIC(10,2) := 0;
  v_is_interstate BOOLEAN := FALSE;
  v_free_threshold NUMERIC(10,2) := 0;
  v_requires_review BOOLEAN := FALSE;
  v_initial_order_status TEXT;
  v_order public.orders%ROWTYPE;
  v_slot_orders_count INTEGER := 0;
  v_item_rows JSONB := '[]'::jsonb;
  v_stock_deducted BOOLEAN := FALSE;

  v_remaining_discount NUMERIC(10,2) := 0;
  v_idx INTEGER := 0;
  v_item_count INTEGER := 0;
  v_line_discount NUMERIC(10,2);
  v_line_after_disc NUMERIC(10,2);
  v_line_taxable NUMERIC(10,2);
  v_line_tax NUMERIC(10,2);
  v_line_payable NUMERIC(10,2);
  v_line_cgst NUMERIC(10,2);
  v_line_sgst NUMERIC(10,2);
  v_line_igst NUMERIC(10,2);
  v_ship_base NUMERIC(10,2);
  v_ship_rate NUMERIC(5,2);
  v_ship_tax NUMERIC(10,2);
  v_ship_cgst NUMERIC(10,2);
  v_ship_sgst NUMERIC(10,2);
  v_ship_igst NUMERIC(10,2);
  v_ship_payable NUMERIC(10,2);
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart cannot be empty.';
  END IF;

  SELECT * INTO v_biz FROM public.business_settings WHERE id = 1;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Store settings not initialized.';
  END IF;

  IF v_biz.maintenance_mode THEN
    RAISE EXCEPTION 'CAKETATTVA checkout is temporarily paused for maintenance.';
  END IF;

  v_user_id := COALESCE(v_auth_uid, NULLIF(p_order->>'user_id', '')::UUID);
  IF v_auth_uid IS NULL AND NOT v_biz.allow_guest_checkout THEN
    RAISE EXCEPTION 'Please sign in before placing an order.';
  END IF;

  v_payment_method := COALESCE(NULLIF(p_order->>'payment_method', ''), 'razorpay')::public.payment_method;
  IF v_payment_method = 'razorpay' AND NOT v_biz.razorpay_enabled THEN
    RAISE EXCEPTION 'Online Razorpay payments are currently disabled.';
  END IF;

  v_fulfillment_type := COALESCE(NULLIF(p_order->>'fulfillment_type', ''), 'home_delivery')::public.fulfillment_type;
  v_delivery_date := COALESCE(NULLIF(p_order->>'delivery_date', '')::DATE, CURRENT_DATE);

  -- 1. Validate & sum items authoritatively, checking and locking variant stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    v_qty := GREATEST(1, COALESCE((v_item->>'quantity')::INTEGER, 1));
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

    v_addons_total := 0;
    IF jsonb_typeof(v_item->'addons_snapshot') = 'array' THEN
      FOR v_addon IN SELECT * FROM jsonb_array_elements(v_item->'addons_snapshot') LOOP
        v_addons_total := v_addons_total + (GREATEST(0, COALESCE((v_addon->>'price')::NUMERIC, 0)) * GREATEST(1, COALESCE((v_addon->>'quantity')::INTEGER, 1)));
      END LOOP;
    END IF;

    v_hsn := COALESCE(NULLIF(v_item->>'hsn_code_snapshot', ''), v_biz.hsn_cakes, '1905');
    v_item_gst_rate := COALESCE(v_biz.default_gst_rate_pct, 5);
    v_item_inclusive := COALESCE(v_biz.prices_include_tax, TRUE);

    IF v_var_id IS NOT NULL THEN
      SELECT * INTO v_variant FROM public.product_variants WHERE id = v_var_id FOR UPDATE;
      IF NOT FOUND OR NOT v_variant.is_active THEN
        RAISE EXCEPTION 'Selected cake variant is no longer available.';
      END IF;
      IF v_variant.stock_quantity < v_qty THEN
        RAISE EXCEPTION 'Insufficient stock for % (% left).', COALESCE(v_item->>'product_name_snapshot', 'cake'), v_variant.stock_quantity;
      END IF;

      SELECT * INTO v_product FROM public.products WHERE id = v_variant.product_id;
      IF FOUND THEN
        v_prod_id := v_product.id;
        v_prod_name := v_product.name;
        v_hsn := COALESCE(NULLIF(v_product.hsn_code, ''), v_hsn);
        v_item_inclusive := COALESCE(v_product.is_tax_inclusive, v_biz.prices_include_tax, TRUE);
        IF v_product.gst_rate IS NOT NULL THEN
          v_item_gst_rate := v_product.gst_rate;
        ELSIF v_product.gst_rate_id IS NOT NULL THEN
          SELECT * INTO v_gst_slab FROM public.gst_rates WHERE id = v_product.gst_rate_id;
          IF FOUND THEN
            v_item_gst_rate := GREATEST(v_gst_slab.igst_percent, v_gst_slab.cgst_percent + v_gst_slab.sgst_percent);
            v_hsn := COALESCE(NULLIF(v_gst_slab.hsn_code, ''), v_hsn);
          END IF;
        END IF;
        IF v_product.requires_design_approval THEN
          v_requires_review := TRUE;
        END IF;
      ELSE
        v_prod_name := NULL;
      END IF;

      v_unit_price := v_variant.selling_price;
      v_mrp := v_variant.mrp;

      UPDATE public.product_variants
      SET stock_quantity = stock_quantity - v_qty
      WHERE id = v_variant.id;
      v_stock_deducted := TRUE;
    ELSIF v_prod_id IS NOT NULL THEN
      SELECT * INTO v_product FROM public.products WHERE id = v_prod_id;
      IF NOT FOUND OR NOT v_product.is_active THEN
        RAISE EXCEPTION 'Selected cake is currently unavailable.';
      END IF;
      v_prod_name := v_product.name;
      v_hsn := COALESCE(NULLIF(v_product.hsn_code, ''), v_hsn);
      v_item_inclusive := COALESCE(v_product.is_tax_inclusive, v_biz.prices_include_tax, TRUE);
      IF v_product.gst_rate IS NOT NULL THEN
        v_item_gst_rate := v_product.gst_rate;
      ELSIF v_product.gst_rate_id IS NOT NULL THEN
        SELECT * INTO v_gst_slab FROM public.gst_rates WHERE id = v_product.gst_rate_id;
        IF FOUND THEN
          v_item_gst_rate := GREATEST(v_gst_slab.igst_percent, v_gst_slab.cgst_percent + v_gst_slab.sgst_percent);
          v_hsn := COALESCE(NULLIF(v_gst_slab.hsn_code, ''), v_hsn);
        END IF;
      END IF;
      IF v_product.requires_design_approval THEN
        v_requires_review := TRUE;
      END IF;
      v_unit_price := v_product.base_price;
      v_mrp := v_product.base_mrp;
    ELSE
      -- Bespoke Custom Studio cake builder item
      v_prod_name := NULL;
      v_unit_price := GREATEST(500, COALESCE((v_item->>'unit_price_snapshot')::NUMERIC, 500));
      v_mrp := GREATEST(v_unit_price, COALESCE((v_item->>'mrp_snapshot')::NUMERIC, v_unit_price));
      v_requires_review := TRUE;
    END IF;

    IF NULLIF(TRIM(COALESCE(v_item->>'custom_photo_url', '')), '') IS NOT NULL THEN
      v_requires_review := TRUE;
    END IF;

    IF NOT v_biz.is_gst_registered THEN
      v_item_gst_rate := 0;
    END IF;

    v_line_total := ROUND(((v_unit_price + v_addons_total) * v_qty)::NUMERIC, 2);
    v_subtotal := ROUND((v_subtotal + v_line_total)::NUMERIC, 2);

    v_item_rows := v_item_rows || jsonb_build_array(jsonb_build_object(
      'product_id', v_prod_id,
      'variant_id', v_var_id,
      'product_name_snapshot', COALESCE(NULLIF(v_item->>'product_name_snapshot', ''), v_prod_name, 'Artisanal Cake'),
      'variant_label_snapshot', NULLIF(v_item->>'variant_label_snapshot', ''),
      'hsn_code_snapshot', v_hsn,
      'mrp_snapshot', v_mrp,
      'unit_price_snapshot', v_unit_price,
      'quantity', v_qty,
      'cake_inscription', NULLIF(v_item->>'cake_inscription', ''),
      'custom_photo_url', NULLIF(v_item->>'custom_photo_url', ''),
      'addons_snapshot', COALESCE(v_item->'addons_snapshot', '[]'::jsonb),
      'gst_rate', v_item_gst_rate,
      'is_tax_inclusive', v_item_inclusive,
      'line_total', v_line_total
    ));
  END LOOP;

  IF COALESCE((p_order->>'requires_design_review')::BOOLEAN, FALSE) THEN
    v_requires_review := TRUE;
  END IF;

  -- 2. Coupon validation & atomic usage increment
  v_coupon_code := NULLIF(UPPER(TRIM(COALESCE(p_order->>'coupon_code_snapshot', ''))), '');
  IF v_coupon_code IS NOT NULL THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE UPPER(code) = v_coupon_code AND is_active = TRUE
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Coupon code % is invalid or inactive.', v_coupon_code;
    END IF;
    IF NOW() < v_coupon.valid_from OR (v_coupon.valid_until IS NOT NULL AND NOW() > v_coupon.valid_until) THEN
      RAISE EXCEPTION 'Coupon % has expired or is not yet active.', v_coupon_code;
    END IF;
    IF v_coupon.usage_limit IS NOT NULL AND v_coupon.used_count >= v_coupon.usage_limit THEN
      RAISE EXCEPTION 'Coupon % has reached its usage limit.', v_coupon_code;
    END IF;
    IF v_subtotal < v_coupon.min_order_amount THEN
      RAISE EXCEPTION 'Minimum order value of INR % required for coupon %.', v_coupon.min_order_amount, v_coupon_code;
    END IF;

    IF v_coupon.discount_type = 'flat' THEN
      v_discount := ROUND(v_coupon.discount_value, 2);
    ELSE
      v_discount := ROUND((v_subtotal * v_coupon.discount_value) / 100.0, 2);
    END IF;

    IF v_coupon.max_discount_amount IS NOT NULL AND v_discount > v_coupon.max_discount_amount THEN
      v_discount := ROUND(v_coupon.max_discount_amount, 2);
    END IF;
    v_discount := LEAST(v_subtotal, GREATEST(0, v_discount));

    UPDATE public.coupons SET used_count = used_count + 1 WHERE id = v_coupon.id;
  END IF;

  v_subtotal_after_discount := GREATEST(0, ROUND((v_subtotal - v_discount)::NUMERIC, 2));

  -- 3. Shipping Zone & Delivery Slot fees
  v_pincode := NULLIF(REGEXP_REPLACE(COALESCE(p_order->'shipping_address_snapshot'->>'pincode', ''), '[^0-9]', '', 'g'), '');
  SELECT COUNT(*) INTO v_active_zone_count FROM public.shipping_zones WHERE is_active = TRUE;

  IF v_fulfillment_type = 'home_delivery' AND v_active_zone_count > 0 THEN
    IF v_pincode IS NULL OR LENGTH(v_pincode) <> 6 THEN
      RAISE EXCEPTION 'A valid 6-digit delivery pin code is required.';
    END IF;

    SELECT state, free_delivery_above, delivery_fee, cod_allowed, pincode
      INTO v_zone_state, v_zone_free_above, v_zone_fee, v_zone_cod_allowed, v_zone_pincode
    FROM public.shipping_zones WHERE is_active = TRUE AND pincode = v_pincode LIMIT 1;
    IF NOT FOUND THEN
      SELECT state, free_delivery_above, delivery_fee, cod_allowed, pincode
        INTO v_zone_state, v_zone_free_above, v_zone_fee, v_zone_cod_allowed, v_zone_pincode
      FROM public.shipping_zones WHERE is_active = TRUE AND LEFT(pincode, 3) = LEFT(v_pincode, 3) LIMIT 1;
    END IF;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Pin code % is outside active delivery zones.', v_pincode;
    END IF;
    v_has_zone := TRUE;
  END IF;

  v_delivery_slot_id := CASE
    WHEN COALESCE(p_order->>'delivery_slot_id', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      THEN (p_order->>'delivery_slot_id')::UUID
    ELSE NULL
  END;

  IF v_delivery_slot_id IS NOT NULL THEN
    DECLARE
      v_slot_max INTEGER;
      v_slot_extra NUMERIC(10,2);
    BEGIN
      SELECT slot_label, max_orders_per_slot, extra_charge
        INTO v_slot_label, v_slot_max, v_slot_extra
      FROM public.delivery_slots WHERE id = v_delivery_slot_id AND is_active = TRUE;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Selected delivery time slot is not active.';
      END IF;
      SELECT COUNT(*) INTO v_slot_orders_count
      FROM public.orders
      WHERE delivery_date = v_delivery_date
        AND delivery_slot_snapshot = v_slot_label
        AND order_status NOT IN ('cancelled', 'refunded');
      IF v_slot_orders_count >= v_slot_max THEN
        RAISE EXCEPTION 'The % slot on % is full. Please choose another window.', v_slot_label, v_delivery_date;
      END IF;
      v_slot_surcharge := ROUND(v_slot_extra, 2);
    END;
  ELSE
    v_slot_surcharge := GREATEST(0, COALESCE((p_order->>'slot_surcharge')::NUMERIC, 0));
  END IF;

  IF v_fulfillment_type = 'store_pickup' THEN
    v_delivery_fee := 0;
  ELSE
    v_free_threshold := CASE
      WHEN v_has_zone AND v_zone_free_above IS NOT NULL THEN v_zone_free_above
      ELSE COALESCE(v_biz.free_delivery_threshold, 1499)
    END;
    IF v_free_threshold > 0 AND v_subtotal_after_discount >= v_free_threshold THEN
      v_delivery_fee := 0;
    ELSE
      v_delivery_fee := CASE
        WHEN v_has_zone THEN v_zone_fee
        ELSE COALESCE(v_biz.default_delivery_fee, 49)
      END;
    END IF;
  END IF;

  -- 4. Place of Supply (Intra-State CGST+SGST vs Inter-State IGST) & Proportional Line-Item GST
  v_delivery_state := CASE
    WHEN v_fulfillment_type = 'store_pickup' THEN v_biz.business_state
    ELSE COALESCE(
      NULLIF(TRIM(COALESCE(p_order->'shipping_address_snapshot'->>'state', '')), ''),
      CASE WHEN v_has_zone THEN v_zone_state ELSE v_biz.business_state END
    )
  END;

  v_is_interstate := (
    NULLIF(TRIM(COALESCE(v_biz.business_state, '')), '') IS NOT NULL
    AND NULLIF(TRIM(COALESCE(v_delivery_state, '')), '') IS NOT NULL
    AND LOWER(TRIM(v_biz.business_state)) <> LOWER(TRIM(v_delivery_state))
  );

  v_item_count := jsonb_array_length(v_item_rows);
  v_remaining_discount := v_discount;

  -- First pass computes per-line GST & totals before inserting order
  DECLARE
    v_computed_items JSONB := '[]'::jsonb;
  BEGIN
    FOR v_item IN SELECT * FROM jsonb_array_elements(v_item_rows) LOOP
      v_idx := v_idx + 1;
      v_line_total := COALESCE((v_item->>'line_total')::NUMERIC, 0);
      v_item_gst_rate := COALESCE((v_item->>'gst_rate')::NUMERIC, 0);
      v_item_inclusive := COALESCE((v_item->>'is_tax_inclusive')::BOOLEAN, TRUE);

      IF v_idx = v_item_count THEN
        v_line_discount := v_remaining_discount;
      ELSIF v_subtotal > 0 THEN
        v_line_discount := LEAST(v_remaining_discount, ROUND(((v_discount * v_line_total) / v_subtotal)::NUMERIC, 2));
      ELSE
        v_line_discount := 0;
      END IF;
      v_remaining_discount := GREATEST(0, ROUND((v_remaining_discount - v_line_discount)::NUMERIC, 2));
      v_line_after_disc := GREATEST(0, ROUND((v_line_total - v_line_discount)::NUMERIC, 2));

      IF v_biz.is_gst_registered AND v_item_gst_rate > 0 AND v_line_after_disc > 0 THEN
        IF v_item_inclusive THEN
          v_line_taxable := ROUND((v_line_after_disc / (1 + v_item_gst_rate / 100.0))::NUMERIC, 2);
          v_line_tax := ROUND((v_line_after_disc - v_line_taxable)::NUMERIC, 2);
          v_line_payable := v_line_after_disc;
        ELSE
          v_line_taxable := v_line_after_disc;
          v_line_tax := ROUND(((v_line_after_disc * v_item_gst_rate) / 100.0)::NUMERIC, 2);
          v_line_payable := ROUND((v_line_taxable + v_line_tax)::NUMERIC, 2);
        END IF;
      ELSE
        v_line_taxable := v_line_after_disc;
        v_line_tax := 0;
        v_line_payable := v_line_after_disc;
      END IF;

      IF v_is_interstate THEN
        v_line_cgst := 0;
        v_line_sgst := 0;
        v_line_igst := v_line_tax;
      ELSE
        v_line_cgst := ROUND((v_line_tax / 2.0)::NUMERIC, 2);
        v_line_sgst := ROUND((v_line_tax - v_line_cgst)::NUMERIC, 2);
        v_line_igst := 0;
      END IF;

      v_cgst_total := ROUND((v_cgst_total + v_line_cgst)::NUMERIC, 2);
      v_sgst_total := ROUND((v_sgst_total + v_line_sgst)::NUMERIC, 2);
      v_igst_total := ROUND((v_igst_total + v_line_igst)::NUMERIC, 2);
      v_grand_total := ROUND((v_grand_total + v_line_payable)::NUMERIC, 2);

      v_computed_items := v_computed_items || jsonb_build_array(
        v_item || jsonb_build_object(
          'cgst_rate_snapshot', CASE WHEN v_item_gst_rate > 0 AND NOT v_is_interstate THEN ROUND((v_item_gst_rate / 2.0)::NUMERIC, 2) ELSE 0 END,
          'sgst_rate_snapshot', CASE WHEN v_item_gst_rate > 0 AND NOT v_is_interstate THEN ROUND((v_item_gst_rate / 2.0)::NUMERIC, 2) ELSE 0 END,
          'igst_rate_snapshot', CASE WHEN v_item_gst_rate > 0 AND v_is_interstate THEN v_item_gst_rate ELSE 0 END,
          'line_tax_amount', v_line_tax
        )
      );
    END LOOP;
    v_item_rows := v_computed_items;
  END;

  -- Shipping & Slot Surcharge + optional Shipping GST
  v_ship_base := ROUND((v_delivery_fee + v_slot_surcharge)::NUMERIC, 2);
  v_ship_rate := CASE
    WHEN v_biz.is_gst_registered AND v_biz.shipping_is_taxable AND v_ship_base > 0
      THEN COALESCE(v_biz.shipping_gst_rate_pct, v_biz.default_gst_rate_pct, 5)
    ELSE 0
  END;

  IF v_ship_rate > 0 THEN
    IF v_biz.prices_include_tax THEN
      v_ship_tax := ROUND((v_ship_base - ROUND((v_ship_base / (1 + v_ship_rate / 100.0))::NUMERIC, 2))::NUMERIC, 2);
      v_ship_payable := v_ship_base;
    ELSE
      v_ship_tax := ROUND(((v_ship_base * v_ship_rate) / 100.0)::NUMERIC, 2);
      v_ship_payable := ROUND((v_ship_base + v_ship_tax)::NUMERIC, 2);
    END IF;

    IF v_is_interstate THEN
      v_ship_cgst := 0; v_ship_sgst := 0; v_ship_igst := v_ship_tax;
    ELSE
      v_ship_cgst := ROUND((v_ship_tax / 2.0)::NUMERIC, 2);
      v_ship_sgst := ROUND((v_ship_tax - v_ship_cgst)::NUMERIC, 2);
      v_ship_igst := 0;
    END IF;
    v_cgst_total := ROUND((v_cgst_total + v_ship_cgst)::NUMERIC, 2);
    v_sgst_total := ROUND((v_sgst_total + v_ship_sgst)::NUMERIC, 2);
    v_igst_total := ROUND((v_igst_total + v_ship_igst)::NUMERIC, 2);
  ELSE
    v_ship_payable := v_ship_base;
  END IF;

  v_grand_total := ROUND((v_grand_total + v_ship_payable)::NUMERIC, 2);
  v_total_tax := ROUND((v_cgst_total + v_sgst_total + v_igst_total)::NUMERIC, 2);

  -- 5. Enforce COD Eligibility Rules
  IF v_payment_method = 'cod' THEN
    IF NOT v_biz.cod_enabled THEN
      RAISE EXCEPTION 'Cash on Delivery is currently disabled.';
    END IF;
    IF v_biz.cod_blocked_for_custom AND v_requires_review THEN
      RAISE EXCEPTION 'Custom & Photo cakes require 100%% online prepayment.';
    END IF;
    IF v_grand_total < COALESCE(v_biz.cod_min_order_amount, 0) THEN
      RAISE EXCEPTION 'Minimum order value for Cash on Delivery is INR %.', v_biz.cod_min_order_amount;
    END IF;
    IF v_grand_total >= v_biz.cod_max_order_amount THEN
      RAISE EXCEPTION 'Cash on Delivery is available only under INR %.', v_biz.cod_max_order_amount;
    END IF;
    IF v_fulfillment_type = 'home_delivery' AND v_has_zone AND NOT v_zone_cod_allowed THEN
      RAISE EXCEPTION 'Cash on Delivery is not supported for pin code %.', v_zone_pincode;
    END IF;
  END IF;

  -- 6. Razorpay orders MUST start as pending_payment / payment_status = 'pending' until verified
  IF v_payment_method = 'razorpay' THEN
    v_initial_order_status := 'pending_payment';
  ELSIF v_requires_review THEN
    v_initial_order_status := 'pending_design_review';
  ELSE
    v_initial_order_status := 'confirmed';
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
    requires_design_review,
    stock_deducted,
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
    v_fulfillment_type,
    CASE WHEN p_order->'shipping_address_snapshot' IS NULL OR jsonb_typeof(p_order->'shipping_address_snapshot') = 'null'
      THEN NULL ELSE p_order->'shipping_address_snapshot' END,
    v_delivery_date,
    COALESCE(v_slot_label, NULLIF(p_order->>'delivery_slot_snapshot', '')),
    v_subtotal,
    v_discount,
    v_coupon_code,
    v_delivery_fee,
    v_slot_surcharge,
    v_cgst_total,
    v_sgst_total,
    v_igst_total,
    v_grand_total,
    v_payment_method,
    'pending'::public.payment_status,
    v_initial_order_status::public.order_status,
    v_requires_review,
    v_stock_deducted,
    COALESCE((p_order->>'is_gift')::BOOLEAN, FALSE),
    NULLIF(p_order->>'gift_message', ''),
    NULLIF(p_order->>'customer_gstin', ''),
    NULLIF(p_order->>'customer_company_name', '')
  )
  RETURNING * INTO v_order;

  -- 7. Insert Order Items + Inventory Logs
  FOR v_item IN SELECT * FROM jsonb_array_elements(v_item_rows) LOOP
    v_prod_id := NULLIF(v_item->>'product_id', '')::UUID;
    v_var_id := NULLIF(v_item->>'variant_id', '')::UUID;
    v_qty := GREATEST(1, COALESCE((v_item->>'quantity')::INTEGER, 1));
    v_line_total := COALESCE((v_item->>'line_total')::NUMERIC, 0);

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
      v_item->>'product_name_snapshot',
      NULLIF(v_item->>'variant_label_snapshot', ''),
      v_item->>'hsn_code_snapshot',
      COALESCE((v_item->>'mrp_snapshot')::NUMERIC, 0),
      COALESCE((v_item->>'unit_price_snapshot')::NUMERIC, 0),
      v_qty,
      NULLIF(v_item->>'cake_inscription', ''),
      NULLIF(v_item->>'custom_photo_url', ''),
      COALESCE(v_item->'addons_snapshot', '[]'::jsonb),
      COALESCE((v_item->>'cgst_rate_snapshot')::NUMERIC, 0),
      COALESCE((v_item->>'sgst_rate_snapshot')::NUMERIC, 0),
      COALESCE((v_item->>'igst_rate_snapshot')::NUMERIC, 0),
      COALESCE((v_item->>'line_tax_amount')::NUMERIC, 0),
      v_line_total
    );

    IF v_var_id IS NOT NULL THEN
      INSERT INTO public.inventory_logs (variant_id, change_qty, reason, performed_by)
      VALUES (v_var_id, -v_qty, 'Order ' || v_order.order_number, v_user_id);
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'id', v_order.id,
    'order_number', v_order.order_number,
    'created_at', v_order.created_at,
    'grand_total', v_order.grand_total,
    'payment_status', v_order.payment_status,
    'order_status', v_order.order_status
  );
END;
$$;

-- 15. Customer-safe Order Cancellation RPC (only before baking starts, restores stock atomically)
CREATE OR REPLACE FUNCTION public.cancel_customer_order(p_order_id UUID, p_reason TEXT DEFAULT 'Cancelled by customer')
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_order public.orders%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  IF v_order.user_id <> v_uid AND NOT public.is_admin_or_staff() THEN
    RAISE EXCEPTION 'Forbidden.';
  END IF;

  IF v_order.order_status NOT IN ('pending_payment', 'pending_design_review', 'confirmed') THEN
    RAISE EXCEPTION 'Order can no longer be cancelled once baking has started.';
  END IF;

  UPDATE public.orders
  SET order_status = 'cancelled'::public.order_status,
      admin_notes = COALESCE(NULLIF(TRIM(p_reason), ''), 'Cancelled by customer')
  WHERE id = p_order_id;

  PERFORM public.restore_order_stock(p_order_id, 'Customer cancellation');
  RETURN TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.restore_order_stock(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_customer_order(UUID, TEXT) TO authenticated;

-- 16. Tighten public get_track_order PII masking for anonymous callers
CREATE OR REPLACE FUNCTION public.get_track_order(p_order_number TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_order_json JSONB;
  v_items JSONB;
  v_can_view_pii BOOLEAN := FALSE;
BEGIN
  PERFORM public.sync_auto_order_statuses();

  SELECT *
    INTO v_order
  FROM public.orders o
  WHERE UPPER(o.order_number) = UPPER(TRIM(COALESCE(p_order_number, '')))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  v_can_view_pii := (
    (auth.uid() IS NOT NULL AND v_order.user_id = auth.uid())
    OR public.is_admin_or_staff()
  );

  SELECT COALESCE(jsonb_agg(to_jsonb(oi) ORDER BY oi.created_at ASC), '[]'::jsonb)
    INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = v_order.id;

  v_order_json := to_jsonb(v_order);
  IF NOT v_can_view_pii THEN
    v_order_json := v_order_json || jsonb_build_object(
      'customer_email', '***',
      'customer_phone', '***',
      'shipping_address_snapshot', CASE
        WHEN v_order.shipping_address_snapshot IS NULL THEN NULL
        ELSE jsonb_build_object(
          'city', v_order.shipping_address_snapshot->>'city',
          'state', v_order.shipping_address_snapshot->>'state',
          'pincode', v_order.shipping_address_snapshot->>'pincode'
        )
      END,
      'customer_gstin', NULL
    );
  END IF;

  RETURN v_order_json || jsonb_build_object('items', v_items);
END;
$$;
