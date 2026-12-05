# DATABASE_SCHEMA.md — CAKETATTVA (`database_setup.sql`)

> **Source of Truth:** Consolidated 10-section PostgreSQL script at `database_setup.sql` (manual execution in Supabase SQL Editor required).

## Section 1: Enums
- `user_role`: `customer`, `super_admin`, `store_manager`, `product_manager`, `order_manager`, `delivery_staff`, `accountant`
- `order_status`: `pending_design_review`, `confirmed`, `baking`, `decorating`, `ready_for_dispatch`, `out_for_delivery`, `delivered`, `cancelled`, `refunded`
- `payment_status`: `pending`, `paid`, `failed`, `refunded`, `partially_refunded`
- `payment_method`: `razorpay`, `cod`
- `fulfillment_type`: `home_delivery`, `store_pickup`
- `dietary_type`: `eggless`, `contains_egg`
- `discount_type`: `percentage`, `flat`
- `notification_channel`: `in_app`, `email`, `whatsapp`, `sms`

## Sections 2–6: Tables (24 Public Tables)
1. **Identity & RBAC:** `profiles` (`role user_role DEFAULT 'customer'`, `is_active`, `loyalty_points`, `referral_code`, `preferred_locale`), `customer_addresses`, `customer_celebrations`, `staff_permissions`.
2. **Catalog, Collections & Suppliers:** `brands`, `categories`, `subcategories`, `suppliers`, `products` (`name_i18n`, `dna_layers`, `turntable_frames`, `gst_rate_id`), `product_images`, `product_variants` (`sku`, `weight_label`, `dietary_type`, `mrp`, `selling_price`, `stock_quantity`, `daily_baking_limit`, `low_stock_threshold`), `inventory_logs`.
3. **Tax, Shipping & Settings:** `gst_rates`, `shipping_zones`, `delivery_slots`, `coupons`, `business_settings` (singleton `id = 1`, legal/GSTIN/FSSAI fields uninvented/`NULL` until configured).
4. **Orders, Historical Snapshots & Reviews:** `orders`, `order_items` (immutable historical snapshots: `product_name_snapshot`, `variant_label_snapshot`, `hsn_code_snapshot`, `mrp_snapshot`, `unit_price_snapshot`, `addons_snapshot`, tax rate snapshots), `invoices`, `product_reviews`.
5. **CMS, Notifications & Audit:** `banners_and_sections`, `notifications`, `activity_logs`.

## Sections 7–9: Triggers, RLS & Storage
- Triggers: `update_updated_at_column()`, `handle_new_user()`, `generate_order_number()`, `generate_sequential_invoice_number()`, `log_admin_mutation()`.
- RLS Helpers (`SECURITY DEFINER`): `public.current_user_role()`, `public.is_admin_or_staff()`.
- Storage Buckets: `product-media` (public), `banners` (public), `custom-cake-uploads` (private/scoped), `invoices` (private).

## Phase 3 Staff Operations Migration (`supabase/migrations/004_staff_operations.sql`)
- **`public.orders` Additions:** `assigned_order_manager_id`, `assigned_delivery_staff_id`, `delivery_notes`, `delivered_at`.
- **`public.staff_permissions` Additions:** `is_allowed` boolean column + unique partial index `uq_staff_permissions_user_key` (`user_id, permission_key`), plus `public.has_permission(p_key TEXT)` (`SECURITY DEFINER`) evaluating `is_active`, `super_admin` bypass, explicit per-user overrides, and 5-role default permission matrix across 12 standardized keys (`orders.*`, `products.*`, `inventory.adjust_stock`, `customers.view_basic`, `support.manage_reviews_and_inquiries`, `deliveries.*`, `reports.view_financials`).
- **`public.staff_tasks`:** Staff work queue table (`title`, `description`, `assigned_to`, `assigned_by`, `order_id`, `priority`, `status`, `due_at`, `completed_at`) with RLS policies & immutable audit trigger (`log_staff_operational_mutation()`).
