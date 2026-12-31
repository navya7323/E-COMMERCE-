# CURRENT_STATE.md — CAKETATTVA

> **Last Updated:** 2026-12-10  
> **Status:** Phase 8 Payment Gateway (Razorpay), Multi-Slab GST, Immutable Invoices, Shipping Tracking & Production Domain Hardening Implemented (Awaiting SQL Migration 006 Execution, Edge Function Deployment & Secrets)

## 1. Exact Stopping Point
- Completed **Phase 8: Razorpay Payment Gateway, GST, Invoicing & Production Configuration**:
  - Audit recorded in `.ai/STEP_8_PROJECT_AUDIT.md`.
  - Additive SQL migration `supabase/migrations/006_payments_tax_shipping_invoices.sql` finalized with `payments`, `refunds`, `webhook_events`, immutable `invoices`, `products.gst_rate` / `is_tax_inclusive`, full `business_settings`, shipping tracking fields, `confirm_razorpay_payment(...)` atomic confirmation RPC, and server-authoritative `place_storefront_order(...)`.
  - Shared itemized GST engine (`calculateOrderTaxBreakdown`) added to `src/lib/commerceEngine.ts` with Vitest coverage.
  - Hardened Edge Functions (`create-razorpay-order`, `verify-razorpay-payment`, `razorpay-webhook`, `generate-gst-invoice`, `send-order-notification`, `process-razorpay-refund`) with `APP_BASE_URL` CORS scoping and atomic DB confirmation.
  - Canonical `VITE_APP_URL` URL resolution (`src/lib/appUrl.ts`) wired into `AuthContext.tsx`.
  - Upgraded `invoiceGenerator.ts` (Place of Supply, HSN table, taxable value, amount in words, terms & signatory), `AdminCatalogPage.tsx` (GST % + Tax Inclusive toggle), `AdminBusinessSettingsPage.tsx`, `AdminOrdersPage.tsx` (shipping tracking), and added `AdminPaymentsPage.tsx` (`/admin/payments`).

## 2. Remaining Manual Deployment Steps
1. Execute `supabase/migrations/006_payments_tax_shipping_invoices.sql` in **Supabase SQL Editor**.
2. Set Edge Function secrets in Supabase (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `APP_BASE_URL=https://cakestattva.vercel.app`) and deploy the 6 Edge Functions.
3. Set `VITE_RAZORPAY_KEY_ID` and `VITE_APP_URL=https://cakestattva.vercel.app` in **Vercel Environment Variables** and redeploy.
4. Register the Razorpay Webhook (`/functions/v1/razorpay-webhook`) and configure real Legal Name, GSTIN, PAN, FSSAI, and business state in `/admin/settings`.
