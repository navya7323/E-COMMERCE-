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
