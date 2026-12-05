# PROJECT_CONTEXT.md — CAKETATTVA

## Brand & Store Identity
- **Brand Name:** CAKETATTVA (*"Cake" + "Tattva"* — essence, truth, and artisanal craft)
- **Micro-Subtitle:** `THE CAKE EXPERIENCE`
- **Tagline / Concept:** *The Essence of Artisanal Baking* ("Don't just have a slice. Have a moment.")
- **Store Model:** Single-brand Direct-to-Consumer (D2C) luxury online patisserie and bespoke cake studio.
- **Official Assets in Root:**
  - `Caketattva LOGO.webp` — Brand wordmark & monogram logo
  - `CAKE LANDING PAGE.jpeg` — Visual reference layout
  - `gemini-code-1796282183461.md` — `DESIGN.md` (Tactile Editorial Luxury UI/UX & Token Specification)
  - `gemini-code-1796280702149.md` — `PROJECT_OVERVIEW.md` (Master Functional Specification & Platform Blueprint)
  - `PROJECT_OVERVIEW (1).md` — Initial baseline requirements document (marks unconfirmed business specifics)

## Core Product Catalog Structure
1. **Cakes** — Chocolate, Vanilla, Red Velvet (`500g`–`3kg`, Egg / 100% Eggless, inscription, flavor intensity)
2. **Occasion Cakes** — Birthday, Wedding, Anniversary (single-tier & multi-tier, custom topper/candle add-ons, scheduled celebration slots)
3. **Desserts** — Brownies, Cupcakes, Pastries (boxes of 4 / 6 / 12, assorted combos, gift packaging)
4. **Custom Cakes** — Photo Cakes, Theme Cakes (edible photo upload `JPG/PNG/WebP <= 10MB`, theme/color selector, `Pending Design Review` workflow)
5. **Chocolates & Sweets (Add-on / Festive)** — Artisanal Truffles, Chocolate Boxes, Festive Hampers

## Operating Region, Localization & Guardrails
- **Phased Operating Region:** Phase 1 hyperlocal delivery via DB-managed pin-code zones (admin-editable); Phase 2 courier shipping for non-perishables.
- **Languages:** English (`en`, primary), Kannada (`kn`, `ಕನ್ನಡ`), Hindi (`hi`, `हिन्दी`) with script-safe font fallbacks (`Noto Serif Kannada`, `Noto Sans Devanagari`).
- **Unverified Business Specifics Guardrail:** Never hardcode unverified GSTINs, FSSAI numbers, exact tax percentages, legal entity names, or static pin-code lists. All business, tax, and shipping parameters live in a database-backed `business_settings` table (and `delivery_zones` / `delivery_slots` tables) editable via the Super Admin Panel.

## Tech Stack
- **Frontend:** React 18+, Vite, TypeScript (strict), Tailwind CSS (mapped to `DESIGN.md` CSS custom properties), Framer Motion, GSAP + ScrollTrigger, React Hook Form + Zod, Zustand (persisted cart/locale state), Lucide React.
- **Backend & Database:** Supabase (PostgreSQL, RLS across 6 staff roles + customers + guests, Supabase Auth Email + Google OAuth, Supabase Storage buckets, TypeScript Edge Functions).
- **Payments & Compliance:** Razorpay Checkout + server-side webhook signature verification, conditional COD (`< ₹2,000` local standard orders, blocked for custom/photo cakes), sequential GST tax invoice PDF generation (`CGST/SGST` vs. `IGST`).
