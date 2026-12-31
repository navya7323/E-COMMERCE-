# STEP 8 — PHASE 0 PROJECT INSPECTION & PRODUCTION READINESS AUDIT

> **Project:** CAKETATTVA (Luxury Artisanal Patisserie E-Commerce)  
> **Audit Date:** 2026-12-07  
> **Scope:** Phase 0 Mandatory Inspection (Payment Gateway, Razorpay, GST, Invoice, Shipping & Production Configuration)  
> **Constraint:** Inspection & planning document only. No source code, migrations, or production services modified yet.

---

## 1. Current Architecture Overview

- **Frontend Stack (`package.json`):** React `18.3.1`, TypeScript `5.7.2`, Vite, Tailwind CSS `3.4.17`, React Router, Zustand (`@supabase/supabase-js` `2.47.10`), `react-hook-form` + `zod`, `framer-motion`, `gsap`, `lucide-react`, `jspdf` `4.2.1`, and `vitest` `5.1.2`.
- **Backend / Database / Edge Functions:** Supabase PostgreSQL (unified schema in `database_setup.sql` + incremental migrations `004_staff_operations.sql`, `005_auth_security_enquiries.sql`), Supabase Auth (email/username + OAuth), Supabase Storage, and 5 Deno Edge Functions in `supabase/functions/`.
- **Hosting & Deployment (`vercel.json`):** Vercel (`framework: "vite"`, `buildCommand: "npm run build"`, `outputDirectory: "dist"`), SPA catch-all rewrite `/(.*) -> /index.html`, security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`), live deployment URL `https://cakestattva.vercel.app/` connected to GitHub `main` (`https://github.com/navya7323/E-COMMERCE-.git`).

---

## 2. Folder & File Structure Map (Step 8 Relevant Surface)

- **Customer Storefront (`src/pages/`):**
  - `LandingPage.tsx`, `CatalogPage.tsx`, `ProductDetailPage.tsx`, `CreateYourCakePage.tsx`, `CartPage.tsx`, `WishlistPage.tsx`, `CheckoutPage.tsx`, `TrackOrderPage.tsx`, `ProfilePage.tsx`, `CustomerLoginPage.tsx`, `CustomerSignupPage.tsx`, `ResetPasswordPage.tsx`, `EditorialInfoPages.tsx`.
- **Admin Panel (`src/pages/admin/`):**
  - `AdminLoginPage.tsx`, `AdminDashboardPage.tsx`, `AdminCatalogPage.tsx`, `AdminSuppliersPage.tsx`, `AdminOrdersPage.tsx`, `AdminMarketingPage.tsx`, `AdminCustomersPage.tsx`, `AdminTaxSettingsPage.tsx`, `AdminShippingPage.tsx`, `AdminStaffPage.tsx`, `AdminLogsPage.tsx`, `AdminBusinessSettingsPage.tsx`, `AdminReportsPage.tsx`, `AdminEnquiriesPage.tsx`.
- **Staff Panel (`src/pages/staff/`):**
  - `StaffLoginPage.tsx`, `StaffDashboardPage.tsx`, `StaffOrdersPage.tsx`, `StaffInventoryPage.tsx`, `StaffSupportPage.tsx`, `StaffActivityPage.tsx`, `StaffProfilePage.tsx`, `DeliveryStaffWorkspace.tsx`, `AccountantWorkspace.tsx` (plus `OrderManagerWorkspace.tsx`, `ProductManagerWorkspace.tsx`).
- **Core Services & Engines (`src/lib/`, `src/context/`):**
  - `src/lib/supabase.ts` — Supabase client initialization (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY || VITE_SUPABASE_ANON_KEY`).
  - `src/context/AuthContext.tsx` — Customer/Admin/Staff auth flows, redirect URL handling, profile fetching.
  - `src/lib/commerceEngine.ts` — COD eligibility rules, delivery fee & slot surcharge math, GST CGST/SGST/IGST calculation.
  - `src/lib/razorpay.ts` — Dynamic script loader (`https://checkout.razorpay.com/v1/checkout.js`), `createServerRazorpayOrder()`, `getPublicRazorpayKey()`.
  - `src/lib/invoiceGenerator.ts` — Client-side `jsPDF` tax invoice / non-GST bill generator.
  - `src/lib/storefrontService.ts`, `src/lib/adminV2Service.ts`, `src/lib/staffService.ts`, `src/lib/orderLifecycle.ts`.
- **Supabase SQL & Edge Functions (`database_setup.sql`, `supabase/`):**
  - `database_setup.sql` — Consolidated active schema (24 core tables + triggers + RPCs + RLS).
  - `supabase/migrations/001_schema.sql`, `002_rls.sql` — Legacy Phase 1 schema/RLS artifacts with divergent table/column names (`payments`, `gst_invoices`, `delivery_zones`, `total_amount`).
  - `supabase/migrations/004_staff_operations.sql` — Staff permission matrix + `staff_tasks` + `orders` assignment columns.
  - `supabase/migrations/005_auth_security_enquiries.sql` — Customer `username`/`address`, `resolve_login_email()`, `verify_admin_access()`, `support_inquiries`.
  - `supabase/config.toml` — Edge Function JWT verification flags (`verify_jwt = false` on all 4 commerce Edge Functions).
  - `supabase/functions/create-razorpay-order/index.ts`
  - `supabase/functions/razorpay-webhook/index.ts`
  - `supabase/functions/generate-gst-invoice/index.ts`
  - `supabase/functions/send-order-notification/index.ts`
  - `supabase/functions/create-staff-user/index.ts`

---

## 3. Existing Database Schema Audit

Active production schema (`database_setup.sql` + `004` + `005`) defines:
- **Identity & Auth:** `profiles` (`id`, `full_name`, `username`, `email`, `phone`, `address`, `role`, `is_active`, `loyalty_points`, `referral_code`, `preferred_locale`), `customer_addresses`, `customer_celebrations`, `staff_permissions`, `staff_tasks`.
- **Catalog & Stock:** `brands`, `categories`, `subcategories`, `suppliers`, `products` (references `gst_rates`), `product_images`, `product_variants` (`mrp`, `selling_price`, `stock_quantity`, `daily_baking_limit`, `low_stock_threshold`), `inventory_logs`.
- **Tax, Shipping, Promotions & Settings:** `gst_rates` (`slab_name`, `hsn_code`, `cgst_percent`, `sgst_percent`, `igst_percent`), `shipping_zones` (`city`, `pincode`, `delivery_fee`, `free_delivery_above`, `min_lead_time_hours`, `cod_allowed`), `delivery_slots` (`slot_label`, `start_time`, `end_time`, `extra_charge`, `max_orders_per_slot`), `coupons` (`code`, `discount_type` enum `percentage|flat`, `discount_value`, `min_order_amount`, `max_discount_amount`, `usage_limit`, `used_count`, `valid_from`, `valid_until`), `business_settings` (`id = 1`, `store_name`, `tagline`, `legal_business_name`, `gstin`, `fssai_number`, `business_state`, `business_state_code`, `address`, `support_email`, `support_phone`, `whatsapp_number`, `invoice_prefix`, `next_invoice_seq`, `cod_max_order_amount`, `allow_guest_checkout`, `maintenance_mode`).
- **Orders & Invoicing:**
  - `orders` (`id`, `order_number`, `user_id`, `assigned_delivery_staff_id`, `customer_name`, `customer_email`, `customer_phone`, `fulfillment_type` enum `home_delivery|store_pickup`, `shipping_address_snapshot`, `delivery_date`, `delivery_slot_snapshot`, `subtotal`, `discount_total`, `coupon_code_snapshot`, `delivery_fee`, `slot_surcharge`, `cgst_total`, `sgst_total`, `igst_total`, `grand_total`, `payment_method` enum `razorpay|cod`, `payment_status` enum `pending|paid|failed|refunded|partially_refunded`, `razorpay_order_id`, `razorpay_payment_id`, `order_status` enum `pending_design_review|confirmed|baking|decorating|ready_for_dispatch|out_for_delivery|delivered|cancelled|refunded`, `is_gift`, `gift_message`, `customer_gstin`, `customer_company_name`, `admin_notes`, plus `004` delivery/manager columns).
  - `order_items` (line snapshots: `product_name_snapshot`, `variant_label_snapshot`, `hsn_code_snapshot`, `mrp_snapshot`, `unit_price_snapshot`, `quantity`, `cake_inscription`, `custom_photo_url`, `addons_snapshot`, `cgst_rate_snapshot`, `sgst_rate_snapshot`, `igst_rate_snapshot`, `line_tax_amount`, `line_total`).
  - `invoices` (`id`, `invoice_number`, `order_id`, `invoice_date`, `seller_details_snapshot`, `buyer_details_snapshot`, `tax_summary_snapshot`, `total_amount`, `pdf_url`).
- **Notifications, Audit & Support:** `product_reviews`, `banners_and_sections`, `notifications`, `activity_logs`, `support_inquiries`.

### Critical Schema vs. Code Drift Identified
1. **`public.payments` and `public.gst_invoices` tables exist ONLY in legacy `001_schema.sql`, NOT in active `database_setup.sql`!**
   - `create-razorpay-order/index.ts`, `razorpay-webhook/index.ts`, and `generate-gst-invoice/index.ts` query `public.payments` and `public.gst_invoices`.
2. **Column Name & Enum Value Drift in Edge Functions vs. `database_setup.sql`:**
   - `create-razorpay-order` reads `orders.total_amount` (actual column: `grand_total`).
   - `razorpay-webhook` reads `orders.requires_design_review` (does not exist on `orders` in `database_setup.sql`) and writes `status`, `payment_status = 'captured'` (actual columns/enum: `order_status`, `payment_status = 'paid'`).
   - `generate-gst-invoice` queries `gst_invoices`, `business_settings.legal_entity_name` / `store_state` / `invoice_fy_label` / `default_gst_rate_pct` / `prices_include_tax` / `is_gst_registered`, and updates `orders.tax_cgst` / `tax_sgst` / `tax_igst` (actual: `invoices`, `legal_business_name`, `business_state`, `cgst_total`, `sgst_total`, `igst_total`).
   - `send-order-notification` reads `orders.guest_email`, `guest_phone`, `delivery_slot_label` (actual: `customer_email`, `customer_phone`, `delivery_slot_snapshot`).
3. **`business_settings` missing operational settings columns:**
   - `storefrontService.getBusinessSettings()` and `AdminOrdersPage.tsx` hardcode defaults (`default_gst_rate_pct: 5`, `chocolates_gst_rate_pct: 18`, `prices_include_tax: true`, `cod_enabled: true`, `cod_blocked_for_custom: true`, `free_delivery_threshold: 1499`, `default_delivery_fee: 49`, `midnight_slot_surcharge: 199`, `invoice_fy_label: '2026-27'`, `hsn_cakes: '1905'`, `hsn_chocolates: '1806'`) because `business_settings` in `database_setup.sql` lacks these columns!
4. **`shipping_zones` missing `state` column:**
   - `shipping_zones` only stores `city` and `pincode`; `storefrontService.listActiveDeliveryZones()` hardcodes `state: 'Karnataka'`, causing interstate IGST detection in `commerceEngine.ts` to fail for non-Karnataka pin codes unless `shipping_zones.state` (or customer state input) is stored cleanly.

---

## 4. Implementation Audit Classification (14 Mandatory Areas)

| # | Area | Status | Evidence & Findings |
|---|---|---|---|
| 1 | Authentication & customer management | **COMPLETED** | Email/username login (`resolve_login_email`), signup (`handle_new_user`), password reset (`/reset-password`), customer addresses & celebration reminders (`ProfilePage.tsx`, `005_auth_security_enquiries.sql`). Redirect URLs dynamically use `window.location.origin` (`AuthContext.tsx` lines 358, 425, 478) without hardcoded `localhost`. |
| 2 | Product & product variant structures | **COMPLETED** | `products`, `product_variants` (`mrp`, `selling_price`, `stock_quantity`), `product_images`, `gst_rates` FK (`AdminCatalogPage.tsx`, `ProductDetailPage.tsx`). Note: `place_storefront_order` currently leaves `product_variants.image_url` separate from `product_images` (`image_url` column exists in `database_setup.sql` line 255). |
| 3 | Shopping cart implementation | **COMPLETED** | `useCartStore.ts`, `CartDrawer.tsx`, `CartPage.tsx` with variant, dietary, inscription, custom photo URL, and addon support. |
| 4 | Checkout workflow | **NEEDS MODIFICATION** | `CheckoutPage.tsx` collects address/slot/coupon/GSTIN/payment method and validates client-side, then calls `storefrontService.placeOrder()`. **Flaw 1:** `storefrontService.placeOrder()` sets `payment_status: 'paid'` *before* Razorpay payment even begins (`storefrontService.ts:992`). **Flaw 2:** If `VITE_RAZORPAY_KEY_ID` is unset, `CheckoutPage.tsx:307` skips Razorpay silently and navigates as if paid. **Flaw 3:** No server-side signature verification (`verify-razorpay-payment`) after Checkout modal `handler()`. |
| 5 | Order creation & order management | **NEEDS MODIFICATION** | `place_storefront_order` RPC inserts `orders` + `order_items` atomically, **but trusts client-supplied `subtotal`, `discount_total`, `delivery_fee`, `cgst_total/sgst_total/igst_total`, and `grand_total` directly from `p_order` JSONB!** Must compute/validate pricing, coupon, shipping, and tax server-side. `AdminOrdersPage.tsx` & `StaffOrdersPage.tsx` handle lifecycle statuses; refund workflow (`refund_amount`, Razorpay refund API) is missing. |
| 6 | Stock & inventory management | **PARTIALLY IMPLEMENTED** | `product_variants.stock_quantity`, `daily_baking_limit`, `low_stock_threshold`, and `inventory_logs` exist in schema and Admin/Staff UIs, **but `place_storefront_order` neither checks available `stock_quantity` nor atomically decrements stock / restores stock on cancellation/failed payment!** |
| 7 | Discount & coupon functionality | **PARTIALLY IMPLEMENTED** | `coupons` table + Admin CRUD (`AdminMarketingPage.tsx`) + frontend `validateCoupon()` exist (`storefrontService.ts:762`), **but frontend does NOT check `valid_from` / `valid_until` / `usage_limit > used_count`, and backend `place_storefront_order` never validates coupons or increments `coupons.used_count` atomically!** |
| 8 | Shipping configuration | **PARTIALLY IMPLEMENTED** | `shipping_zones` + `delivery_slots` exist in DB and `AdminShippingPage.tsx`, and `commerceEngine.ts` calculates zone fees/free delivery threshold/slot surcharge. Gaps: `shipping_zones` lacks `state` column, `business_settings` lacks global default delivery fee/free threshold/midnight surcharge columns, and `delivery_slots.max_orders_per_slot` is not enforced during checkout. |
| 9 | Admin settings | **NEEDS MODIFICATION** | `AdminBusinessSettingsPage.tsx` edits `store_name`, `tagline`, `support_email`, `support_phone`, `whatsapp_number`, `address`, `legal_business_name`, `gstin`, `fssai_number`, `business_state`, `business_state_code`, `invoice_prefix`, `cod_max_order_amount`, `allow_guest_checkout`, `maintenance_mode`. Missing: Razorpay integration status/mode, GST/tax rule toggles (`prices_include_tax`, `default_gst_rate_pct`, `is_gst_registered`), global shipping defaults (`default_delivery_fee`, `free_delivery_threshold`), COD toggles (`cod_enabled`, `cod_blocked_for_custom`), notification toggles, and `allow_guest_checkout` / `maintenance_mode` storefront enforcement. |
| 10 | Email & notification functionality | **NEEDS MODIFICATION** | `send-order-notification` Edge Function uses Resend (`RESEND_API_KEY`, hardcoded `from: 'CAKETATTVA <orders@caketattva.in>'`) and WhatsApp Cloud API, **but is NEVER invoked anywhere in `src/`**, has schema bugs (`guest_email`, `delivery_slot_label`), and lacks payment receipt / invoice attachment / cancellation / refund triggers. |
| 11 | Invoice / receipt functionality | **PARTIALLY IMPLEMENTED** | Client-side `jsPDF` (`invoiceGenerator.ts`) works on `TrackOrderPage.tsx`, `ProfilePage.tsx`, `AdminOrdersPage.tsx` with GST vs non-GST layout, **but uses hardcoded rates/HSN/FY, doesn't persist records to `public.invoices`**, and `generate-gst-invoice` Edge Function is never called and fails due to `gst_invoices` / column mismatches. |
| 12 | Database tables & relationships | **NEEDS MODIFICATION** | 24 active tables in `database_setup.sql` + `staff_tasks` (`004`) + `support_inquiries` (`005`). Missing: normalized `payments` table (needed in active schema), `webhook_events` idempotency log table, `refunds` tracking (or fields on `payments`/`orders`), `shipping_zones.state`, extended `business_settings` config columns, and `invoices` RLS / trigger hardening. Note: `001_schema.sql` / `002_rls.sql` conflict with `database_setup.sql`. |
| 13 | Production environment configuration | **NEEDS VERIFICATION / MODIFICATION** | `.env.local` only sets `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (`VITE_RAZORPAY_KEY_ID` and `VITE_APP_URL` are NOT set). `.env.example` omits `VITE_APP_URL`, `RESEND_API_KEY`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` documentation. `vercel.json` is valid for Vite SPA. Supabase Edge Function secrets (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RESEND_API_KEY`) and Auth Site URL / Redirect URLs in Supabase Dashboard need verification. |
| 14 | Razorpay or other payment integration | **NOT IMPLEMENTED (End-to-End) / BROKEN STUB** | `src/lib/razorpay.ts`, `create-razorpay-order/index.ts`, and `razorpay-webhook/index.ts` exist as partial stubs. Missing: (a) schema compatibility (`orders.grand_total`, `payments` table, `payment_status = 'paid'`), (b) JWT/ownership authorization in `create-razorpay-order` & `verify-razorpay-payment`, (c) `verify-razorpay-payment` Edge Function (HMAC SHA-256 `razorpay_order_id|razorpay_payment_id` verification + atomic stock/coupon/invoice finalization), (d) full webhook event coverage (`payment.captured`, `payment.failed`, `order.paid`, `refund.processed`, `refund.failed`) with `webhook_events` idempotency, (e) Admin refund & payment logs UI. |

---

## 5. Localhost, Hardcoded URLs & Environment Readiness Audit

Inspected all matches across `src/` and `supabase/`:
- **`src/context/AuthContext.tsx` (lines 358, 425, 478):** Uses `${window.location.origin}/login`, `${window.location.origin}${redirectPath}`, and `window.location.href`. Cleanly dynamic, **no hardcoded `localhost`**, though supporting an optional `VITE_APP_URL` fallback/canonical check and ensuring Supabase Auth Redirect URL allowlist includes `https://cakestattva.vercel.app/**` (plus `http://localhost:5173/**` for local dev) is required.
- **`src/lib/supabase.ts` (lines 14-16):** Uses `https://placeholder.supabase.co` only when env vars are missing (`isSupabaseConfigured = false`). Safe demo-mode fallback.
- **`supabase/functions/send-order-notification/index.ts` (line 45):** Hardcoded sender `CAKETATTVA <orders@caketattva.in>` — requires either verified custom domain `caketattva.in` in Resend or configurable `RESEND_FROM_EMAIL` secret (e.g., onboarding/verified domain).
- **`src/pages/admin/AdminLoginPage.tsx` (line 238) & `src/data/adminV2DemoSeed.ts`:** `@caketattva.in` appears only in placeholder attribute and offline demo seed data (harmless, informational).
- **`.env.local` Audit (keys only):** `VITE_SUPABASE_URL` (`<SET>`), `VITE_SUPABASE_PUBLISHABLE_KEY` (`<SET>`). **`VITE_RAZORPAY_KEY_ID` and `VITE_APP_URL` are NOT present in `.env.local`.**

---

## 6. Integration Risks & Security Concerns

1. **Client-Trusted Order Totals & Pre-Payment `'paid'` Status (CRITICAL):**
   - `place_storefront_order` blindly inserts `p_order->>'grand_total'`, `subtotal`, `discount_total`, taxes, and `payment_status` supplied from the browser. Even worse, `storefrontService.placeOrder()` currently marks Razorpay orders `'paid'` before payment!
   - **Fix:** For Razorpay orders, create the order in `'pending'` payment state (`order_status` pending payment until verified or held pre-kitchen), recompute item prices (`product_variants.selling_price` + dietary/addon pricing), coupons, shipping, slot surcharge, and GST **server-side** inside a trusted RPC / Edge Function, and never accept `grand_total` or `payment_status = 'paid'` from the client.
2. **Unauthenticated Order Lookup & Mutation Edge Functions (`verify_jwt = false`):**
   - `supabase/config.toml` sets `verify_jwt = false` for `create-razorpay-order`, `generate-gst-invoice`, and `send-order-notification`, and none of those Edge Functions check the caller's JWT or verify that `order.user_id === auth.uid()` / staff role! Anyone knowing an order UUID could trigger notifications, invoice increments, or Razorpay order creation.
   - **Fix:** Validate `Authorization: Bearer <jwt>` + role/order ownership in Edge Functions (keep `verify_jwt = false` ONLY for `razorpay-webhook`, which authenticates via Razorpay `x-razorpay-signature`). For guest checkout (if enabled via `business_settings.allow_guest_checkout`), bind order creation + payment initiation via a short-lived signed `checkout_token` or server session rather than open UUID access.
3. **Public Guest PII Exposure (`get_track_order`):**
   - `get_track_order(p_order_number)` is `SECURITY DEFINER` and returns full `to_jsonb(o)` including `customer_email`, `customer_phone`, `shipping_address_snapshot`, `customer_gstin` to `anon` if someone guesses `CT-2026-01001`. Should mask PII for unauthenticated/non-owner callers or verify phone/email match on public tracking.
4. **Non-Atomic Invoice Number & Coupon Usage:**
   - `generate-gst-invoice` increments `next_invoice_seq` manually without row locking instead of calling `public.generate_sequential_invoice_number()`.
   - `coupons.used_count` is never incremented inside `place_storefront_order`, allowing unlimited reuse of limited coupons.
5. **Missing Webhook Idempotency & Payment Failure Recovery:**
   - Retried Razorpay webhooks could duplicate order state transitions, notifications, or invoice calls without a `webhook_events` unique `(provider, event_id)` table.
   - If a customer closes or fails Razorpay Checkout, the order stays stranded unless retry payment (`Retry Payment` button on TrackOrder/Profile) and auto-expiry/stock release are implemented.
6. **Legacy Migration Ambiguity (`001_schema.sql` vs `database_setup.sql`):**
   - Future migrations must target `database_setup.sql` as ground truth so nothing breaks existing Admin/Staff/Storefront queries.

---

## 7. Phased Implementation Plan (Awaiting Phase 0 Approval)

### Phase 1: Database Schema Alignment & Server-Side Commerce RPCs (SQL Migration `006_payments_tax_shipping_invoices.sql`)
- Add `public.payments` table (linked to `orders.id`, tracking `razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature`, `amount_paise`, `currency`, `status`, `method`, `refunded_amount`, `metadata`, timestamps) and `public.webhook_events` (`event_id` unique, `event_type`, `payload`, `processed_at`).
- Extend `public.business_settings` cleanly (`is_gst_registered`, `prices_include_tax`, `default_gst_rate_pct`, `chocolates_gst_rate_pct`, `hsn_cakes`, `hsn_chocolates`, `invoice_fy_label`, `cod_enabled`, `cod_blocked_for_custom`, `default_delivery_fee`, `free_delivery_threshold`, `midnight_slot_surcharge`, `razorpay_mode`, `send_email_on_order`, `send_email_on_payment`).
- Add `state` (`DEFAULT 'Karnataka'`) to `public.shipping_zones` and refund tracking columns (`refunded_amount`, `refund_reason`, `refunded_at`, `invoice_number_snapshot`) + RLS-safe triggers/policies.
- Add `'pending_payment'` / `'payment_failed'` safe handling (`orders.payment_status` + `orders.order_status` alignment) and build a server-authoritative `calculate_and_create_order` / updated `place_storefront_order` RPC that validates variant prices, checks & decrements stock atomically, validates coupon dates/limits & increments `used_count`, validates pin code zone & delivery slot capacity, computes GST CGST/SGST vs IGST server-side, and always initializes Razorpay orders as `payment_status = 'pending'`.

### Phase 2: Supabase Edge Functions Overhaul (Razorpay, Webhook, GST Invoice, Email Notifications)
- Rewrite `create-razorpay-order` to authenticate caller (`user_id` ownership), read `orders.grand_total`, force `payment_status = 'pending'`, create Razorpay order (`receipt = order_number`), persist to `public.payments` & `orders.razorpay_order_id`.
- Create `verify-razorpay-payment` Edge Function to verify `HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)`, cross-check payment via Razorpay API, atomically update `payments` + `orders` (`payment_status = 'paid'`, `order_status = confirmed | pending_design_review`), trigger invoice creation + confirmation email idempotently.
- Rewrite `razorpay-webhook` with `x-razorpay-signature` verification, `webhook_events` deduplication, full handling for `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`, `refund.failed` (including stock restoration on failure/refund where appropriate).
- Rewrite `generate-gst-invoice` to align 100% with `public.invoices`, `public.orders` (`cgst_total`, `sgst_total`, `igst_total`, `grand_total`), `public.business_settings`, and `public.generate_sequential_invoice_number()`.
- Update `send-order-notification` to align with `orders.customer_email`, `customer_phone`, `delivery_slot_snapshot`, and support templates for Order Placed (COD), Payment Confirmed (+ GST Invoice summary), Payment Failed, Order Cancelled, and Refund Processed.
- Add Admin refund Edge Function (`process-razorpay-refund`) so Super Admin / Store Manager can issue full or partial Razorpay refunds securely from `/admin/orders`.

### Phase 3: Frontend Checkout, Retry Payment, Invoices & Admin Controls
- Update `CheckoutPage.tsx` + `storefrontService.ts` + `razorpay.ts`: remove premature `'paid'` status on Razorpay order creation, require valid `VITE_RAZORPAY_KEY_ID` (disable online pay with clear error instead of silent bypass), invoke `verify-razorpay-payment` in Razorpay `handler()`, keep cart intact & offer immediate **Retry Payment** on dismiss/failure, and update `ProfilePage.tsx` & `TrackOrderPage.tsx` to show payment status, Retry Payment CTA for pending/failed online orders, and real DB invoice numbers.
- Upgrade `AdminBusinessSettingsPage.tsx`, `AdminTaxSettingsPage.tsx`, `AdminShippingPage.tsx`, `AdminOrdersPage.tsx`, and `AccountantWorkspace.tsx` for full GST/shipping/COD rules configuration, payment attempt logs view, and partial/full Razorpay refunds.
- Update `.env.example`, `DEPLOYMENT.md`, `.ai/` docs, and run TypeScript, Vitest unit tests, production build, and Razorpay Test Mode verification.
