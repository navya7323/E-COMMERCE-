export type Locale = 'en' | 'kn' | 'hi';

export interface I18nString {
  en: string;
  kn?: string;
  hi?: string;
}

export type StaffRole =
  | 'super_admin'
  | 'store_manager'
  | 'product_manager'
  | 'order_manager'
  | 'delivery_staff'
  | 'accountant';

export type OrderStatus =
  | 'pending_payment'
  | 'pending_design_review'
  | 'confirmed'
  | 'baking'
  | 'decorating'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'rejected';

export type PaymentMethod = 'razorpay' | 'cod';

export type PaymentStatus =
  | 'pending'
  | 'authorized'
  | 'captured'
  | 'failed'
  | 'refunded'
  | 'partially_refunded'
  | 'cod_pending'
  | 'cod_collected';

export type FulfillmentType = 'delivery' | 'pickup';
export type DietaryType = 'egg' | 'eggless';
export type DesignReviewStatus = 'not_required' | 'pending' | 'approved' | 'rejected';

export interface Profile {
  id: string;
  full_name: string | null;
  username?: string | null;
  email: string | null;
  phone: string | null;
  address?: string | null;
  role?: StaffRole | 'customer';
  is_active?: boolean;
  avatar_url: string | null;
  preferred_locale: Locale;
  loyalty_points: number;
  referral_code: string | null;
  referred_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface StaffMember {
  id: string;
  user_id: string;
  role: StaffRole;
  is_active: boolean;
  assigned_zone_ids: string[];
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  profile?: Profile;
}

export interface BusinessSettings {
  id: number;
  brand_name: string;
  tagline: string;
  support_email: string | null;
  support_phone: string | null;
  whatsapp_number: string | null;
  store_address: string | null;
  store_city: string | null;
  store_state: string | null;
  store_pincode: string | null;
  is_gst_registered: boolean;
  gstin: string | null;
  pan?: string | null;
  trade_name?: string | null;
  fssai_number: string | null;
  legal_entity_name: string | null;
  currency?: string;
  invoice_prefix: string;
  invoice_fy_label: string;
  next_invoice_seq: number;
  invoice_terms?: string | null;
  invoice_footer_notes?: string | null;
  hsn_cakes: string;
  hsn_chocolates: string;
  default_gst_rate_pct: number;
  chocolates_gst_rate_pct: number;
  prices_include_tax: boolean;
  cod_enabled: boolean;
  cod_min_order_amount?: number;
  cod_max_order_amount: number;
  cod_blocked_for_custom: boolean;
  free_delivery_threshold: number;
  default_delivery_fee: number;
  midnight_slot_surcharge: number;
  shipping_is_taxable?: boolean;
  shipping_hsn_code?: string;
  shipping_gst_rate_pct?: number;
  loyalty_points_per_100: number;
  loyalty_point_value_inr: number;
  referral_bonus_inr: number;
  daily_kitchen_capacity: number;
  razorpay_enabled?: boolean;
  razorpay_mode?: 'test' | 'live';
  send_email_on_order?: boolean;
  send_email_on_payment?: boolean;
  allow_guest_checkout?: boolean;
  maintenance_mode?: boolean;
  business_state_code?: string | null;
  updated_at: string;
  updated_by: string | null;
}

export interface Category {
  id: string;
  slug: string;
  name_en: string;
  name_i18n: I18nString;
  description_i18n: I18nString;
  parent_id: string | null;
  category_type: 'primary' | 'addon';
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Mood {
  id: string;
  slug: string;
  title_i18n: I18nString;
  subtitle_i18n: I18nString;
  image_url: string | null;
  variant: 'dark' | 'light';
  accent_color: string | null;
  filter_tags: string[];
  sort_order: number;
  is_active: boolean;
}

export interface DnaLayer {
  number: string;
  title: I18nString;
  subtitle: I18nString;
  yPercent: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  label: string;
  weight_grams: number | null;
  servings_text: string | null;
  price: number;
  compare_at_price: number | null;
  sku_suffix: string | null;
  image_url?: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  category_id: string;
  subcategory_id: string | null;
  name_en: string;
  name_i18n: I18nString;
  short_tagline_i18n: I18nString;
  description_i18n: I18nString;
  ingredients_i18n: I18nString;
  allergens: string[];
  storage_instructions_i18n: I18nString;
  hsn_code: string | null;
  gst_rate_override: number | null;
  is_tax_inclusive?: boolean;
  base_price: number;
  compare_at_price: number | null;
  is_customizable: boolean;
  requires_photo_upload: boolean;
  requires_design_review: boolean;
  allows_cod: boolean;
  is_eggless_available: boolean;
  is_egg_available: boolean;
  eggless_surcharge: number;
  lead_time_hours: number;
  same_day_eligible: boolean;
  daily_stock_limit: number | null;
  stock_remaining: number | null;
  is_featured: boolean;
  is_hero_flavor: boolean;
  hero_flavor_label: string | null;
  hero_watermark_word: string | null;
  mood_tags: string[];
  flavor_tags: string[];
  occasion_tags: string[];
  dna_layers: DnaLayer[];
  turntable_frames: string[];
  primary_image_url: string | null;
  gallery_urls: string[];
  rating_avg: number;
  review_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  variants?: ProductVariant[];
}

export interface ProductAddon {
  id: string;
  slug: string;
  name_i18n: I18nString;
  description_i18n: I18nString;
  addon_type: 'candle' | 'topper' | 'card' | 'chocolate_sweet';
  price: number;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface DeliveryZone {
  id: string;
  zone_name: string;
  city: string;
  state: string;
  pincode: string;
  delivery_fee: number;
  free_above: number | null;
  same_day_supported: boolean;
  cod_supported: boolean;
  estimated_minutes: number;
  is_active: boolean;
}

export interface DeliverySlot {
  id: string;
  label: string;
  start_time: string;
  end_time: string;
  is_midnight_slot: boolean;
  surcharge: number;
  max_orders: number;
  cutoff_hours_before: number;
  is_active: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'flat' | 'percent';
  discount_value: number;
  max_discount: number | null;
  min_order_amount: number;
  first_order_only: boolean;
  usage_limit: number | null;
  used_count: number;
  valid_from: string;
  valid_until: string | null;
  is_active: boolean;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  guest_email: string | null;
  guest_phone: string | null;
  status: OrderStatus;
  fulfillment_type: FulfillmentType;
  delivery_address_snapshot: Record<string, unknown> | null;
  delivery_pincode: string | null;
  delivery_date: string;
  delivery_slot_id: string | null;
  delivery_slot_label: string | null;
  assigned_delivery_staff_id: string | null;
  is_gift: boolean;
  gift_message: string | null;
  hide_price_on_slip: boolean;
  customer_gstin: string | null;
  customer_company_name: string | null;
  coupon_code: string | null;
  loyalty_points_used: number;
  loyalty_discount_amount: number;
  subtotal: number;
  discount_amount: number;
  delivery_fee: number;
  slot_surcharge: number;
  tax_cgst: number;
  tax_sgst: number;
  tax_igst: number;
  total_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  requires_design_review: boolean;
  design_review_status: DesignReviewStatus;
  design_review_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  cancellation_reason: string | null;
  created_at: string;
  updated_at: string;
}
