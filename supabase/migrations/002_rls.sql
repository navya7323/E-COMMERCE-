-- ============================================================================
-- CAKETATTVA — Phase 1 Row-Level Security Policies (002_rls.sql)
-- Strict 6-Tier RBAC + Customer & Guest Isolation
-- Roles: super_admin, store_manager, product_manager, order_manager,
--        delivery_staff, accountant
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. SECURITY DEFINER HELPERS (Prevent RLS infinite recursion)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_staff_role()
RETURNS public.staff_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.staff_members
  WHERE user_id = auth.uid()
    AND is_active = TRUE
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_staff_role(VARIADIC allowed_roles public.staff_role[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_members
    WHERE user_id = auth.uid()
      AND is_active = TRUE
      AND role = ANY(allowed_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.get_staff_member_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id
  FROM public.staff_members
  WHERE user_id = auth.uid()
    AND is_active = TRUE
  LIMIT 1;
$$;

-- ----------------------------------------------------------------------------
-- 2. ENABLE RLS ON ALL PUBLIC TABLES
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homepage_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.celebration_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gst_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 3. PROFILES & STAFF_MEMBERS
-- ----------------------------------------------------------------------------
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles FOR SELECT
  USING (
    id = auth.uid()
    OR public.has_staff_role('super_admin', 'store_manager', 'order_manager', 'accountant')
  );

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "staff_members_select"
  ON public.staff_members FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.has_staff_role('super_admin', 'store_manager')
  );

CREATE POLICY "staff_members_manage_super_admin"
  ON public.staff_members FOR ALL
  USING (public.has_staff_role('super_admin'))
  WITH CHECK (public.has_staff_role('super_admin'));

-- ----------------------------------------------------------------------------
-- 4. BUSINESS SETTINGS (Public read safe storefront config; Super Admin write)
-- ----------------------------------------------------------------------------
CREATE POLICY "business_settings_public_read"
  ON public.business_settings FOR SELECT
  USING (TRUE);

CREATE POLICY "business_settings_super_admin_update"
  ON public.business_settings FOR UPDATE
  USING (public.has_staff_role('super_admin'))
  WITH CHECK (public.has_staff_role('super_admin'));

-- ----------------------------------------------------------------------------
-- 5. CATALOG, MOODS, BANNERS, ADD-ONS (Public active read; Catalog Managers write)
-- ----------------------------------------------------------------------------
CREATE POLICY "categories_public_read"
  ON public.categories FOR SELECT
  USING (is_active = TRUE OR public.has_staff_role('super_admin', 'store_manager', 'product_manager'));

CREATE POLICY "categories_staff_write"
  ON public.categories FOR ALL
  USING (public.has_staff_role('super_admin', 'store_manager', 'product_manager'))
  WITH CHECK (public.has_staff_role('super_admin', 'store_manager', 'product_manager'));

CREATE POLICY "moods_public_read"
  ON public.moods FOR SELECT
  USING (is_active = TRUE OR public.has_staff_role('super_admin', 'store_manager', 'product_manager'));

CREATE POLICY "moods_staff_write"
  ON public.moods FOR ALL
  USING (public.has_staff_role('super_admin', 'store_manager', 'product_manager'))
  WITH CHECK (public.has_staff_role('super_admin', 'store_manager', 'product_manager'));

CREATE POLICY "products_public_read"
  ON public.products FOR SELECT
  USING (is_active = TRUE OR public.has_staff_role('super_admin', 'store_manager', 'product_manager', 'order_manager'));

CREATE POLICY "products_staff_write"
  ON public.products FOR ALL
  USING (public.has_staff_role('super_admin', 'store_manager', 'product_manager'))
  WITH CHECK (public.has_staff_role('super_admin', 'store_manager', 'product_manager'));

CREATE POLICY "product_variants_public_read"
  ON public.product_variants FOR SELECT
  USING (is_active = TRUE OR public.has_staff_role('super_admin', 'store_manager', 'product_manager'));

CREATE POLICY "product_variants_staff_write"
  ON public.product_variants FOR ALL
  USING (public.has_staff_role('super_admin', 'store_manager', 'product_manager'))
  WITH CHECK (public.has_staff_role('super_admin', 'store_manager', 'product_manager'));

CREATE POLICY "product_addons_public_read"
  ON public.product_addons FOR SELECT
  USING (is_active = TRUE OR public.has_staff_role('super_admin', 'store_manager', 'product_manager'));

CREATE POLICY "product_addons_staff_write"
  ON public.product_addons FOR ALL
  USING (public.has_staff_role('super_admin', 'store_manager', 'product_manager'))
  WITH CHECK (public.has_staff_role('super_admin', 'store_manager', 'product_manager'));

CREATE POLICY "homepage_banners_public_read"
  ON public.homepage_banners FOR SELECT
  USING (is_active = TRUE OR public.has_staff_role('super_admin', 'store_manager'));

CREATE POLICY "homepage_banners_staff_write"
  ON public.homepage_banners FOR ALL
  USING (public.has_staff_role('super_admin', 'store_manager'))
  WITH CHECK (public.has_staff_role('super_admin', 'store_manager'));

-- ----------------------------------------------------------------------------
-- 6. CUSTOMER PRIVATE TABLES
-- ----------------------------------------------------------------------------
CREATE POLICY "customer_addresses_own"
  ON public.customer_addresses FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "celebration_reminders_own"
  ON public.celebration_reminders FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "wishlists_own"
  ON public.wishlists FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "loyalty_ledger_own_or_admin"
  ON public.loyalty_ledger FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.has_staff_role('super_admin', 'store_manager', 'accountant')
  );

-- ----------------------------------------------------------------------------
-- 7. DELIVERY ZONES, SLOTS & COUPONS
-- ----------------------------------------------------------------------------
CREATE POLICY "delivery_zones_public_read"
  ON public.delivery_zones FOR SELECT
  USING (is_active = TRUE OR public.has_staff_role('super_admin', 'store_manager'));

CREATE POLICY "delivery_zones_admin_write"
  ON public.delivery_zones FOR ALL
  USING (public.has_staff_role('super_admin', 'store_manager'))
  WITH CHECK (public.has_staff_role('super_admin', 'store_manager'));

CREATE POLICY "delivery_slots_public_read"
  ON public.delivery_slots FOR SELECT
  USING (is_active = TRUE OR public.has_staff_role('super_admin', 'store_manager'));

CREATE POLICY "delivery_slots_admin_write"
  ON public.delivery_slots FOR ALL
  USING (public.has_staff_role('super_admin', 'store_manager'))
  WITH CHECK (public.has_staff_role('super_admin', 'store_manager'));

CREATE POLICY "coupons_public_read_active"
  ON public.coupons FOR SELECT
  USING (is_active = TRUE OR public.has_staff_role('super_admin', 'store_manager', 'accountant'));

CREATE POLICY "coupons_admin_write"
  ON public.coupons FOR ALL
  USING (public.has_staff_role('super_admin', 'store_manager'))
  WITH CHECK (public.has_staff_role('super_admin', 'store_manager'));

-- ----------------------------------------------------------------------------
-- 8. ORDERS, ITEMS, STATUS HISTORY, PAYMENTS & GST INVOICES
-- ----------------------------------------------------------------------------
CREATE POLICY "orders_select_policy"
  ON public.orders FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.has_staff_role('super_admin', 'store_manager', 'order_manager', 'accountant')
    OR (
      public.has_staff_role('delivery_staff')
      AND assigned_delivery_staff_id = public.get_staff_member_id()
    )
  );

CREATE POLICY "orders_insert_customer_or_guest"
  ON public.orders FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    OR (user_id IS NULL AND guest_email IS NOT NULL)
  );

CREATE POLICY "orders_update_staff"
  ON public.orders FOR UPDATE
  USING (
    (user_id = auth.uid() AND status IN ('pending_payment', 'pending_design_review', 'confirmed'))
    OR public.has_staff_role('super_admin', 'store_manager', 'order_manager')
    OR (
      public.has_staff_role('delivery_staff')
      AND assigned_delivery_staff_id = public.get_staff_member_id()
    )
  )
  WITH CHECK (
    (user_id = auth.uid() AND status IN ('pending_payment', 'pending_design_review', 'confirmed', 'cancelled'))
    OR public.has_staff_role('super_admin', 'store_manager', 'order_manager')
    OR (
      public.has_staff_role('delivery_staff')
      AND assigned_delivery_staff_id = public.get_staff_member_id()
    )
  );

CREATE POLICY "order_items_select_policy"
  ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (
          o.user_id = auth.uid()
          OR public.has_staff_role('super_admin', 'store_manager', 'order_manager', 'accountant')
          OR (public.has_staff_role('delivery_staff') AND o.assigned_delivery_staff_id = public.get_staff_member_id())
        )
    )
  );

CREATE POLICY "order_items_insert_policy"
  ON public.order_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (o.user_id = auth.uid() OR o.user_id IS NULL)
    )
  );

CREATE POLICY "order_status_history_select"
  ON public.order_status_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (
          o.user_id = auth.uid()
          OR public.has_staff_role('super_admin', 'store_manager', 'order_manager', 'delivery_staff', 'accountant')
        )
    )
  );

CREATE POLICY "order_status_history_insert_staff"
  ON public.order_status_history FOR INSERT
  WITH CHECK (public.has_staff_role('super_admin', 'store_manager', 'order_manager', 'delivery_staff'));

CREATE POLICY "payments_select"
  ON public.payments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (
          o.user_id = auth.uid()
          OR public.has_staff_role('super_admin', 'store_manager', 'accountant')
        )
    )
  );

CREATE POLICY "payments_admin_manage"
  ON public.payments FOR ALL
  USING (public.has_staff_role('super_admin', 'store_manager'))
  WITH CHECK (public.has_staff_role('super_admin', 'store_manager'));

CREATE POLICY "gst_invoices_select"
  ON public.gst_invoices FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (
          o.user_id = auth.uid()
          OR public.has_staff_role('super_admin', 'store_manager', 'accountant')
        )
    )
  );

CREATE POLICY "gst_invoices_admin_manage"
  ON public.gst_invoices FOR ALL
  USING (public.has_staff_role('super_admin'))
  WITH CHECK (public.has_staff_role('super_admin'));

-- ----------------------------------------------------------------------------
-- 9. REVIEWS, SUPPORT INQUIRIES & AUDIT LOGS
-- ----------------------------------------------------------------------------
CREATE POLICY "reviews_public_approved_read"
  ON public.reviews FOR SELECT
  USING (
    is_approved = TRUE
    OR user_id = auth.uid()
    OR public.has_staff_role('super_admin', 'store_manager')
  );

CREATE POLICY "reviews_insert_own"
  ON public.reviews FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "reviews_moderate_staff"
  ON public.reviews FOR UPDATE
  USING (public.has_staff_role('super_admin', 'store_manager'))
  WITH CHECK (public.has_staff_role('super_admin', 'store_manager'));

CREATE POLICY "reviews_delete_staff"
  ON public.reviews FOR DELETE
  USING (public.has_staff_role('super_admin', 'store_manager'));

CREATE POLICY "support_inquiries_insert_anyone"
  ON public.support_inquiries FOR INSERT
  WITH CHECK (TRUE);

CREATE POLICY "support_inquiries_select"
  ON public.support_inquiries FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.has_staff_role('super_admin', 'store_manager')
  );

CREATE POLICY "support_inquiries_update_staff"
  ON public.support_inquiries FOR UPDATE
  USING (public.has_staff_role('super_admin', 'store_manager'))
  WITH CHECK (public.has_staff_role('super_admin', 'store_manager'));

CREATE POLICY "audit_logs_select_admin"
  ON public.audit_logs FOR SELECT
  USING (public.has_staff_role('super_admin', 'accountant'));

CREATE POLICY "audit_logs_insert_staff"
  ON public.audit_logs FOR INSERT
  WITH CHECK (public.has_staff_role('super_admin', 'store_manager', 'product_manager', 'order_manager', 'delivery_staff'));

-- ----------------------------------------------------------------------------
-- 10. STORAGE BUCKET RLS POLICIES
-- ----------------------------------------------------------------------------
CREATE POLICY "product_media_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-media');

CREATE POLICY "product_media_staff_write"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'product-media'
    AND public.has_staff_role('super_admin', 'store_manager', 'product_manager')
  );

CREATE POLICY "product_media_staff_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'product-media'
    AND public.has_staff_role('super_admin', 'store_manager', 'product_manager')
  );

CREATE POLICY "custom_cake_uploads_insert_auth"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'custom-cake-uploads'
    AND auth.role() IN ('authenticated', 'anon')
  );

CREATE POLICY "custom_cake_uploads_read_owner_or_staff"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'custom-cake-uploads'
    AND (
      auth.uid()::TEXT = (storage.foldername(name))[1]
      OR public.has_staff_role('super_admin', 'store_manager', 'order_manager')
    )
  );

CREATE POLICY "invoices_read_owner_or_finance"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'invoices'
    AND (
      auth.uid()::TEXT = (storage.foldername(name))[1]
      OR public.has_staff_role('super_admin', 'store_manager', 'accountant')
    )
  );
