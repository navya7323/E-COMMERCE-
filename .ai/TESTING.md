# TESTING.md — CAKETATTVA

## Automated Test Suite
1. **Type Safety:** `npm run typecheck` (`tsc --noEmit`, strict mode)
2. **Unit & SQL Schema Audit:** `npm test` (`vitest run`):
   - `src/__tests__/commerceEngine.test.ts` (10 tests): COD eligibility, Shipping & Midnight slot surcharges, GST intra-state CGST+SGST vs. inter-state IGST calculation.
   - `src/__tests__/rlsAndAccessibility.test.ts` (5 tests): Verifies `database_setup.sql` contains all 10 sections, enables RLS on all 24 tables, defines `SECURITY DEFINER` helpers (`current_user_role()`, `is_admin_or_staff()`), creates all 4 storage buckets, leaves legal IDs uninvented (`NULL`), maintains `EN/KN/HI` parity, and enforces `DESIGN.md` tokens & `prefers-reduced-motion: reduce`.
3. **Production Build:** `npm run build` (`tsc -b && vite build`).
4. **Manual Supabase Verification:** SQL queries in `.ai/DEPLOYMENT.md`.
