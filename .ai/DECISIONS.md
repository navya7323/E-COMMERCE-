# DECISIONS.md — CAKETATTVA

## ADR-001: Reference Files Location
- **Context:** The user prompt referenced `ref/DESIGN.md` and `ref/PROJECT_OVERVIEW.md`; in the workspace root, these files exist as `gemini-code-1796282183461.md` (`DESIGN.md`), `gemini-code-1796280702149.md` (`PROJECT_OVERVIEW.md`), and `PROJECT_OVERVIEW (1).md`.
- **Decision:** Read and treat those files directly as the authoritative blueprints without altering or deleting the user's original files.

## ADR-002: Database-Driven Business, Tax & Pin-Code Configuration
- **Context:** `PROJECT_OVERVIEW (1).md` marks GSTIN, GST registration status, FSSAI, tax slabs, and exact operating pin-codes as unconfirmed/configurable.
- **Decision:** Store all business legal details, GST registration flag (`is_gst_registered`), HSN codes, tax percentages (`default_gst_rate_pct`, `chocolates_gst_rate_pct`), COD rules, and shipping thresholds in `business_settings` (`id = 1`), and store serviceable pin codes in `delivery_zones`, all editable in Admin Panel.

## ADR-003: Multilingual i18n with Script-Safe Typography
- **Context:** Kannada (`kn`) and Hindi (`hi`) are complex Indic scripts that break if `text-transform: uppercase` or tight negative `letter-spacing` (`-0.02em`) designed for Latin `Cormorant Garamond` is applied blindly.
- **Decision:** Load `Noto Serif Kannada` and `Noto Sans Devanagari` alongside `Cormorant Garamond`, `Plus Jakarta Sans`, and `Caveat`. Apply CSS `:lang(kn)` / `:lang(hi)` and `[data-locale="kn|hi"]` overrides that reset `text-transform: none`, `letter-spacing: 0`, and increase `line-height` where needed.

## ADR-004: Security-Definer RBAC Helpers for Supabase RLS
- **Context:** Querying `staff_members` inside RLS policies on `staff_members` or other tables causes recursive policy evaluation in PostgreSQL.
- **Decision:** Define `SECURITY DEFINER` functions (`get_staff_role()`, `has_staff_role(...)`) owned by postgres with `SET search_path = public` for clean, non-recursive RLS enforcement across all 6 staff roles.

## ADR-005: Granular Permission Matrix (`public.has_permission`) & Per-User Overrides
- **Context:** Phase 3 requires both role defaults (`store_manager`, `order_manager`, `product_manager`, `delivery_staff`, `accountant`) and per-staff overrides controllable from `/admin/staff`.
- **Decision:** Mirror the 12 permission keys (`orders.*`, `products.*`, `inventory.adjust_stock`, `customers.view_basic`, `support.manage_reviews_and_inquiries`, `deliveries.*`, `reports.view_financials`) identically in PostgreSQL `public.has_permission(p_key)` (`supabase/migrations/004_staff_operations.sql`) and TypeScript (`src/lib/staffPermissions.ts`). Ensure `profiles.is_active = false` revokes all permissions immediately.
