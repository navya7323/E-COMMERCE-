# DEVELOPMENT_RULES.md — CAKETATTVA

1. **Strict Phase Gate:** Execute strictly one phase at a time; update `.ai/` memory files and pause for user review after each phase.
2. **Design Fidelity:** `DESIGN.md` (`gemini-code-1796282183461.md`) is the strict source of truth for colors, typography, spacing, wave dividers, arch cards, shadows, and interaction behaviors.
3. **Business Truthfulness:** Never invent or hardcode unverified GSTINs, FSSAI numbers, exact legal entity names, tax rates, or static pin-code lists. Always read from `business_settings` and `delivery_zones`.
4. **TypeScript Strictness:** `strict: true`, zero `any` types in domain logic, Zod schemas for all user/admin inputs.
5. **Security First:** Enforce 6-tier RBAC via Supabase RLS on the backend—never rely on frontend route guards alone. Never store raw card details; verify Razorpay signatures server-side.
6. **Multilingual Integrity:** All storefront labels, navigation, categories, and key product fields must support `en`, `kn`, and `hi` with script-safe CSS typography overrides.
7. **Accessibility & Motion:** Respect `prefers-reduced-motion: reduce`, provide keyboard navigation on custom interactive widgets (`360°`, layer map, carousels), and mark decorative script marginalia/watermarks with `aria-hidden="true"`.
8. **Memory Protocol:** Never end a session or phase without updating `.ai/CURRENT_STATE.md` and related `.ai/` files.
