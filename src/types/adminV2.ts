import type { DietaryType, I18nString, OrderStatus, PaymentMethod, PaymentStatus, StaffRole } from './database';

export interface AdminBrand {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  logo_url: string | null;
  display_order: number;
  is_active: boolean;
}

export interface AdminCategory {
  id: string;
  slug: string;
  name: string;
  name_i18n: I18nString;
  description: string | null;
  description_i18n: I18nString;
  mood_tag: string | null;
  display_order: number;
  is_active: boolean;
}

export interface AdminSubcategory {
  id: string;
  category_id: string;
  slug: string;
  name: string;
  name_i18n: I18nString;
  display_order: number;
  is_active: boolean;
}

export interface AdminSupplier {
  id: string;
  name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  address: string | null;
  supplied_items_category: string | null;
  payment_terms: string | null;
  notes: string | null;
  is_active: boolean;
}

export interface AdminProductImage {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string | null;
  display_order: number;
  is_primary: boolean;
}

export interface AdminProductVariant {
  id: string;
  product_id: string;
  sku: string;
  weight_label: string;
  dietary_type: DietaryType | 'contains_egg';
  flavor_option: string | null;
  color_finish: string | null;
  mrp: number;
  selling_price: number;
  stock_quantity: number;
  daily_baking_limit: number;
  low_stock_threshold: number;
  image_url?: string | null;
  is_active: boolean;
}

export interface AdminDnaLayerInput {
  number: string;
  title: string;
  subtitle: string;
}

export interface AdminProductFull {
  id: string;
  category_id: string;
  subcategory_id: string | null;
  brand_id: string | null;
  supplier_id: string | null;
  slug: string;
  name: string;
  name_i18n: I18nString;
  tagline: string | null;
  description: string | null;
  base_mrp: number;
  base_price: number;
  hsn_code: string | null;
  gst_rate_id: string | null;
  gst_rate?: number | null;
  is_tax_inclusive?: boolean;
  dietary_default: 'eggless' | 'contains_egg';
  is_customizable: boolean;
  requires_design_approval: boolean;
  lead_time_hours: number;
  is_featured: boolean;
  mood_tag: string | null;
  dna_layers: AdminDnaLayerInput[];
  is_active: boolean;
  images: AdminProductImage[];
  variants: AdminProductVariant[];
}

export interface AdminInventoryLog {
  id: string;
  variant_id: string;
  variant_sku?: string;
  supplier_id: string | null;
  supplier_name?: string;
  change_qty: number;
  reason: string;
  performed_by: string | null;
  created_at: string;
}

export interface AdminGstRate {
  id: string;
  slab_name: string;
  hsn_code: string;
  cgst_percent: number;
  sgst_percent: number;
  igst_percent: number;
  is_active: boolean;
}

export interface AdminShippingZone {
  id: string;
  city: string;
  state?: string;
  pincode: string;
  delivery_fee: number;
  free_delivery_above: number | null;
  min_lead_time_hours: number;
  cod_allowed: boolean;
  is_active: boolean;
}

export interface AdminDeliverySlot {
  id: string;
  slot_label: string;
  start_time: string;
  end_time: string;
  extra_charge: number;
  max_orders_per_slot: number;
  is_active: boolean;
}

export interface AdminBusinessConfig {
  id: number;
  store_name: string;
  trade_name?: string | null;
  tagline: string;
  legal_business_name: string | null;
  gstin: string | null;
  pan?: string | null;
  fssai_number: string | null;
  business_state: string | null;
  business_state_code: string | null;
  city?: string | null;
  pincode?: string | null;
  address: string | null;
  currency?: string;
  support_email: string | null;
  support_phone: string | null;
  whatsapp_number: string | null;
  invoice_prefix: string;
  next_invoice_seq: number;
  invoice_terms?: string | null;
  invoice_footer_notes?: string | null;
  cod_min_order_amount?: number;
  cod_max_order_amount: number;
  allow_guest_checkout: boolean;
  maintenance_mode: boolean;
  is_gst_registered?: boolean;
  prices_include_tax?: boolean;
  default_gst_rate_pct?: number;
  chocolates_gst_rate_pct?: number;
  hsn_cakes?: string;
  hsn_chocolates?: string;
  invoice_fy_label?: string;
  cod_enabled?: boolean;
  cod_blocked_for_custom?: boolean;
  default_delivery_fee?: number;
  free_delivery_threshold?: number;
  midnight_slot_surcharge?: number;
  shipping_is_taxable?: boolean;
  shipping_hsn_code?: string;
  shipping_gst_rate_pct?: number;
  razorpay_enabled?: boolean;
  razorpay_mode?: 'test' | 'live';
  send_email_on_order?: boolean;
  send_email_on_payment?: boolean;
}

export interface AdminPaymentTransaction {
  id: string;
  order_id: string;
  order_number?: string;
  customer_name?: string;
  customer_email?: string;
  user_id?: string | null;
  provider: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  amount: number;
  amount_paise: number;
  refunded_amount: number;
  currency: string;
  method: string | null;
  status: string;
  error_code?: string | null;
  error_description?: string | null;
  failure_reason?: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at?: string;
}

export interface AdminRefundRow {
  id: string;
  payment_id: string | null;
  order_id: string;
  razorpay_refund_id: string | null;
  amount: number;
  amount_paise: number;
  reason: string | null;
  status: string;
  initiated_by: string | null;
  processed_at: string | null;
  created_at: string;
}

export interface AdminWebhookEventRow {
  id: string;
  provider: string;
  event_id: string;
  event_type: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  processed: boolean;
  processing_error: string | null;
  received_at: string;
  processed_at: string | null;
}

export interface AdminCouponRow {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'percentage' | 'flat';
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  usage_limit: number | null;
  used_count: number;
  valid_from: string;
  valid_until: string | null;
  is_active: boolean;
}

export interface AdminBannerSection {
  id: string;
  section_type: 'announcement_bar' | 'hero_slide' | 'mood_arch' | 'promo_banner' | 'cta_block';
  eyebrow: string | null;
  title: string;
  subtitle: string | null;
  cta_label: string | null;
  cta_href: string | null;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
}

export interface AdminOrderSnapshotItem {
  id: string;
  product_name_snapshot: string;
  variant_label_snapshot: string | null;
  hsn_code_snapshot: string | null;
  mrp_snapshot: number;
  unit_price_snapshot: number;
  quantity: number;
  cake_inscription: string | null;
  custom_photo_url: string | null;
  addons_snapshot: Record<string, unknown>[];
  cgst_rate_snapshot: number;
  sgst_rate_snapshot: number;
  igst_rate_snapshot: number;
  line_tax_amount: number;
  line_total: number;
}

export interface AdminOrderSnapshot {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  fulfillment_type: 'home_delivery' | 'store_pickup';
  shipping_address_snapshot: Record<string, unknown> | null;
  delivery_date: string;
  delivery_slot_snapshot: string | null;
  subtotal: number;
  discount_total: number;
  coupon_code_snapshot: string | null;
  delivery_fee: number;
  slot_surcharge: number;
  cgst_total: number;
  sgst_total: number;
  igst_total: number;
  grand_total: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus | 'paid';
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  refunded_amount?: number;
  refund_reason?: string | null;
  refunded_at?: string | null;
  invoice_number_snapshot?: string | null;
  shipping_carrier?: string | null;
  tracking_id?: string | null;
  tracking_url?: string | null;
  shipping_status?: string | null;
  order_status: OrderStatus | 'ready_for_dispatch' | 'refunded';
  is_gift: boolean;
  gift_message: string | null;
  customer_gstin: string | null;
  customer_company_name: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at?: string;
  items: AdminOrderSnapshotItem[];
}

export interface AdminNotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  reference_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AdminActivityLogItem {
  id: string;
  actor_id: string | null;
  actor_role: StaffRole | 'customer' | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  created_at: string;
}

export interface AdminStaffUserRow {
  id: string;
  full_name: string | null;
  username?: string | null;
  email: string | null;
  phone: string | null;
  address?: string | null;
  role: StaffRole | 'customer';
  is_active: boolean;
  loyalty_points: number;
  created_at: string;
}

export interface AdminSupportInquiry {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  admin_notes: string | null;
  created_at: string;
  updated_at?: string;
}
