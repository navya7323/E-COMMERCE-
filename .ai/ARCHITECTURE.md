# ARCHITECTURE.md — CAKETATTVA

## System Overview
CAKETATTVA uses a React + Vite frontend (`Tailwind CSS` mapped to `DESIGN.md` CSS custom properties) backed by Supabase (PostgreSQL + RLS + Auth + Storage) defined in `database_setup.sql`.

## Admin Panel Architecture (`/admin`)
- **`/admin/login` (`AdminLoginPage.tsx`):** Email/Password Supabase Auth login; blocks `customer` accounts with an explicit access-denied notice.
- **`AdminLayout.tsx`:** Deep Roasted Espresso (`#24140E`) collapsible sidebar with RBAC route guards (`super_admin`, `store_manager`, `product_manager`, `order_manager`, `accountant`) and real-time `notifications` bell dropdown.
- **Modules:**
  - `/admin` (`AdminDashboardPage.tsx`): Revenue, Orders, Pending Custom Reviews, Low-Stock Alerts, Active Customers, Status Breakdown, Recent Activity Feed.
  - `/admin/catalog` (`AdminCatalogPage.tsx`): Categories & Subcategories (`EN/KN/HI`), Brands/Collections, Products + multi-image upload (`product-media` bucket) + Cake DNA layers, Variants (`mrp` vs `selling_price` auto-discount %, stock, daily baking caps), and `inventory_logs`.
  - `/admin/suppliers` (`AdminSuppliersPage.tsx`): Dealers/Suppliers CRUD with GSTIN & payment terms.
  - `/admin/orders` (`AdminOrdersPage.tsx`): Order status drawer, custom cake photo preview/download, Approve/Reject workflow, and immutable snapshot Tax Invoice PDF generation.
  - `/admin/marketing` (`AdminMarketingPage.tsx`): Coupons (`percentage`/`flat`) & `banners_and_sections` CMS.
  - `/admin/customers` (`AdminCustomersPage.tsx`): Registered customers & `product_reviews` moderation.
  - `/admin/tax-settings` (`AdminTaxSettingsPage.tsx`): `gst_rates` HSN & CGST/SGST/IGST slabs.
  - `/admin/shipping` (`AdminShippingPage.tsx`): `shipping_zones` pin codes & `delivery_slots`.
  - `/admin/staff` (`AdminStaffPage.tsx`): Staff directory, `profiles.role` assignment, and `is_active` toggle.
  - `/admin/logs` (`AdminLogsPage.tsx`): Searchable `activity_logs` audit viewer.
  - `/admin/settings` (`AdminBusinessSettingsPage.tsx`): Singleton `business_settings` configuration.

## Customer Website Architecture (`/` & Storefront Routes)
- **Navigation & Shell (`StorefrontShell.tsx`, `EditorialNav.tsx`, `CartDrawer.tsx`):** Glassmorphic header with live pin-code selector (`useLocationStore`), mega-menu, live predictive search, wishlist & cart badge, coupons bar, slide-out bag drawer, and footer.
- **Pages:**
  - `/` (`LandingPage.tsx`): Hero showcase (dynamic `banners_and_sections` + flavor rail + 360° magic), studio offers + 5 curated category showcases, 4-card Mood strip, Featured 360° Spotlight, Assembly progression, Cake DNA, Testimonials, and Local Udupi/Karnataka SEO FAQs.
  - `/our-cakes`, `/cakes`, `/category/:slug`, `/mood/:mood`, `/brand/:slug` (`CatalogPage.tsx`): Search, multi-facet filtering, sorting, recently viewed, and `QuickCakeModal`.
  - `/cakes/:slug`, `/product/:slug` (`ProductDetailPage.tsx`): 360° Turntable + gallery thumbnails + zoom lightbox, variant selector, custom photo upload, MRP/% OFF + stock badge + live GST breakdown accordion, Cake DNA, and review submission (`is_approved = false`).
  - `/create-your-cake` (`CreateYourCakePage.tsx`): Bespoke custom cake studio builder.
  - `/cart` (`CartPage.tsx`), `/wishlist` (`WishlistPage.tsx`), `/checkout` (`CheckoutPage.tsx`): Cart management, coupons, pin-code & slot scheduling, GST/COD checks, and atomic `place_storefront_order` RPC.
  - `/profile`, `/login`, `/register`, `/account`, `/account/orders` (`ProfilePage.tsx`) & `/track-order`, `/orders/:orderNumber` (`TrackOrderPage.tsx`): Email/Google auth & sign-up, profile/language edit, address CRUD, celebration reminders, self-serve cancel, PDF invoices, and 6-stage auto-progressing tracking.

## Staff Operations Portal (`/staff/*` & Permission Matrix)
- **Permission Engine (`src/lib/staffPermissions.ts` + `public.has_permission`):** 12 standardized keys across 6 staff roles with per-user overrides (`public.staff_permissions.is_allowed`) and `is_active` enforcement in `AuthContext.tsx`.
- **Staff Portal Routes:**
  - `/staff/login` (`StaffLoginPage.tsx`): Verifies `profiles.role` & `is_active = true` (rejects customers & suspended accounts).
  - `/staff` (`StaffDashboardPage.tsx`): Role-adaptive KPI widgets, assigned `staff_tasks` toggle queue, and real-time `notifications`.
  - `/staff/orders` & `/staff/kitchen` (`StaffOrdersPage.tsx`): Filterable baking/decorating queue, `100% Eggless` vs `Contains Egg` badges, custom photo download, design approval (`orders.approve_custom_design`), status progression (`orders.update_status`), and rider assignment (`orders.assign_delivery`).
  - `/staff/inventory` & `/staff/catalog` (`StaffInventoryPage.tsx`): Variant stock adjustments writing to `inventory_logs` with mandatory reason notes (`inventory.adjust_stock`) + availability toggle (`products.edit`).
  - `/staff/support` (`StaffSupportPage.tsx`): Scoped customer lookup (`customers.view_basic`) & review moderation (`support.manage_reviews_and_inquiries`).
  - `/staff/deliveries` (`DeliveryStaffWorkspace.tsx`) & `/staff/ledger` (`AccountantWorkspace.tsx`): Mobile run-sheet with COD collection & delivery notes, plus read-only GST ledger.
  - `/staff/activity` (`StaffActivityPage.tsx`) & `/staff/profile` (`StaffProfilePage.tsx`): Personal `activity_logs` summary, contact edit, password change, and active permission badges.
