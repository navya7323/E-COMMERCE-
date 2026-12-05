-- ============================================================================
-- CAKETATTVA — Quick Fix for Delivery Pin Codes & Confirm COD Order Checkout
-- Run this short script in Supabase SQL Editor to enable:
--   1. Safe unique sequential order_number generation (no duplicate CT-2026-01001 collisions)
--   2. Atomic guest & signed-in COD/Razorpay order placement RPC (place_storefront_order)
--   3. Public single-order lookup RPC (get_track_order) for /orders/:orderNumber
--   4. Proper anon/authenticated table & sequence grants
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT INSERT ON public.orders, public.order_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- Advance order_number_seq past any existing CT-YYYY-NNNNN orders
SELECT setval(
  'public.order_number_seq',
  GREATEST(
    1008,
    COALESCE(
      (SELECT MAX(RIGHT(order_number, 5)::INTEGER)
       FROM public.orders
       WHERE order_number ~ '^CT-[0-9]{4}-[0-9]{5}$'),
      1008
    )
  )
);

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

-- Optional: schedule background server-side cron every minute if pg_cron is enabled on your Supabase project
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule(
      'caketattva_auto_advance_orders',
      '* * * * *',
      'SELECT public.sync_auto_order_statuses();'
    );
  END IF;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;
