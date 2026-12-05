# FILE_MAP.md — CAKETATTVA

## Root & Consolidated Database Scripts
- `database_setup.sql` — Consolidated 10-section Supabase SQL setup script (Enums, 24 Tables, Triggers, Audit Logs, RLS, Storage Buckets, Seed Data, Schema/Table Grants, Checkout & Order Tracking RPCs)
- `supabase/fix_checkout_cod_rpc.sql` — Standalone SQL fix adding `place_storefront_order`, `get_track_order`, and `sync_auto_order_statuses` SECURITY DEFINER RPCs, safe `order_number_seq` loop, and `anon` insert grants for COD & guest checkout
- `supabase/add_catalog_images_and_variants.sql` — Idempotent script adding `product_variants.image_url` and inserting `product_images` + variant image URLs across all 14 catalog products and variants
- `supabase/update_cake_prices_500_1500.sql` — Standalone SQL price update clamping all catalog products and variants to `₹500 – ₹1,500`
- `supabase/replace_menu_catalog.sql` — Replaces catalog with the 38-item bakery menu across Chocolate Cakes, Fresh Cream Cakes, Cheese Cakes, Mousse Cakes & Photo Cakes (with Pastries/Small/Large/Fancy Cake/Photo Cake exact pricing)
- `supabase/seed_sample_catalog_and_orders.sql` — Idempotent catalog & active WIP orders seed (3 suppliers, 14 products, 21 variants, product/variant images, 8 orders from `pending_design_review` through `delivered`, inventory logs, notifications)
- `package.json`, `tsconfig.json`, `vite.config.ts`, `tailwind.config.ts`, `postcss.config.js`, `index.html`, `.env.example`, `vercel.json`, `README.md`
- Reference Assets: `CAKE LANDING PAGE.jpeg`, `Caketattva LOGO.webp`, `gemini-code-1796282183461.md`, `gemini-code-1796280702149.md`, `PROJECT_OVERVIEW (1).md`

## Admin Panel (`src/pages/admin/` & `src/components/admin/`)
- `src/context/AuthContext.tsx` — Supabase Auth & `profiles.role` loader
- `src/types/adminV2.ts`, `src/lib/adminV2Service.ts`, `src/data/adminV2DemoSeed.ts`
- `src/components/admin/AdminLayout.tsx` — Espresso sidebar, RBAC route guards, notification bell
- `src/pages/admin/AdminLoginPage.tsx` — `/admin/login` (blocks `customer` role)
- `src/pages/admin/AdminDashboardPage.tsx` — `/admin` executive KPIs, low-stock alerts, recent logs
- `src/pages/admin/AdminCatalogPage.tsx` — `/admin/catalog` (Products + Multi-Image + Cake DNA, Variants/MRP/Inventory Logs, Categories/Subcategories, Brands)
- `src/pages/admin/AdminSuppliersPage.tsx` — `/admin/suppliers`
- `src/pages/admin/AdminOrdersPage.tsx` — `/admin/orders` (custom photo approval + historical snapshot invoices)
- `src/pages/admin/AdminMarketingPage.tsx` — `/admin/marketing` (Coupons & `banners_and_sections` CMS)
- `src/pages/admin/AdminCustomersPage.tsx` — `/admin/customers` (Customer directory & `product_reviews`)
- `src/pages/admin/AdminTaxSettingsPage.tsx` — `/admin/tax-settings` (`gst_rates`)
- `src/pages/admin/AdminShippingPage.tsx` — `/admin/shipping` (`shipping_zones` & `delivery_slots`)
- `src/pages/admin/AdminStaffPage.tsx` — `/admin/staff` (`profiles.role` & `is_active`)
- `src/pages/admin/AdminLogsPage.tsx` — `/admin/logs` (`activity_logs`)
- `src/pages/admin/AdminBusinessSettingsPage.tsx` — `/admin/settings` (`business_settings`)

## Customer Storefront (`src/pages/`, `src/components/storefront/`, `src/data/`, `src/lib/`)
- `src/data/menuCatalogData.ts` & `src/lib/productMedia.ts` — 38-item bakery catalog & `/images/products/` media resolver
- `src/lib/storefrontService.ts`, `src/lib/commerceEngine.ts`, `src/lib/orderLifecycle.ts`, `src/lib/invoiceGenerator.ts` — Supabase + demo fallback services, COD/GST calculations, order lifecycle progression, and PDF invoices
- `src/components/storefront/EditorialNav.tsx`, `StorefrontShell.tsx`, `CartDrawer.tsx`, `ProductCard.tsx`, `QuickCakeModal.tsx`, `TurntableViewer.tsx`, `Magic360Stage.tsx`, `FlavorPillRail.tsx`, `MoodArchCard.tsx`, `AnatomySliceMap.tsx`, `PatisserieArt.tsx`
- `src/pages/LandingPage.tsx`, `CatalogPage.tsx`, `ProductDetailPage.tsx`, `CreateYourCakePage.tsx`, `CartPage.tsx`, `WishlistPage.tsx`, `CheckoutPage.tsx`, `ProfilePage.tsx`, `TrackOrderPage.tsx`, `EditorialInfoPages.tsx`

## Phase 3 Staff Portal & Operations (`supabase/migrations/004_staff_operations.sql`, `supabase/functions/create-staff-user/`, `src/pages/staff/`)
- `supabase/migrations/004_staff_operations.sql` — Order assignment/delivery columns, `staff_permissions.is_allowed`, `has_permission()`, `staff_tasks` table, hardened RLS policies, and audit trigger
- `supabase/functions/create-staff-user/index.ts` — Service-role Edge Function for admin staff onboarding
- `src/lib/staffPermissions.ts`, `src/lib/staffService.ts`, `src/components/staff/StaffLayout.tsx`
- `src/pages/staff/StaffLoginPage.tsx`, `StaffDashboardPage.tsx`, `StaffOrdersPage.tsx`, `StaffInventoryPage.tsx`, `StaffSupportPage.tsx`, `DeliveryStaffWorkspace.tsx`, `AccountantWorkspace.tsx`, `StaffActivityPage.tsx`, `StaffProfilePage.tsx`

## Tests & Verification
- `src/__tests__/commerceEngine.test.ts`, `src/__tests__/rlsAndAccessibility.test.ts`
- `supabase/tests/rls_verification.sql`

## `.ai/` Memory Directory (13 Files)
- `PROJECT_CONTEXT.md`, `CURRENT_STATE.md`, `PROGRESS.md`, `TASKS.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `FILE_MAP.md`, `DEVELOPMENT_LOG.md`, `BUGS_AND_ISSUES.md`, `DECISIONS.md`, `TESTING.md`, `DEPLOYMENT.md`, `DEVELOPMENT_RULES.md`
