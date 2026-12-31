import type {
  DesignReviewStatus,
  DietaryType,
  FulfillmentType,
  I18nString,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from './database';

export interface HomepageBanner {
  id: string;
  placement: 'hero' | 'promo_strip' | 'footer_cta';
  eyebrow_i18n: I18nString;
  title_i18n: I18nString;
  subtitle_i18n: I18nString;
  cta_label_i18n: I18nString;
  cta_href: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
}

export interface ReviewItem {
  id: string;
  product_id: string;
  product_name?: string;
  user_id: string;
  order_id: string | null;
  author_display_name: string;
  rating: number;
  comment: string;
  is_verified_purchase: boolean;
  is_approved: boolean;
  is_featured_on_home: boolean;
  admin_reply: string | null;
  created_at: string;
}

export interface SupportInquiry {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  admin_notes: string | null;
  created_at: string;
}

export interface LoyaltyLedgerEntry {
  id: string;
  user_id: string;
  customer_name?: string;
  order_id: string | null;
  points_delta: number;
  reason: string;
  created_at: string;
}

export interface AdminOrderItem {
  id: string;
  product_id: string | null;
  product_name: string;
  variant_label: string | null;
  dietary_type: DietaryType;
  quantity: number;
  unit_price: number;
  eggless_surcharge: number;
  addons_total: number;
  inscription_text: string | null;
  custom_photo_url: string | null;
  custom_builder_spec: Record<string, unknown> | null;
  line_total: number;
}

export interface AdminOrderView {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  status: OrderStatus;
  fulfillment_type: FulfillmentType;
  delivery_pincode: string | null;
  delivery_date: string;
  delivery_slot_label: string | null;
  subtotal: number;
  discount_amount: number;
  delivery_fee: number;
  slot_surcharge: number;
  total_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  invoice_number?: string | null;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  refunded_amount?: number;
  cgst_total?: number;
  sgst_total?: number;
  igst_total?: number;
  requires_design_review: boolean;
  design_review_status: DesignReviewStatus;
  design_review_notes: string | null;
  created_at: string;
  updated_at?: string;
  items: AdminOrderItem[];
}

export interface AdminCustomerRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  loyalty_points: number;
  orders_count: number;
  total_spent: number;
  created_at: string;
}

export interface AdminAnalyticsSummary {
  todayRevenue: number;
  monthlyRevenue: number;
  totalOrders: number;
  pendingDesignReviews: number;
  standardOrdersCount: number;
  customOrdersCount: number;
  todayBakedCount: number;
  dailyCapacity: number;
  topFlavors: { label: string; count: number; revenue: number }[];
  peakSlots: { label: string; count: number }[];
}
