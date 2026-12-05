# DEPLOYMENT.md — CAKETATTVA Manual Supabase Setup & Deployment Guide

> **IMPORTANT:** `database_setup.sql` has NOT been executed automatically against Supabase. Follow the steps below manually in the Supabase Dashboard before connecting live credentials.

---

## Step 1: Execute `database_setup.sql` in Supabase SQL Editor
1. Sign in to [Supabase Dashboard](https://supabase.com/dashboard) and open your **CAKETATTVA** project.
2. Navigate to **SQL Editor** → **New Query**.
3. Open `database_setup.sql` from the project root, copy its full contents, and paste into the SQL Editor.
4. Click **Run** (confirm `Success. No rows returned` or clean completion across Sections 1–10).

---

## Step 2: Manual Supabase Dashboard Configuration (SQL Cannot Configure These)
1. **Authentication Providers (`Authentication → Providers`):**
   - **Email:** Enable **Email** provider (enable *Confirm email* as desired for production, or disable during local QA).
   - **Google OAuth:** Enable **Google**, enter your Google Cloud OAuth **Client ID** and **Client Secret**, and copy the Supabase Callback URL into Google Cloud Console.
2. **Site URL & Redirect URLs (`Authentication → URL Configuration`):**
   - Set **Site URL** to your local dev URL (`http://localhost:5173`) or production Vercel URL (`https://your-domain.vercel.app`).
   - Add **Redirect URLs**:
     - `http://localhost:5173/**`
     - `https://your-domain.vercel.app/**`
3. **Register & Promote First `super_admin`:**
   - Register your owner account via Supabase Auth (or `/admin/login` signup / Supabase **Authentication → Users → Add User**).
   - Run the following SQL in the **Supabase SQL Editor** (replace with your exact owner email):
     ```sql
     UPDATE public.profiles
     SET role = 'super_admin', is_active = TRUE
     WHERE email = 'your-owner-email@example.com';
     ```
4. **Configure Frontend Environment Variables (`.env.local`):**
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-or-anon-key
   ```

---

## Step 3: Verification SQL Queries
Run these queries in the Supabase SQL Editor to verify schema, RLS, storage buckets, and seed data:

```sql
-- 1. Confirm all 24 public tables exist and have Row-Level Security enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 2. Confirm all 4 Storage Buckets were created
SELECT id, name, public, file_size_limit
FROM storage.buckets
WHERE id IN ('product-media', 'banners', 'custom-cake-uploads', 'invoices');

-- 3. Confirm Seed Data counts (Categories, Subcategories, Brands, GST Slabs, Slots, Shipping Zones)
SELECT
  (SELECT COUNT(*) FROM public.categories) AS categories_count,
  (SELECT COUNT(*) FROM public.subcategories) AS subcategories_count,
  (SELECT COUNT(*) FROM public.brands) AS brands_count,
  (SELECT COUNT(*) FROM public.gst_rates) AS gst_rates_count,
  (SELECT COUNT(*) FROM public.delivery_slots) AS delivery_slots_count,
  (SELECT COUNT(*) FROM public.shipping_zones) AS shipping_zones_count,
  (SELECT COUNT(*) FROM public.business_settings) AS settings_rows;

4. **Confirm your Super Admin promotion**
```sql
SELECT id, full_name, email, role, is_active
FROM public.profiles
WHERE role = 'super_admin';
```

---

## Step 5: Phase 3 Staff Operations Migration & Edge Function
1. Execute `supabase/migrations/004_staff_operations.sql` in **Supabase SQL Editor**:
   - Adds `assigned_order_manager_id`, `delivery_notes`, `delivered_at` on `public.orders`.
   - Adds `is_allowed` per-user override support to `public.staff_permissions`, `public.has_permission(p_key)`, `public.staff_tasks`, hardened RLS policies, and `log_staff_operational_mutation()` trigger.
2. Deploy `create-staff-user` Edge Function (requires Supabase CLI linked to your project):
   ```bash
   supabase functions deploy create-staff-user
   ```
3. Verify Phase 3 schema & RLS:
```sql
SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'staff_tasks';
SELECT public.has_permission('orders.view');
SELECT policyname, tablename FROM pg_policies WHERE schemaname = 'public' AND tablename IN ('orders', 'staff_tasks', 'staff_permissions');
```

---

## Step 4: Vercel Frontend Deployment
1. Push the repository to GitHub/GitLab and import into **Vercel**.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Project Settings → Environment Variables.
3. Deploy (`vercel.json` handles SPA routing and security headers).
