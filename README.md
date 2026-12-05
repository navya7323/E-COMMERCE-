# CAKETATTVA — Artisanal Luxury Patisserie & Bespoke Cake Platform

Single-brand D2C patisserie and custom cake studio built with **React 18 + Vite + TypeScript + Tailwind CSS + Supabase**.

## Local Development
```bash
npm install
cp .env.example .env.local
npm run dev
```
> When `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are not configured, the app runs in **Local Preview Mode** (`localStorage`-backed) so you can inspect the Storefront (`/`), Admin Portal (`/admin`), and all 4 Staff Workspaces (`/staff`) immediately.

## Supabase Setup
1. Run migrations in order in your Supabase SQL Editor (or `supabase db push`):
   - `supabase/migrations/001_schema.sql`
   - `supabase/migrations/002_rls.sql`
   - `supabase/seed.sql`
2. Optionally run `supabase/tests/rls_verification.sql` inside a rolled-back transaction to verify RLS enforcement across all 6 roles.
3. Deploy Edge Functions (`create-razorpay-order`, `razorpay-webhook`, `generate-gst-invoice`, `send-order-notification`) and set secrets:
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
   - `RESEND_API_KEY`, `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`
4. Configure legal/GST registration, HSN codes, tax slabs, COD thresholds, and serviceable pin codes inside `/admin/settings` as `super_admin`.

## Verification & Deployment (Vercel)
```bash
npm run typecheck
npm test
npm run build
```
Deploy the repository directly to **Vercel** (`vercel.json` handles SPA rewrites and security headers).
