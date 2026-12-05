-- ============================================================================
-- CAKETATTVA — Phase 3 Migration: Staff Operations, Granular Permissions,
-- Staff Tasks & Hardened Database-Level RLS
-- File: supabase/migrations/004_staff_operations.sql
-- Execute manually in Supabase Dashboard -> SQL Editor AFTER database_setup.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ORDERS: Assignment, Delivery Notes & Delivered Timestamp
-- ----------------------------------------------------------------------------
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS assigned_order_manager_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assigned_delivery_staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS delivery_notes TEXT,
  ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_orders_assigned_manager
  ON public.orders(assigned_order_manager_id);

CREATE INDEX IF NOT EXISTS idx_orders_assigned_delivery
  ON public.orders(assigned_delivery_staff_id);


-- ----------------------------------------------------------------------------
-- 2. STAFF PERMISSIONS: Granular Per-User Overrides + Role Defaults
-- ----------------------------------------------------------------------------
ALTER TABLE public.staff_permissions
  ADD COLUMN IF NOT EXISTS is_allowed BOOLEAN NOT NULL DEFAULT TRUE;

-- Sync existing rows cleanly and enforce unique per-user permission override key
CREATE UNIQUE INDEX IF NOT EXISTS uq_staff_permissions_user_key
  ON public.staff_permissions(user_id, permission_key)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_staff_permissions_user_lookup
  ON public.staff_permissions(user_id, permission_key);

-- Standardized 12 Phase-3 Staff Permission Keys:
--   orders.view, orders.update_status, orders.approve_custom_design, orders.assign_delivery
--   products.view, products.edit, inventory.adjust_stock
--   customers.view_basic, support.manage_reviews_and_inquiries
--   deliveries.view_assigned, deliveries.update_status
--   reports.view_financials

CREATE OR REPLACE FUNCTION public.has_permission(p_key TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_role public.user_role;
  v_active BOOLEAN;
  v_override BOOLEAN;
BEGIN
  IF v_uid IS NULL THEN
    RETURN FALSE;
  END IF;

  SELECT role, is_active
  INTO v_role, v_active
  FROM public.profiles
  WHERE id = v_uid;

  -- Suspended or missing staff accounts have zero permissions
  IF v_role IS NULL OR v_active IS DISTINCT FROM TRUE THEN
    RETURN FALSE;
  END IF;

  -- Super Admin bypasses all checks
  IF v_role = 'super_admin' THEN
    RETURN TRUE;
  END IF;

  -- 1) Explicit user-level override in staff_permissions
  SELECT sp.is_allowed
  INTO v_override
  FROM public.staff_permissions sp
  WHERE sp.user_id = v_uid
    AND sp.permission_key = p_key
  ORDER BY sp.updated_at DESC
  LIMIT 1;

  IF v_override IS NOT NULL THEN
    RETURN v_override;
  END IF;

  -- 2) Default role-level permission mapping
  CASE v_role
    WHEN 'store_manager' THEN
      RETURN p_key IN (
        'orders.view',
        'orders.update_status',
        'orders.approve_custom_design',
        'orders.assign_delivery',
        'products.view',
        'products.edit',
        'inventory.adjust_stock',
        'customers.view_basic',
        'support.manage_reviews_and_inquiries',
        'deliveries.view_assigned',
        'deliveries.update_status',
        'reports.view_financials'
      );
    WHEN 'order_manager' THEN
      RETURN p_key IN (
        'orders.view',
        'orders.update_status',
        'orders.approve_custom_design',
        'orders.assign_delivery',
        'products.view',
        'customers.view_basic',
        'support.manage_reviews_and_inquiries'
      );
    WHEN 'product_manager' THEN
      RETURN p_key IN (
        'products.view',
        'products.edit',
        'inventory.adjust_stock'
      );
    WHEN 'delivery_staff' THEN
      RETURN p_key IN (
        'deliveries.view_assigned',
        'deliveries.update_status'
      );
    WHEN 'accountant' THEN
      RETURN p_key IN (
        'orders.view',
        'reports.view_financials'
      );
    ELSE
      RETURN FALSE;
  END CASE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.has_permission(TEXT) TO authenticated;


-- ----------------------------------------------------------------------------
-- 3. STAFF TASKS & WORK QUEUE (public.staff_tasks)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.staff_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  priority TEXT NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  due_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_staff_tasks_assigned
  ON public.staff_tasks(assigned_to, status, due_at);

DROP TRIGGER IF EXISTS trg_staff_tasks_updated ON public.staff_tasks;
CREATE TRIGGER trg_staff_tasks_updated
  BEFORE UPDATE ON public.staff_tasks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.staff_tasks ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff_tasks TO authenticated;


-- ----------------------------------------------------------------------------
-- 4. HARDENED DATABASE-LEVEL RLS POLICIES GATED BY has_permission()
-- ----------------------------------------------------------------------------

-- 4.1 PROFILES: Self-read, Store/Super Admin, or Scoped Basic Customer View
DROP POLICY IF EXISTS "profiles_select_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_self_or_admin" ON public.profiles FOR SELECT
  USING (
    id = auth.uid()
    OR public.current_user_role() IN ('super_admin', 'store_manager')
    OR public.has_permission('customers.view_basic')
    OR public.has_permission('orders.view')
  );

-- 4.2 CUSTOMER ADDRESSES: Delivery staff restricted ONLY to addresses linked to assigned orders
DROP POLICY IF EXISTS "customer_addresses_self_or_staff" ON public.customer_addresses;
CREATE POLICY "customer_addresses_self_or_staff" ON public.customer_addresses FOR ALL
  USING (
    user_id = auth.uid()
    OR public.current_user_role() IN ('super_admin', 'store_manager')
    OR public.has_permission('customers.view_basic')
    OR (
      public.has_permission('deliveries.view_assigned')
      AND EXISTS (
        SELECT 1 FROM public.orders o
        WHERE o.user_id = customer_addresses.user_id
          AND o.assigned_delivery_staff_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    user_id = auth.uid()
    OR public.current_user_role() IN ('super_admin', 'store_manager')
  );

-- 4.3 PRODUCTS & VARIANTS & INVENTORY LOGS
DROP POLICY IF EXISTS "products_admin_write" ON public.products;
CREATE POLICY "products_admin_write" ON public.products FOR ALL
  USING (public.has_permission('products.edit'))
  WITH CHECK (public.has_permission('products.edit'));

DROP POLICY IF EXISTS "product_variants_admin_write" ON public.product_variants;
CREATE POLICY "product_variants_admin_write" ON public.product_variants FOR ALL
  USING (
    public.has_permission('products.edit')
    OR public.has_permission('inventory.adjust_stock')
  )
  WITH CHECK (
    public.has_permission('products.edit')
    OR public.has_permission('inventory.adjust_stock')
  );

DROP POLICY IF EXISTS "inventory_logs_admin" ON public.inventory_logs;
CREATE POLICY "inventory_logs_admin" ON public.inventory_logs FOR SELECT
  USING (
    public.has_permission('products.view')
    OR public.has_permission('inventory.adjust_stock')
  );

DROP POLICY IF EXISTS "inventory_logs_insert" ON public.inventory_logs;
CREATE POLICY "inventory_logs_insert" ON public.inventory_logs FOR INSERT
  WITH CHECK (public.has_permission('inventory.adjust_stock'));

-- 4.4 ORDERS & ORDER ITEMS: Delivery staff strictly scoped to assigned_delivery_staff_id;
--     Accountants remain strictly read-only (SELECT only via reports.view_financials).
DROP POLICY IF EXISTS "orders_select" ON public.orders;
CREATE POLICY "orders_select" ON public.orders FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.has_permission('orders.view')
    OR public.has_permission('reports.view_financials')
    OR (
      public.has_permission('deliveries.view_assigned')
      AND assigned_delivery_staff_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "orders_update" ON public.orders;
CREATE POLICY "orders_update" ON public.orders FOR UPDATE
  USING (
    public.has_permission('orders.update_status')
    OR public.has_permission('orders.approve_custom_design')
    OR public.has_permission('orders.assign_delivery')
    OR (
      public.has_permission('deliveries.update_status')
      AND assigned_delivery_staff_id = auth.uid()
    )
  )
  WITH CHECK (
    public.has_permission('orders.update_status')
    OR public.has_permission('orders.approve_custom_design')
    OR public.has_permission('orders.assign_delivery')
    OR (
      public.has_permission('deliveries.update_status')
      AND assigned_delivery_staff_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "order_items_select" ON public.order_items;
CREATE POLICY "order_items_select" ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (
          o.user_id = auth.uid()
          OR public.has_permission('orders.view')
          OR public.has_permission('reports.view_financials')
          OR (
            public.has_permission('deliveries.view_assigned')
            AND o.assigned_delivery_staff_id = auth.uid()
          )
        )
    )
  );

-- 4.5 INVOICES (Accountant read-only SELECT via reports.view_financials)
DROP POLICY IF EXISTS "invoices_select" ON public.invoices;
CREATE POLICY "invoices_select" ON public.invoices FOR SELECT
  USING (
    public.has_permission('reports.view_financials')
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND o.user_id = auth.uid()
    )
  );

-- 4.6 PRODUCT REVIEWS (Moderation gated by support.manage_reviews_and_inquiries)
DROP POLICY IF EXISTS "product_reviews_select" ON public.product_reviews;
CREATE POLICY "product_reviews_select" ON public.product_reviews FOR SELECT
  USING (
    is_approved = TRUE
    OR user_id = auth.uid()
    OR public.has_permission('support.manage_reviews_and_inquiries')
  );

DROP POLICY IF EXISTS "product_reviews_admin_update" ON public.product_reviews;
CREATE POLICY "product_reviews_admin_update" ON public.product_reviews FOR UPDATE
  USING (public.has_permission('support.manage_reviews_and_inquiries'))
  WITH CHECK (public.has_permission('support.manage_reviews_and_inquiries'));

-- 4.7 STAFF TASKS RLS
DROP POLICY IF EXISTS "staff_tasks_select" ON public.staff_tasks;
CREATE POLICY "staff_tasks_select" ON public.staff_tasks FOR SELECT
  USING (
    assigned_to = auth.uid()
    OR assigned_by = auth.uid()
    OR public.current_user_role() IN ('super_admin', 'store_manager')
  );

DROP POLICY IF EXISTS "staff_tasks_insert" ON public.staff_tasks;
CREATE POLICY "staff_tasks_insert" ON public.staff_tasks FOR INSERT
  WITH CHECK (
    public.current_user_role() IN ('super_admin', 'store_manager')
    OR public.has_permission('orders.assign_delivery')
  );

DROP POLICY IF EXISTS "staff_tasks_update" ON public.staff_tasks;
CREATE POLICY "staff_tasks_update" ON public.staff_tasks FOR UPDATE
  USING (
    assigned_to = auth.uid()
    OR public.current_user_role() IN ('super_admin', 'store_manager')
  )
  WITH CHECK (
    assigned_to = auth.uid()
    OR public.current_user_role() IN ('super_admin', 'store_manager')
  );

DROP POLICY IF EXISTS "staff_tasks_delete" ON public.staff_tasks;
CREATE POLICY "staff_tasks_delete" ON public.staff_tasks FOR DELETE
  USING (public.current_user_role() IN ('super_admin', 'store_manager'));

-- 4.8 STAFF PERMISSIONS RLS
DROP POLICY IF EXISTS "staff_permissions_select" ON public.staff_permissions;
CREATE POLICY "staff_permissions_select" ON public.staff_permissions FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.current_user_role() IN ('super_admin', 'store_manager')
  );

DROP POLICY IF EXISTS "staff_permissions_write" ON public.staff_permissions;
CREATE POLICY "staff_permissions_write" ON public.staff_permissions FOR ALL
  USING (public.current_user_role() IN ('super_admin', 'store_manager'))
  WITH CHECK (public.current_user_role() IN ('super_admin', 'store_manager'));

-- 4.9 ACTIVITY LOGS: Staff can read own activity; managers & accountants read all
DROP POLICY IF EXISTS "activity_logs_select" ON public.activity_logs;
CREATE POLICY "activity_logs_select" ON public.activity_logs FOR SELECT
  USING (
    actor_id = auth.uid()
    OR public.current_user_role() IN ('super_admin', 'store_manager')
    OR public.has_permission('reports.view_financials')
  );

DROP POLICY IF EXISTS "activity_logs_insert_staff" ON public.activity_logs;
CREATE POLICY "activity_logs_insert_staff" ON public.activity_logs FOR INSERT
  WITH CHECK (public.is_admin_or_staff());


-- ----------------------------------------------------------------------------
-- 5. IMMUTABLE STAFF MUTATION AUDIT TRIGGER
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.log_staff_operational_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_role public.user_role := public.current_user_role();
  v_action TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'orders' AND TG_OP = 'UPDATE' THEN
    IF NEW.order_status IS DISTINCT FROM OLD.order_status
       OR NEW.assigned_delivery_staff_id IS DISTINCT FROM OLD.assigned_delivery_staff_id
       OR NEW.assigned_order_manager_id IS DISTINCT FROM OLD.assigned_order_manager_id
       OR NEW.delivery_notes IS DISTINCT FROM OLD.delivery_notes
    THEN
      v_action := CASE
        WHEN NEW.order_status = 'delivered' AND OLD.order_status IS DISTINCT FROM 'delivered' THEN 'DELIVERY_COMPLETED'
        WHEN NEW.assigned_delivery_staff_id IS DISTINCT FROM OLD.assigned_delivery_staff_id THEN 'ORDER_ASSIGNED_DELIVERY'
        ELSE 'ORDER_STATUS_UPDATED'
      END;

      INSERT INTO public.activity_logs (actor_id, actor_role, action, entity_type, entity_id, old_data, new_data)
      VALUES (
        v_uid,
        v_role,
        v_action,
        'order',
        NEW.id::TEXT,
        jsonb_build_object(
          'order_status', OLD.order_status,
          'assigned_delivery_staff_id', OLD.assigned_delivery_staff_id,
          'delivery_notes', OLD.delivery_notes
        ),
        jsonb_build_object(
          'order_status', NEW.order_status,
          'assigned_delivery_staff_id', NEW.assigned_delivery_staff_id,
          'delivery_notes', NEW.delivery_notes,
          'delivered_at', NEW.delivered_at
        )
      );
    END IF;
  ELSIF TG_TABLE_NAME = 'staff_tasks' AND TG_OP = 'UPDATE' THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      INSERT INTO public.activity_logs (actor_id, actor_role, action, entity_type, entity_id, old_data, new_data)
      VALUES (
        v_uid,
        v_role,
        'STAFF_TASK_UPDATED',
        'staff_task',
        NEW.id::TEXT,
        jsonb_build_object('status', OLD.status),
        jsonb_build_object('status', NEW.status, 'title', NEW.title, 'completed_at', NEW.completed_at)
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_orders_staff ON public.orders;
CREATE TRIGGER trg_audit_orders_staff
  AFTER UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.log_staff_operational_mutation();

DROP TRIGGER IF EXISTS trg_audit_staff_tasks ON public.staff_tasks;
CREATE TRIGGER trg_audit_staff_tasks
  AFTER UPDATE ON public.staff_tasks
  FOR EACH ROW EXECUTE FUNCTION public.log_staff_operational_mutation();
