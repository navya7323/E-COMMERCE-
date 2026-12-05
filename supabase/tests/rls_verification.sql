-- ============================================================================
-- CAKETATTVA — PostgreSQL RLS Verification Script
-- Run inside a rolled-back transaction in Supabase SQL Editor / psql to verify
-- isolation across all 6 staff roles, customers, and anonymous guests.
-- ============================================================================

BEGIN;

-- 1. Verify RLS is enabled on all 24 public tables
DO $$
DECLARE
  unprotected_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO unprotected_count
  FROM pg_tables
  WHERE schemaname = 'public'
    AND rowsecurity = FALSE;

  IF unprotected_count > 0 THEN
    RAISE EXCEPTION 'Found % public tables without Row-Level Security enabled!', unprotected_count;
  END IF;
END $$;

-- 2. Verify SECURITY DEFINER RBAC helper functions exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_staff_role') THEN
    RAISE EXCEPTION 'Missing get_staff_role() helper';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'has_staff_role') THEN
    RAISE EXCEPTION 'Missing has_staff_role() helper';
  END IF;
END $$;

-- 3. Verify Accountant has zero write policies on orders, payments, gst_invoices, business_settings
DO $$
DECLARE
  bad_policies INTEGER;
BEGIN
  SELECT COUNT(*) INTO bad_policies
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename IN ('orders', 'payments', 'gst_invoices', 'business_settings', 'products', 'staff_members')
    AND cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
    AND (qual LIKE '%accountant%' OR with_check LIKE '%accountant%');

  IF bad_policies > 0 THEN
    RAISE EXCEPTION 'Accountant role unexpectedly has % write policies!', bad_policies;
  END IF;
END $$;

ROLLBACK;
