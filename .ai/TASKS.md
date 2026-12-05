# TASKS.md — CAKETATTVA

## Phase 1: Complete Admin Panel & Consolidated Database Preparation
- [x] Read `DESIGN.md`, `PROJECT_OVERVIEW.md`, and all 13 `.ai/` files
- [x] Generate consolidated 10-section `database_setup.sql` in project root (Enums, 24 tables with historical order snapshots, Triggers/Audit Logs, RLS for all 7 roles, 4 Storage buckets, Seed data)
- [x] Document Manual Supabase Setup & Verification Guide in `.ai/DEPLOYMENT.md`
- [x] Build `/admin/login` (`AdminLoginPage.tsx`) blocking `customer` role
- [x] Build role-aware `AdminLayout.tsx` with notification bell dropdown & RBAC guards
- [x] Build Executive Dashboard (`/admin` — KPIs, low-stock alerts, status breakdown, activity feed)
- [x] Build Catalog, Multi-Image Upload, Cake DNA, Variants/MRP Discounts, Inventory Logs, Categories (`EN/KN/HI`), and Brands (`/admin/catalog`)
- [x] Build Dealers/Suppliers CRUD (`/admin/suppliers`)
- [x] Build GST Rates (`/admin/tax-settings`), Shipping Zones & Slots (`/admin/shipping`), and Business Settings (`/admin/settings`)
- [x] Build Orders, Custom Cake Photo Approval & Snapshot Invoices (`/admin/orders`)
- [x] Build Coupons & CMS Banners (`/admin/marketing`), Customers & Reviews (`/admin/customers`), Staff RBAC (`/admin/staff`), and Activity Logs (`/admin/logs`)
- [x] Update all `.ai/` memory files and verify `typecheck`, `test`, and `build`

## Phase 2: Complete Customer-Facing Website
- [x] Editorial Landing Page (`LandingPage.tsx`), Mood Selector (`MoodArchCard`), `360°` Turntable (`TurntableViewer` + `Magic360Stage`), Assembly Strip, Cake DNA, Approved Reviews, Dynamic CMS Hero (`banners_and_sections`)
- [x] Multi-faceted Catalog & Search (`/our-cakes`, `/cakes`, `/category/:slug`, `/mood/:mood`, `/brand/:slug`), Quick Customize (`QuickCakeModal`), and 38-Item Bakery Menu (`menuCatalogData.ts` + `productMedia.ts`)
- [x] Product Detail Pages (`/cakes/:slug`, `/product/:slug`) with multi-image gallery strip, lightbox zoom, variants/custom photo upload, live stock badge, MRP/discount, GST breakdown accordion, and review submission (`is_approved = false`)
- [x] Cart Drawer (`CartDrawer.tsx`), Full Cart (`/cart`), Wishlist (`/wishlist`), Coupons, Pin-Code Delivery & Slot Scheduling, and Checkout (`/checkout` via `place_storefront_order`)
- [x] Customer Auth & Account Portal (`/profile`, `/login`, `/register`, `/account` with Sign In/Up, Google OAuth, Profile/Language Edit, Address CRUD, Celebration Vault, Self-Serve Order Cancellation & 6-Stage Tracking `/track-order`)
- [x] Verify `typecheck`, `test`, `build` and update `.ai/` memory files

## Phase 3: Complete Staff Panel & Management System
- [x] Author incremental migration `supabase/migrations/004_staff_operations.sql` (`orders` assignment/delivery fields, `staff_permissions.is_allowed`, `has_permission()`, `staff_tasks`, hardened RLS, audit trigger)
- [x] Author `supabase/functions/create-staff-user/index.ts` Edge Function for Service-Role staff creation
- [x] Upgrade `/admin/staff` (`AdminStaffPage.tsx`) with Create Staff modal, 12-key Per-Staff Permission Matrix drawer, Task Assignment queue, and Performance & Activity Monitoring
- [x] Build permission-gated `/staff/*` portal (`StaffLayout`, `StaffLoginPage`, `StaffDashboardPage`, `StaffOrdersPage`, `StaffInventoryPage`, `StaffSupportPage`, `DeliveryStaffWorkspace`, `AccountantWorkspace`, `StaffActivityPage`, `StaffProfilePage`)
- [x] Document Phase 3 migration, Edge Function, tests, and update all `.ai/` docs
