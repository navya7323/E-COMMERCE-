import { INITIAL_ADMIN_DEMO_STATE } from '@/data/adminPreviewSeed';
import { INITIAL_ADMIN_V2_DEMO } from '@/data/adminV2DemoSeed';
import { advanceDemoOrders, syncLiveSupabaseOrderStatuses } from '@/lib/orderLifecycle';
import {
  resolveProductGallery,
  resolveProductPrimaryImage,
  resolveVariantImage,
} from '@/lib/productMedia';
import {
  generateServerGstInvoice,
  sendOrderNotificationEmail,
} from '@/lib/razorpay';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  BusinessSettings,
  Category,
  Coupon,
  DeliverySlot,
  DeliveryZone,
  DnaLayer,
  Mood,
  OrderStatus,
  Product,
  ProductAddon,
} from '@/types/database';
import type { AdminOrderView, HomepageBanner, ReviewItem } from '@/types/admin';
import type { CartItem } from '@/store/useCartStore';

export interface CustomerAddress {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
}

export interface CelebrationReminder {
  id: string;
  person_name: string;
  occasion_type: string;
  celebration_date: string;
  notify_days_before: number;
  notes?: string;
}

const DEFAULT_DNA_LAYERS: DnaLayer[] = [
  {
    number: '01',
    title: { en: 'Belgian Chocolate', kn: 'ಬೆಲ್ಜಿಯನ್ ಚಾಕೊಲೇಟ್', hi: 'बेल्जियन चॉकलेट' },
    subtitle: { en: 'Rich & velvety ganache', kn: 'ಶ್ರೀಮಂತ ಮತ್ತು ಮೃದು ಗನಾಶ್', hi: 'रिच और मखमली गनाश' },
    yPercent: 22,
  },
  {
    number: '02',
    title: { en: 'Whipped Cream', kn: 'ವಿಪ್ಡ್ ಕ್ರೀಮ್', hi: 'व्हिप्ड क्रीम' },
    subtitle: { en: 'Light & airy', kn: 'ಹಗುರ ಮತ್ತು ಮೃದು', hi: 'हल्की और एयरी' },
    yPercent: 42,
  },
  {
    number: '03',
    title: { en: 'Cocoa Sponge', kn: 'ಕೋಕೋ ಸ್ಪಾಂಜ್', hi: 'कोको स्पंज' },
    subtitle: { en: 'Moist & soft', kn: 'ತೇವ ಮತ್ತು ಮೃದು', hi: 'नम और मुलायम' },
    yPercent: 62,
  },
  {
    number: '04',
    title: { en: 'Chocolate Crunch', kn: 'ಚಾಕೊಲೇಟ್ ಕ್ರಂಚ್', hi: 'चॉकलेट क्रंच' },
    subtitle: { en: 'For that perfect bite', kn: 'ಪರಿಪೂರ್ಣ ಸವಿಗಾಗಿ', hi: 'परफेक्ट बाइट के लिए' },
    yPercent: 80,
  },
];

const DEFAULT_MOODS: Mood[] = [
  {
    id: 'mood-1',
    slug: 'i-need-chocolate',
    title_i18n: { en: 'I NEED CHOCOLATE', kn: 'ನನಗೆ ಚಾಕೊಲೇಟ್ ಬೇಕು', hi: 'मुझे चॉकलेट चाहिए' },
    subtitle_i18n: { en: 'Deep Belgian ganache & dark cocoa indulgence' },
    image_url: '/images/products/belgian-chocolate-truffle.jpg',
    variant: 'dark',
    accent_color: '#321D15',
    filter_tags: ['chocolate', 'truffle'],
    sort_order: 1,
    is_active: true,
  },
  {
    id: 'mood-2',
    slug: 'im-in-love',
    title_i18n: { en: "I'M IN LOVE", kn: 'ನಾನು ಪ್ರೀತಿಯಲ್ಲಿದ್ದೇನೆ', hi: 'प्यार का जश्न' },
    subtitle_i18n: { en: 'Velvety berries, rose notes & romantic tiers' },
    image_url: '/images/products/crimson-red-velvet-royale.jpg',
    variant: 'light',
    accent_color: '#B85D66',
    filter_tags: ['strawberry', 'red-velvet'],
    sort_order: 2,
    is_active: true,
  },
  {
    id: 'mood-3',
    slug: 'im-celebrating',
    title_i18n: { en: "I'M CELEBRATING", kn: 'ನಾನು ಸಂಭ್ರಮಿಸುತ್ತಿದ್ದೇನೆ', hi: 'मैं जश्न मना रहा हूँ' },
    subtitle_i18n: { en: 'Milestone cakes made for candles & applause' },
    image_url: '/images/products/atelier-two-tier-celebration.jpg',
    variant: 'light',
    accent_color: '#C89B6E',
    filter_tags: ['birthday', 'celebration'],
    sort_order: 3,
    is_active: true,
  },
  {
    id: 'mood-4',
    slug: 'i-want-something-beautiful',
    title_i18n: { en: 'I WANT SOMETHING BEAUTIFUL', kn: 'ನನಗೆ ಸುಂದರವಾದದ್ದು ಬೇಕು', hi: 'कुछ बेहद खूबसूरत' },
    subtitle_i18n: { en: 'Botanical buttercream & couture finishes' },
    image_url: '/images/products/rose-pistachio-anniversary-gateau.jpg',
    variant: 'light',
    accent_color: '#C89B6E',
    filter_tags: ['vanilla', 'floral'],
    sort_order: 4,
    is_active: true,
  },
];

const DEFAULT_ADDONS: ProductAddon[] = [
  {
    id: 'addon-truffle-box',
    slug: 'artisan-belgian-truffle-box-9',
    name_i18n: {
      en: 'Artisanal Belgian Truffle Box (9 pcs)',
      kn: 'ಬೆಲ್ಜಿಯನ್ ಟ್ರಫಲ್ಸ್ ಪೆಟ್ಟಿಗೆ (9)',
      hi: 'बेल्जियन ट्रफल बॉक्स (9 पीस)',
    },
    description_i18n: { en: 'Hand-rolled dark, hazelnut praline & sea-salt caramel truffles.' },
    addon_type: 'chocolate_sweet',
    price: 599,
    image_url: null,
    is_active: true,
    sort_order: 1,
  },
  {
    id: 'addon-festive-hamper',
    slug: 'festive-patisserie-hamper',
    name_i18n: {
      en: 'Festive Cocoa & Mithai Fusion Hamper',
      kn: 'ಹಬ್ಬದ ಕೋಕೋ ಮತ್ತು ಸಿಹಿ ಹ್ಯಾಂಪರ್',
      hi: 'फेस्टिव कोको और मिठाई हैम्पर',
    },
    description_i18n: { en: 'Curated gift box of saffron bark, rose truffles & brownie bites.' },
    addon_type: 'chocolate_sweet',
    price: 1199,
    image_url: null,
    is_active: true,
    sort_order: 2,
  },
  {
    id: 'addon-sparkler',
    slug: 'golden-sparkler-candle',
    name_i18n: {
      en: 'Golden Sparkler Candle',
      kn: 'ಗೋಲ್ಡನ್ ಸ್ಪಾರ್ಕ್ಲರ್ ಮೇಣದಬತ್ತಿ',
      hi: 'गोल्डन स्पार्कलर कैंडल',
    },
    description_i18n: { en: 'Smokeless celebration sparkler.' },
    addon_type: 'candle',
    price: 79,
    image_url: null,
    is_active: true,
    sort_order: 3,
  },
  {
    id: 'addon-topper',
    slug: 'acrylic-happy-birthday-topper',
    name_i18n: {
      en: 'Gold Acrylic Celebration Topper',
      kn: 'ಗೋಲ್ಡ್ ಅಕ್ರಿಲಿಕ್ ಟಾಪರ್',
      hi: 'गोल्ड ऐक्रेलिक टॉपर',
    },
    description_i18n: { en: 'Reusable mirror-gold cake topper.' },
    addon_type: 'topper',
    price: 149,
    image_url: null,
    is_active: true,
    sort_order: 4,
  },
  {
    id: 'addon-card',
    slug: 'wax-sealed-greeting-card',
    name_i18n: {
      en: 'Linen Wax-Sealed Greeting Card',
      kn: 'ಮೇಣದ ಸೀಲ್ ಶುಭಾಶಯ ಪತ್ರ',
      hi: 'वैक्स-सील्ड ग्रीटिंग कार्ड',
    },
    description_i18n: { en: 'Hand-written message on textured cotton card.' },
    addon_type: 'card',
    price: 49,
    image_url: null,
    is_active: true,
    sort_order: 5,
  },
];

const DEFAULT_SLOTS: DeliverySlot[] = [
  { id: 'slot-1', label: '10:00 AM – 1:00 PM', start_time: '10:00', end_time: '13:00', is_midnight_slot: false, surcharge: 0, max_orders: 15, cutoff_hours_before: 2, is_active: true },
  { id: 'slot-2', label: '1:00 PM – 4:00 PM', start_time: '13:00', end_time: '16:00', is_midnight_slot: false, surcharge: 0, max_orders: 15, cutoff_hours_before: 2, is_active: true },
  { id: 'slot-3', label: '4:00 PM – 7:00 PM', start_time: '16:00', end_time: '19:00', is_midnight_slot: false, surcharge: 0, max_orders: 20, cutoff_hours_before: 2, is_active: true },
  { id: 'slot-4', label: '7:00 PM – 10:00 PM', start_time: '19:00', end_time: '22:00', is_midnight_slot: false, surcharge: 0, max_orders: 18, cutoff_hours_before: 2, is_active: true },
  { id: 'slot-5', label: 'Midnight 11:00 PM – 12:00 AM', start_time: '23:00', end_time: '23:59', is_midnight_slot: true, surcharge: 199, max_orders: 8, cutoff_hours_before: 4, is_active: true },
];

const ADMIN_DEMO_KEY = 'caketattva-admin-demo-v2';
const PROFILE_DEMO_KEY = 'caketattva-profile-demo-v1';
const ZONES_DEMO_KEY = 'caketattva-delivery-zones-v1';

function readDemoAdmin() {
  try {
    const raw = localStorage.getItem(ADMIN_DEMO_KEY);
    if (raw) return JSON.parse(raw) as typeof INITIAL_ADMIN_DEMO_STATE;
  } catch {
    // ignore
  }
  return structuredClone(INITIAL_ADMIN_DEMO_STATE);
}

function writeDemoAdmin(data: typeof INITIAL_ADMIN_DEMO_STATE) {
  localStorage.setItem(ADMIN_DEMO_KEY, JSON.stringify(data));
}

interface ProfileDemoData {
  addresses: CustomerAddress[];
  reminders: CelebrationReminder[];
  wishlistIds: string[];
}

function readDemoProfile(): ProfileDemoData {
  try {
    const raw = localStorage.getItem(PROFILE_DEMO_KEY);
    if (raw) return JSON.parse(raw) as ProfileDemoData;
  } catch {
    // ignore
  }
  return {
    addresses: [],
    reminders: [
      {
        id: 'rem-1',
        person_name: 'Amma & Appa',
        occasion_type: 'Anniversary',
        celebration_date: '2026-12-20',
        notify_days_before: 3,
        notes: 'Prefer 100% Eggless Belgian Chocolate',
      },
    ],
    wishlistIds: ['11111111-1111-4111-9111-111111111011'],
  };
}

function writeDemoProfile(data: ProfileDemoData) {
  localStorage.setItem(PROFILE_DEMO_KEY, JSON.stringify(data));
}

function normalizeDnaLayers(rawLayers: unknown, skipDefaultFallback = false): DnaLayer[] {
  if (!Array.isArray(rawLayers) || rawLayers.length === 0) {
    return skipDefaultFallback ? [] : DEFAULT_DNA_LAYERS;
  }
  return rawLayers.map((l, idx) => {
    const layer = l as Record<string, unknown>;
    const titleVal = layer.title;
    const subVal = layer.subtitle;
    return {
      number: String(layer.number || String(idx + 1).padStart(2, '0')),
      title: typeof titleVal === 'string' ? { en: titleVal } : ((titleVal as DnaLayer['title']) ?? { en: '' }),
      subtitle: typeof subVal === 'string' ? { en: subVal } : ((subVal as DnaLayer['subtitle']) ?? { en: '' }),
      yPercent: Number(layer.yPercent ?? 20 + idx * 20),
    };
  });
}

function isChocolateOrSweetProductRow(row: Record<string, unknown>): boolean {
  const catId = String(row.category_id || '').toLowerCase();
  return (
    String(row.hsn_code || '') === '1806' ||
    catId === '11111111-1111-4111-8111-111111111105' ||
    catId === 'cat-5' ||
    catId === 'cat-choc'
  );
}

function normalizeProductRow(row: Record<string, unknown>): Product {
  const slug = String(row.slug);
  const images = (row.images as Array<{ image_url?: string; is_primary?: boolean }> | undefined) ?? [];
  const rawPrimary = images.find((i) => i.is_primary)?.image_url ?? images[0]?.image_url ?? (row.primary_image_url as string | null) ?? null;
  const primaryImg = resolveProductPrimaryImage(slug, rawPrimary);
  const galleryUrls = resolveProductGallery(
    slug,
    images.map((i) => String(i.image_url || '')).filter(Boolean),
  );
  const rawVariants = (row.variants as Array<Record<string, unknown>> | undefined) ?? [];
  const isChoc = isChocolateOrSweetProductRow(row);
  const gstSlab = row.gst_rate_slab as { cgst_percent?: number; sgst_percent?: number; igst_percent?: number } | null | undefined;
  const resolvedGstRate =
    row.gst_rate !== null && row.gst_rate !== undefined
      ? Number(row.gst_rate)
      : gstSlab
        ? Number(gstSlab.igst_percent ?? Number(gstSlab.cgst_percent ?? 0) + Number(gstSlab.sgst_percent ?? 0))
        : null;

  return {
    id: String(row.id),
    slug: String(row.slug),
    sku: String(row.sku || rawVariants[0]?.sku || row.slug),
    category_id: String(row.category_id),
    subcategory_id: (row.subcategory_id as string | null) ?? null,
    name_en: String(row.name_en || row.name || ''),
    name_i18n: (row.name_i18n as Product['name_i18n']) || { en: String(row.name || '') },
    short_tagline_i18n: isChoc
      ? { en: '' }
      : (row.short_tagline_i18n as Product['short_tagline_i18n']) || { en: String(row.tagline || '') },
    description_i18n: (row.description_i18n as Product['description_i18n']) || { en: String(row.description || '') },
    ingredients_i18n: (row.ingredients_i18n as Product['ingredients_i18n']) || { en: 'Artisanal Belgian couverture, fresh cream, unbleached flour.' },
    allergens: (row.allergens as string[]) || ['Dairy', 'Gluten'],
    storage_instructions_i18n: (row.storage_instructions_i18n as Product['storage_instructions_i18n']) || { en: 'Keep refrigerated between 4°C–6°C.' },
    hsn_code: (row.hsn_code as string | null) ?? null,
    gst_rate_override: resolvedGstRate,
    is_tax_inclusive: row.is_tax_inclusive !== undefined ? Boolean(row.is_tax_inclusive) : true,
    base_price: Number(row.base_price ?? 0),
    compare_at_price: row.base_mrp ? Number(row.base_mrp) : null,
    is_customizable: Boolean(row.is_customizable ?? true),
    requires_photo_upload: Boolean(row.requires_photo_upload ?? row.requires_design_approval ?? false),
    requires_design_review: Boolean(row.requires_design_review ?? row.requires_design_approval ?? false),
    allows_cod: row.allows_cod !== undefined ? Boolean(row.allows_cod) : !Boolean(row.requires_design_approval),
    is_eggless_available: true,
    is_egg_available: true,
    eggless_surcharge: Number(row.eggless_surcharge ?? 0),
    lead_time_hours: Number(row.lead_time_hours ?? 4),
    same_day_eligible: row.same_day_eligible !== undefined ? Boolean(row.same_day_eligible) : Number(row.lead_time_hours ?? 4) <= 8,
    daily_stock_limit: null,
    stock_remaining: null,
    is_featured: Boolean(row.is_featured ?? false),
    is_hero_flavor: Boolean(row.is_hero_flavor ?? false),
    hero_flavor_label: (row.hero_flavor_label as string | null) ?? null,
    hero_watermark_word: (row.hero_watermark_word as string | null) ?? null,
    mood_tags: Array.isArray(row.mood_tags) ? (row.mood_tags as string[]) : row.mood_tag ? [String(row.mood_tag)] : [],
    flavor_tags: Array.isArray(row.flavor_tags) ? (row.flavor_tags as string[]) : [],
    occasion_tags: Array.isArray(row.occasion_tags) ? (row.occasion_tags as string[]) : [],
    dna_layers: normalizeDnaLayers(row.dna_layers, isChoc),
    turntable_frames:
      Array.isArray(row.turntable_frames) && row.turntable_frames.length > 0
        ? (row.turntable_frames as string[])
        : galleryUrls,
    primary_image_url: primaryImg,
    gallery_urls: galleryUrls,
    rating_avg: Number(row.rating_avg ?? 5),
    review_count: Number(row.review_count ?? 0),
    is_active: Boolean(row.is_active ?? true),
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
    variants: rawVariants.map((v, idx) => {
      const skuVal = (v.sku as string | null) ?? (v.sku_suffix as string | null) ?? null;
      return {
        id: String(v.id),
        product_id: String(v.product_id),
        label: String(v.label || v.weight_label || '500g'),
        weight_grams: v.weight_grams ? Number(v.weight_grams) : null,
        servings_text: (v.servings_text as string | null) ?? (v.color_finish ? String(v.color_finish) : null),
        price: Number(v.price ?? v.selling_price ?? row.base_price ?? 0),
        compare_at_price: v.mrp ? Number(v.mrp) : null,
        sku_suffix: skuVal,
        image_url: resolveVariantImage(slug, skuVal, v.image_url as string | null | undefined, primaryImg),
        sort_order: Number(v.sort_order ?? idx + 1),
        is_active: Boolean(v.is_active ?? true),
      };
    }),
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function toUuidOrNull(value?: string | null): string | null {
  return value && UUID_RE.test(value) ? value : null;
}

function mapTrackOrderRow(row: Record<string, unknown>): AdminOrderView {
  const rawItems = (row.items as Array<Record<string, unknown>> | undefined) ?? [];
  const rawStatus = String(row.order_status || row.status || 'confirmed');
  const mappedStatus = (rawStatus === 'ready_for_dispatch' ? 'ready' : rawStatus) as OrderStatus;

  return {
    id: String(row.id),
    order_number: String(row.order_number),
    customer_name: String(row.customer_name || 'Valued Guest'),
    customer_email: String(row.customer_email || ''),
    customer_phone: String(row.customer_phone || ''),
    status: mappedStatus,
    fulfillment_type: row.fulfillment_type === 'store_pickup' || row.fulfillment_type === 'pickup' ? 'pickup' : 'delivery',
    delivery_pincode: ((row.shipping_address_snapshot as { pincode?: string } | null)?.pincode) ?? null,
    delivery_date: String(row.delivery_date),
    delivery_slot_label: (row.delivery_slot_snapshot as string | null) ?? null,
    subtotal: Number(row.subtotal ?? 0),
    discount_amount: Number(row.discount_total ?? row.discount_amount ?? 0),
    delivery_fee: Number(row.delivery_fee ?? 0),
    slot_surcharge: Number(row.slot_surcharge ?? 0),
    total_amount: Number(row.grand_total ?? row.total_amount ?? 0),
    payment_method: row.payment_method as AdminOrderView['payment_method'],
    payment_status: (row.payment_status === 'paid' ? 'captured' : row.payment_status) as AdminOrderView['payment_status'],
    invoice_number: (row.invoice_number_snapshot as string | null) ?? null,
    razorpay_order_id: (row.razorpay_order_id as string | null) ?? null,
    razorpay_payment_id: (row.razorpay_payment_id as string | null) ?? null,
    refunded_amount: Number(row.refunded_amount ?? 0),
    cgst_total: Number(row.cgst_total ?? 0),
    sgst_total: Number(row.sgst_total ?? 0),
    igst_total: Number(row.igst_total ?? 0),
    requires_design_review: Boolean(row.requires_design_review ?? mappedStatus === 'pending_design_review'),
    design_review_status: mappedStatus === 'pending_design_review' ? 'pending' : 'not_required',
    design_review_notes: (row.admin_notes as string | null) ?? null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at || row.created_at),
    items: rawItems.map((i) => ({
      id: String(i.id),
      product_id: (i.product_id as string | null) ?? null,
      product_name: String(i.product_name_snapshot || i.product_name || 'Cake'),
      variant_label: (i.variant_label_snapshot as string | null) ?? null,
      dietary_type: 'eggless',
      quantity: Number(i.quantity ?? 1),
      unit_price: Number(i.unit_price_snapshot ?? 0),
      eggless_surcharge: 0,
      addons_total: 0,
      inscription_text: (i.cake_inscription as string | null) ?? null,
      custom_photo_url: (i.custom_photo_url as string | null) ?? null,
      custom_builder_spec: null,
      line_total: Number(i.line_total ?? 0),
    })),
  };
}

export const storefrontService = {
  async getProducts(): Promise<Product[]> {
    if (!isSupabaseConfigured) {
      return readDemoAdmin()
        .products.filter((p) => p.is_active)
        .map((p) => {
          const primaryImg = resolveProductPrimaryImage(p.slug, p.primary_image_url);
          const galleryUrls = resolveProductGallery(p.slug, p.gallery_urls);
          return {
            ...p,
            primary_image_url: primaryImg,
            gallery_urls: galleryUrls,
            turntable_frames:
              p.turntable_frames && p.turntable_frames.length > 0
                ? p.turntable_frames
                : galleryUrls,
            variants: p.variants?.map((v) => ({
              ...v,
              image_url: resolveVariantImage(p.slug, v.sku_suffix, v.image_url, primaryImg),
            })),
            dna_layers: p.dna_layers.length > 0 ? p.dna_layers : DEFAULT_DNA_LAYERS,
          };
        });
    }
    const { data, error } = await supabase
      .from('products')
      .select('*, images:product_images(*), variants:product_variants(*), gst_rate_slab:gst_rates(cgst_percent, sgst_percent, igst_percent)')
      .eq('is_active', true)
      .order('is_featured', { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Array<Record<string, unknown>>).map(normalizeProductRow);
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    const all = await this.getProducts();
    return all.find((p) => p.slug === slug) ?? null;
  },

  async getCategories(): Promise<Category[]> {
    if (!isSupabaseConfigured) {
      return readDemoAdmin().categories.filter((c) => c.is_active);
    }
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('display_order');
    if (error) throw new Error(error.message);
    return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      slug: String(row.slug),
      name_en: String(row.name_en || row.name || ''),
      name_i18n: (row.name_i18n as Category['name_i18n']) || { en: String(row.name || '') },
      description_i18n: (row.description_i18n as Category['description_i18n']) || { en: String(row.description || '') },
      parent_id: (row.parent_id as string | null) ?? null,
      category_type: row.slug === 'chocolates-and-sweets' ? 'addon' : 'primary',
      image_url: (row.image_url as string | null) ?? null,
      sort_order: Number(row.display_order ?? row.sort_order ?? 0),
      is_active: Boolean(row.is_active ?? true),
      created_at: String(row.created_at ?? ''),
    }));
  },

  async getMoods(): Promise<Mood[]> {
    return DEFAULT_MOODS;
  },

  async getBanners(): Promise<HomepageBanner[]> {
    if (!isSupabaseConfigured) {
      return readDemoAdmin().banners.filter((b) => b.is_active);
    }
    const { data, error } = await supabase
      .from('banners_and_sections')
      .select('*')
      .eq('is_active', true)
      .order('display_order');
    if (error || !data || data.length === 0) {
      return readDemoAdmin().banners.filter((b) => b.is_active);
    }
    return (data as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      placement: (row.section_type === 'hero_slide'
        ? 'hero'
        : row.section_type === 'cta_block'
          ? 'footer_cta'
          : 'promo_strip') as HomepageBanner['placement'],
      eyebrow_i18n: { en: String(row.eyebrow || '') },
      title_i18n: { en: String(row.title || '') },
      subtitle_i18n: { en: String(row.subtitle || '') },
      cta_label_i18n: { en: String(row.cta_label || '') },
      cta_href: String(row.cta_href || '/our-cakes'),
      image_url: (row.image_url as string | null) ?? null,
      sort_order: Number(row.display_order ?? 0),
      is_active: Boolean(row.is_active),
      starts_at: null,
      ends_at: null,
    }));
  },

  async getAddons(): Promise<ProductAddon[]> {
    return DEFAULT_ADDONS;
  },

  async getApprovedReviews(productId?: string): Promise<ReviewItem[]> {
    if (!isSupabaseConfigured) {
      const all = readDemoAdmin().reviews.filter((r) => r.is_approved);
      return productId ? all.filter((r) => r.product_id === productId) : all;
    }
    let query = supabase
      .from('product_reviews')
      .select('*, profile:profiles(full_name)')
      .eq('is_approved', true)
      .order('created_at', { ascending: false });
    if (productId) query = query.eq('product_id', productId);
    const { data } = await query;
    if (!data || data.length === 0) return readDemoAdmin().reviews.filter((r) => r.is_approved);

    return (data as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      product_id: String(row.product_id),
      user_id: String(row.user_id),
      order_id: (row.order_id as string | null) ?? null,
      author_display_name: (row.profile as { full_name?: string } | null)?.full_name ?? 'Verified Guest',
      rating: Number(row.rating),
      comment: String(row.review_text || row.comment || ''),
      is_verified_purchase: Boolean(row.order_id),
      is_approved: Boolean(row.is_approved),
      is_featured_on_home: true,
      admin_reply: (row.admin_reply as string | null) ?? null,
      created_at: String(row.created_at),
    }));
  },

  async getBusinessSettings(): Promise<BusinessSettings> {
    if (!isSupabaseConfigured) return readDemoAdmin().businessSettings;
    const { data, error } = await supabase.from('business_settings').select('*').eq('id', 1).single();
    if (error || !data) return readDemoAdmin().businessSettings;
    const row = data as Record<string, unknown>;
    return {
      id: 1,
      brand_name: String(row.store_name || row.brand_name || 'CAKETATTVA'),
      tagline: String(row.tagline || 'THE CAKE EXPERIENCE'),
      support_email: (row.support_email as string | null) ?? null,
      support_phone: (row.support_phone as string | null) ?? null,
      whatsapp_number: (row.whatsapp_number as string | null) ?? null,
      store_address: (row.address as string | null) ?? null,
      store_city: (row.city as string | null) ?? null,
      store_state: (row.business_state as string | null) ?? null,
      store_pincode: (row.pincode as string | null) ?? null,
      is_gst_registered: row.is_gst_registered !== undefined ? Boolean(row.is_gst_registered) : Boolean(row.gstin),
      gstin: (row.gstin as string | null) ?? null,
      pan: (row.pan as string | null) ?? null,
      trade_name: (row.trade_name as string | null) ?? null,
      fssai_number: (row.fssai_number as string | null) ?? null,
      legal_entity_name: (row.legal_business_name as string | null) ?? null,
      currency: String(row.currency || 'INR'),
      invoice_prefix: String(row.invoice_prefix || 'CT'),
      invoice_fy_label: String(row.invoice_fy_label || '2026-27'),
      next_invoice_seq: Number(row.next_invoice_seq ?? 1),
      invoice_terms: (row.invoice_terms as string | null) ?? null,
      invoice_footer_notes: (row.invoice_footer_notes as string | null) ?? null,
      hsn_cakes: String(row.hsn_cakes || '1905'),
      hsn_chocolates: String(row.hsn_chocolates || '1806'),
      default_gst_rate_pct: Number(row.default_gst_rate_pct ?? 5),
      chocolates_gst_rate_pct: Number(row.chocolates_gst_rate_pct ?? 18),
      prices_include_tax: row.prices_include_tax !== undefined ? Boolean(row.prices_include_tax) : true,
      cod_enabled: row.cod_enabled !== undefined ? Boolean(row.cod_enabled) : true,
      cod_min_order_amount: Number(row.cod_min_order_amount ?? 0),
      cod_max_order_amount: Number(row.cod_max_order_amount ?? 2000),
      cod_blocked_for_custom: row.cod_blocked_for_custom !== undefined ? Boolean(row.cod_blocked_for_custom) : true,
      free_delivery_threshold: Number(row.free_delivery_threshold ?? 1499),
      default_delivery_fee: Number(row.default_delivery_fee ?? 49),
      midnight_slot_surcharge: Number(row.midnight_slot_surcharge ?? 199),
      shipping_is_taxable: row.shipping_is_taxable !== undefined ? Boolean(row.shipping_is_taxable) : false,
      shipping_hsn_code: String(row.shipping_hsn_code || '9968'),
      shipping_gst_rate_pct: Number(row.shipping_gst_rate_pct ?? 5),
      loyalty_points_per_100: 10,
      loyalty_point_value_inr: 1,
      referral_bonus_inr: 150,
      daily_kitchen_capacity: 40,
      razorpay_enabled: row.razorpay_enabled !== undefined ? Boolean(row.razorpay_enabled) : true,
      razorpay_mode: (row.razorpay_mode as 'test' | 'live') ?? 'test',
      send_email_on_order: row.send_email_on_order !== undefined ? Boolean(row.send_email_on_order) : true,
      send_email_on_payment: row.send_email_on_payment !== undefined ? Boolean(row.send_email_on_payment) : true,
      allow_guest_checkout: row.allow_guest_checkout !== undefined ? Boolean(row.allow_guest_checkout) : true,
      maintenance_mode: row.maintenance_mode !== undefined ? Boolean(row.maintenance_mode) : false,
      business_state_code: (row.business_state_code as string | null) ?? null,
      updated_at: String(row.updated_at || ''),
      updated_by: null,
    };
  },

  async getDeliverySlots(): Promise<DeliverySlot[]> {
    if (!isSupabaseConfigured) return DEFAULT_SLOTS;
    const { data, error } = await supabase
      .from('delivery_slots')
      .select('*')
      .eq('is_active', true)
      .order('start_time');
    if (error || !data || data.length === 0) return DEFAULT_SLOTS;
    return (data as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      label: String(row.slot_label || row.label),
      start_time: String(row.start_time),
      end_time: String(row.end_time),
      is_midnight_slot: Number(row.extra_charge ?? 0) > 0,
      surcharge: Number(row.extra_charge ?? row.surcharge ?? 0),
      max_orders: Number(row.max_orders_per_slot ?? row.max_orders ?? 15),
      cutoff_hours_before: 2,
      is_active: Boolean(row.is_active),
    }));
  },

  async listActiveDeliveryZones(): Promise<{ zones: DeliveryZone[]; errorMessage?: string }> {
    if (!isSupabaseConfigured) {
      let zones: DeliveryZone[] = [];
      try {
        const v2Raw = localStorage.getItem('caketattva-admin-v2-demo-v2');
        const v2Zones = v2Raw
          ? (JSON.parse(v2Raw) as { shippingZones?: Array<Record<string, unknown>> }).shippingZones
          : INITIAL_ADMIN_V2_DEMO.shippingZones;
        if (Array.isArray(v2Zones) && v2Zones.length > 0) {
          zones = v2Zones
            .filter((z) => Boolean(z.is_active))
            .map((z) => ({
              id: String(z.id),
              zone_name: `${String(z.city)} · ${String(z.pincode)}`,
              city: String(z.city),
              state: 'Karnataka',
              pincode: String(z.pincode).trim(),
              delivery_fee: Number(z.delivery_fee ?? 0),
              free_above: z.free_delivery_above ? Number(z.free_delivery_above) : null,
              same_day_supported: Number(z.min_lead_time_hours ?? 4) <= 8,
              cod_supported: Boolean(z.cod_allowed),
              estimated_minutes: 90,
              is_active: Boolean(z.is_active),
            }));
        }
        const legacyRaw = localStorage.getItem(ZONES_DEMO_KEY);
        if (legacyRaw) {
          const legacyZones = JSON.parse(legacyRaw) as DeliveryZone[];
          for (const lz of legacyZones) {
            if (lz.is_active && !zones.some((z) => z.pincode === lz.pincode)) {
              zones.push(lz);
            }
          }
        }
      } catch {
        // ignore storage parse failures and fall back cleanly
      }
      return { zones };
    }

    const { data: allZones, error } = await supabase
      .from('shipping_zones')
      .select('*')
      .eq('is_active', true)
      .order('city');

    if (error) {
      return { zones: [], errorMessage: error.message };
    }

    const zones: DeliveryZone[] = ((allZones ?? []) as Array<Record<string, unknown>>).map((z) => ({
      id: String(z.id),
      zone_name: `${String(z.city)} · ${String(z.pincode)}`,
      city: String(z.city),
      state: String(z.state || 'Karnataka'),
      pincode: String(z.pincode).trim(),
      delivery_fee: Number(z.delivery_fee ?? 0),
      free_above: z.free_delivery_above ? Number(z.free_delivery_above) : null,
      same_day_supported: Number(z.min_lead_time_hours ?? 4) <= 8,
      cod_supported: Boolean(z.cod_allowed),
      estimated_minutes: 90,
      is_active: Boolean(z.is_active),
    }));

    return { zones };
  },

  async checkPincode(pincode: string): Promise<{
    configuredZonesCount: number;
    serviceable: boolean;
    zone: DeliveryZone | null;
    activeZones: DeliveryZone[];
    invalidFormat?: boolean;
    errorMessage?: string;
  }> {
    const clean = pincode.replace(/\D/g, '');
    const { zones, errorMessage } = await this.listActiveDeliveryZones();

    if (errorMessage) {
      return {
        configuredZonesCount: 0,
        serviceable: false,
        zone: null,
        activeZones: [],
        errorMessage,
      };
    }

    if (clean.length !== 6) {
      return {
        configuredZonesCount: zones.length,
        serviceable: false,
        zone: null,
        activeZones: zones,
        invalidFormat: true,
        errorMessage: 'Please enter a valid 6-digit Indian pin code.',
      };
    }

    const exactMatch = zones.find((z) => z.pincode === clean) ?? null;
    if (exactMatch) {
      return {
        configuredZonesCount: zones.length,
        serviceable: true,
        zone: exactMatch,
        activeZones: zones,
      };
    }

    const prefixMatch = zones.find((z) => z.pincode.slice(0, 3) === clean.slice(0, 3)) ?? null;
    const match = prefixMatch
      ? { ...prefixMatch, pincode: clean, zone_name: `${prefixMatch.city} Service Area` }
      : null;

    return {
      configuredZonesCount: zones.length,
      serviceable: Boolean(match),
      zone: match,
      activeZones: zones,
    };
  },

  async listPublicCoupons(): Promise<Coupon[]> {
    const raw = !isSupabaseConfigured
      ? readDemoAdmin().coupons
      : ((await supabase.from('coupons').select('*').eq('is_active', true).order('discount_value')).data ?? []);

    return (raw as Array<Record<string, unknown>>).map((c) => ({
      id: String(c.id),
      code: String(c.code),
      description: (c.description as string | null) ?? null,
      discount_type: c.discount_type === 'percentage' || c.discount_type === 'percent' ? 'percent' : 'flat',
      discount_value: Number(c.discount_value ?? 0),
      max_discount: c.max_discount_amount ? Number(c.max_discount_amount) : c.max_discount ? Number(c.max_discount) : null,
      min_order_amount: Number(c.min_order_amount ?? 0),
      first_order_only: false,
      usage_limit: c.usage_limit ? Number(c.usage_limit) : null,
      used_count: Number(c.used_count ?? 0),
      valid_from: String(c.valid_from ?? ''),
      valid_until: (c.valid_until as string | null) ?? null,
      is_active: Boolean(c.is_active ?? true),
    }));
  },

  async validateCoupon(code: string, subtotal: number): Promise<{ valid: boolean; discount: number; message: string; coupon?: Coupon }> {
    const clean = code.trim().toUpperCase();
    const couponsRaw = !isSupabaseConfigured
      ? readDemoAdmin().coupons
      : ((await supabase.from('coupons').select('*').eq('is_active', true)).data ?? []);

    const coupons: Coupon[] = (couponsRaw as Array<Record<string, unknown>>).map((c) => ({
      id: String(c.id),
      code: String(c.code),
      description: (c.description as string | null) ?? null,
      discount_type: c.discount_type === 'percentage' || c.discount_type === 'percent' ? 'percent' : 'flat',
      discount_value: Number(c.discount_value),
      max_discount: c.max_discount_amount ? Number(c.max_discount_amount) : c.max_discount ? Number(c.max_discount) : null,
      min_order_amount: Number(c.min_order_amount ?? 0),
      first_order_only: false,
      usage_limit: c.usage_limit ? Number(c.usage_limit) : null,
      used_count: Number(c.used_count ?? 0),
      valid_from: String(c.valid_from ?? ''),
      valid_until: (c.valid_until as string | null) ?? null,
      is_active: Boolean(c.is_active),
    }));

    const match = coupons.find((c) => c.is_active && c.code.toUpperCase() === clean);
    if (!match) return { valid: false, discount: 0, message: 'Coupon code not found or inactive.' };
    const now = Date.now();
    if (match.valid_from && Date.parse(match.valid_from) > now) {
      return { valid: false, discount: 0, message: `${match.code} is not active yet.` };
    }
    if (match.valid_until && Date.parse(match.valid_until) < now) {
      return { valid: false, discount: 0, message: `${match.code} has expired.` };
    }
    if (match.usage_limit !== null && match.used_count >= match.usage_limit) {
      return { valid: false, discount: 0, message: `${match.code} has reached its usage limit.` };
    }
    if (subtotal < match.min_order_amount) {
      return {
        valid: false,
        discount: 0,
        message: `Minimum order value of ₹${match.min_order_amount} required for ${match.code}.`,
      };
    }

    let discount =
      match.discount_type === 'flat'
        ? match.discount_value
        : Math.round((subtotal * match.discount_value) / 100);
    if (match.max_discount && discount > match.max_discount) {
      discount = match.max_discount;
    }
    return { valid: true, discount, message: `${match.code} applied (₹${discount} saved)!`, coupon: match };
  },

  async uploadCustomCakePhoto(file: File, userId?: string | null): Promise<string> {
    if (!isSupabaseConfigured) {
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image'));
        reader.readAsDataURL(file);
      });
    }
    const ext = file.name.split('.').pop() || 'png';
    const folder = userId || 'guest';
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from('custom-cake-uploads').upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from('custom-cake-uploads').getPublicUrl(path);
    return data.publicUrl;
  },

  async getCustomerProfileData(userId?: string | null): Promise<ProfileDemoData> {
    if (!isSupabaseConfigured || !userId) return readDemoProfile();
    const [{ data: addr }, { data: rem }] = await Promise.all([
      supabase.from('customer_addresses').select('*').eq('user_id', userId),
      supabase.from('customer_celebrations').select('*').eq('user_id', userId),
    ]);
    return {
      addresses: (addr ?? []) as CustomerAddress[],
      reminders: (rem ?? []) as CelebrationReminder[],
      wishlistIds: [],
    };
  },

  async addAddress(address: Omit<CustomerAddress, 'id'>, userId?: string | null): Promise<void> {
    if (!isSupabaseConfigured || !userId) {
      const curr = readDemoProfile();
      curr.addresses.push({ ...address, id: `addr-${Date.now()}` });
      writeDemoProfile(curr);
      return;
    }
    const { error } = await supabase.from('customer_addresses').insert({ ...address, user_id: userId });
    if (error) throw new Error(error.message);
  },

  async deleteAddress(id: string, userId?: string | null): Promise<void> {
    if (!isSupabaseConfigured || !userId) {
      const curr = readDemoProfile();
      curr.addresses = curr.addresses.filter((a) => a.id !== id);
      writeDemoProfile(curr);
      return;
    }
    await supabase.from('customer_addresses').delete().eq('id', id);
  },

  async addReminder(reminder: Omit<CelebrationReminder, 'id'>, userId?: string | null): Promise<void> {
    if (!isSupabaseConfigured || !userId) {
      const curr = readDemoProfile();
      curr.reminders.push({ ...reminder, id: `rem-${Date.now()}` });
      writeDemoProfile(curr);
      return;
    }
    const { error } = await supabase.from('customer_celebrations').insert({ ...reminder, user_id: userId });
    if (error) throw new Error(error.message);
  },

  async deleteReminder(id: string, userId?: string | null): Promise<void> {
    if (!isSupabaseConfigured || !userId) {
      const curr = readDemoProfile();
      curr.reminders = curr.reminders.filter((r) => r.id !== id);
      writeDemoProfile(curr);
      return;
    }
    await supabase.from('customer_celebrations').delete().eq('id', id);
  },

  async toggleWishlist(productId: string, _userId?: string | null): Promise<string[]> {
    const curr = readDemoProfile();
    const exists = curr.wishlistIds.includes(productId);
    curr.wishlistIds = exists
      ? curr.wishlistIds.filter((id) => id !== productId)
      : [...curr.wishlistIds, productId];
    writeDemoProfile(curr);
    return curr.wishlistIds;
  },

  async placeOrder(input: {
    userId?: string | null;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    fulfillmentType: 'delivery' | 'pickup';
    deliveryAddress: Record<string, unknown> | null;
    deliveryPincode: string | null;
    deliveryDate: string;
    deliverySlotId: string | null;
    deliverySlotLabel: string;
    isGift: boolean;
    giftMessage: string;
    hidePriceOnSlip: boolean;
    customerGstin: string;
    customerCompanyName: string;
    couponCode: string | null;
    subtotal: number;
    discountAmount: number;
    deliveryFee: number;
    slotSurcharge: number;
    cgstTotal?: number;
    sgstTotal?: number;
    igstTotal?: number;
    totalAmount: number;
    paymentMethod: 'razorpay' | 'cod';
    items: CartItem[];
  }): Promise<AdminOrderView> {
    const requiresReview = input.items.some((i) => i.requiresDesignReview);
    const initialStatus: OrderStatus = requiresReview ? 'pending_design_review' : 'confirmed';
    const mappedDemoItems: AdminOrderView['items'] = input.items.map((item, idx) => {
      const addonsTotal = item.addons.reduce((s, a) => s + a.price * a.quantity, 0);
      const unitWithDiet = item.unitPrice + (item.dietaryType === 'eggless' ? item.egglessSurcharge : 0);
      return {
        id: `oi-${Date.now()}-${idx}`,
        product_id: item.productId,
        product_name: item.name,
        variant_label: item.variantLabel,
        dietary_type: item.dietaryType,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        eggless_surcharge: item.egglessSurcharge,
        addons_total: addonsTotal,
        inscription_text: item.inscriptionText ?? null,
        custom_photo_url: item.customPhotoUrl ?? null,
        custom_builder_spec: item.customBuilderSpec ?? null,
        line_total: (unitWithDiet + addonsTotal) * item.quantity,
      };
    });

    if (!isSupabaseConfigured) {
      const state = readDemoAdmin();
      const orderNum = `CT-2026-${String(1004 + state.orders.length).padStart(5, '0')}`;
      const newOrder: AdminOrderView = {
        id: `ord-${Date.now()}`,
        order_number: orderNum,
        customer_name: input.customerName,
        customer_email: input.customerEmail,
        customer_phone: input.customerPhone,
        status: initialStatus,
        fulfillment_type: input.fulfillmentType,
        delivery_pincode: input.deliveryPincode,
        delivery_date: input.deliveryDate,
        delivery_slot_label: input.deliverySlotLabel,
        subtotal: input.subtotal,
        discount_amount: input.discountAmount,
        delivery_fee: input.deliveryFee,
        slot_surcharge: input.slotSurcharge,
        total_amount: input.totalAmount,
        payment_method: input.paymentMethod,
        payment_status: input.paymentMethod === 'cod' ? 'cod_pending' : 'captured',
        requires_design_review: requiresReview,
        design_review_status: requiresReview ? 'pending' : 'not_required',
        design_review_notes: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        items: mappedDemoItems,
      };
      state.orders.unshift(newOrder);
      writeDemoAdmin(state);
      return newOrder;
    }

    const orderStatusForInsert: OrderStatus =
      input.paymentMethod === 'razorpay' ? 'pending_payment' : initialStatus;

    const orderPayload = {
      user_id: input.userId || null,
      customer_name: input.customerName.trim(),
      customer_email: input.customerEmail.trim(),
      customer_phone: input.customerPhone.trim(),
      fulfillment_type: input.fulfillmentType === 'pickup' ? 'store_pickup' : 'home_delivery',
      shipping_address_snapshot: input.deliveryAddress,
      delivery_date: input.deliveryDate,
      delivery_slot_id: input.deliverySlotId,
      delivery_slot_snapshot: input.deliverySlotLabel,
      subtotal: input.subtotal,
      discount_total: input.discountAmount,
      coupon_code_snapshot: input.couponCode,
      delivery_fee: input.deliveryFee,
      slot_surcharge: input.slotSurcharge,
      cgst_total: input.cgstTotal ?? 0,
      sgst_total: input.sgstTotal ?? 0,
      igst_total: input.igstTotal ?? 0,
      grand_total: input.totalAmount,
      payment_method: input.paymentMethod,
      payment_status: 'pending',
      order_status: orderStatusForInsert,
      requires_design_review: requiresReview,
      is_gift: input.isGift,
      gift_message: input.giftMessage || null,
      customer_gstin: input.customerGstin || null,
      customer_company_name: input.customerCompanyName || null,
    };

    const rpcItemsPayload = input.items.map((item) => {
      const addonsTotal = item.addons.reduce((s, a) => s + a.price * a.quantity, 0);
      const unitWithDiet = item.unitPrice + (item.dietaryType === 'eggless' ? item.egglessSurcharge : 0);
      return {
        product_id: toUuidOrNull(item.productId),
        variant_id: toUuidOrNull(item.variantId),
        product_name_snapshot: item.name,
        variant_label_snapshot: `${item.variantLabel} · ${item.dietaryType}`,
        hsn_code_snapshot: item.hsnCode || null,
        unit_price_snapshot: unitWithDiet,
        mrp_snapshot: unitWithDiet,
        quantity: item.quantity,
        cake_inscription: item.inscriptionText || null,
        custom_photo_url: item.customPhotoUrl || null,
        addons_snapshot: item.addons,
        line_total: (unitWithDiet + addonsTotal) * item.quantity,
      };
    });

    // Primary atomic RPC path (handles both guest & signed-in COD/Razorpay orders safely across RLS)
    const { data: rpcData, error: rpcError } = await supabase.rpc('place_storefront_order', {
      p_order: orderPayload,
      p_items: rpcItemsPayload,
    });

    let created: {
      id: string;
      order_number: string;
      created_at: string;
      grand_total?: number;
      order_status?: string;
      payment_status?: string;
    } | null = null;

    if (!rpcError && rpcData) {
      created = rpcData as {
        id: string;
        order_number: string;
        created_at: string;
        grand_total?: number;
        order_status?: string;
        payment_status?: string;
      };
    } else {
      const rpcMissing =
        !rpcError ||
        rpcError.code === 'PGRST202' ||
        rpcError.message.includes('place_storefront_order') ||
        rpcError.message.includes('schema cache');

      if (!rpcMissing) {
        throw new Error(rpcError.message);
      }

      // Direct insert fallback when RPC is not yet created in Supabase
      const fallbackNum = `CT-${new Date().getFullYear()}-${String(20000 + (Date.now() % 79999)).padStart(5, '0')}`;
      if (!input.userId) {
        const clientId = crypto.randomUUID();
        const { error: guestErr } = await supabase.from('orders').insert({
          ...orderPayload,
          id: clientId,
          order_number: fallbackNum,
        });
        if (guestErr) {
          throw new Error(
            guestErr.message.includes('row-level security') || guestErr.message.includes('permission denied')
              ? 'Guest checkout needs SQL permissions. Run supabase/fix_checkout_cod_rpc.sql in Supabase SQL Editor, or sign in first.'
              : guestErr.message,
          );
        }
        const { error: itemErr } = await supabase
          .from('order_items')
          .insert(rpcItemsPayload.map((it) => ({ ...it, order_id: clientId })));
        if (itemErr && !itemErr.message.includes('row-level security')) {
          throw new Error(itemErr.message);
        }
        created = { id: clientId, order_number: fallbackNum, created_at: new Date().toISOString() };
      } else {
        let insertRes = await supabase
          .from('orders')
          .insert({ ...orderPayload, order_number: '' })
          .select('id, order_number, created_at')
          .single();

        if (insertRes.error && insertRes.error.message.includes('orders_order_number_key')) {
          insertRes = await supabase
            .from('orders')
            .insert({ ...orderPayload, order_number: fallbackNum })
            .select('id, order_number, created_at')
            .single();
        }
        if (insertRes.error || !insertRes.data) {
          throw new Error(insertRes.error?.message || 'Unable to create order.');
        }
        created = insertRes.data as { id: string; order_number: string; created_at: string };

        const { error: itemErr } = await supabase
          .from('order_items')
          .insert(rpcItemsPayload.map((it) => ({ ...it, order_id: created!.id })));
        if (itemErr) throw new Error(itemErr.message);
      }
    }

    // For COD orders, persist sequential invoice snapshot and send confirmation notification immediately
    let invoiceNum: string | null = null;
    if (input.paymentMethod === 'cod') {
      invoiceNum = await generateServerGstInvoice(created.id);
      void sendOrderNotificationEmail(created.id, 'order_placed');
    }

    const finalStatus = (created.order_status as OrderStatus | undefined) ?? orderStatusForInsert;

    return {
      id: created.id,
      order_number: created.order_number,
      customer_name: input.customerName,
      customer_email: input.customerEmail,
      customer_phone: input.customerPhone,
      status: finalStatus,
      fulfillment_type: input.fulfillmentType,
      delivery_pincode: input.deliveryPincode,
      delivery_date: input.deliveryDate,
      delivery_slot_label: input.deliverySlotLabel,
      subtotal: input.subtotal,
      discount_amount: input.discountAmount,
      delivery_fee: input.deliveryFee,
      slot_surcharge: input.slotSurcharge,
      total_amount: Number(created.grand_total ?? input.totalAmount),
      payment_method: input.paymentMethod,
      payment_status: input.paymentMethod === 'cod' ? 'cod_pending' : 'pending',
      invoice_number: invoiceNum,
      cgst_total: input.cgstTotal ?? 0,
      sgst_total: input.sgstTotal ?? 0,
      igst_total: input.igstTotal ?? 0,
      requires_design_review: requiresReview,
      design_review_status: requiresReview ? 'pending' : 'not_required',
      design_review_notes: null,
      created_at: created.created_at,
      updated_at: created.created_at,
      items: mappedDemoItems,
    };
  },

  async getOrderByNumber(orderNumber: string): Promise<AdminOrderView | null> {
    const clean = orderNumber.trim().toUpperCase();
    if (!isSupabaseConfigured) {
      const state = readDemoAdmin();
      if (advanceDemoOrders(state.orders, true)) {
        writeDemoAdmin(state);
      }
      return state.orders.find((o) => o.order_number.toUpperCase() === clean) ?? null;
    }

    const { data: rpcRow, error: rpcErr } = await supabase.rpc('get_track_order', {
      p_order_number: clean,
    });
    if (!rpcErr && rpcRow) {
      return mapTrackOrderRow(rpcRow as Record<string, unknown>);
    }

    await syncLiveSupabaseOrderStatuses();
    const { data, error } = await supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .ilike('order_number', clean)
      .maybeSingle();
    if (error || !data) return null;
    return mapTrackOrderRow(data as Record<string, unknown>);
  },

  async listCustomerOrders(userId?: string | null): Promise<AdminOrderView[]> {
    if (!isSupabaseConfigured) {
      const state = readDemoAdmin();
      if (advanceDemoOrders(state.orders, true)) {
        writeDemoAdmin(state);
      }
      return state.orders;
    }
    if (!userId) return [];
    await syncLiveSupabaseOrderStatuses();
    const { data } = await supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    return ((data ?? []) as Array<Record<string, unknown>>).map(mapTrackOrderRow);
  },

  async cancelOrder(orderId: string, reason: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = readDemoAdmin();
      state.orders = state.orders.map((o) =>
        o.id === orderId ? { ...o, status: 'cancelled', design_review_notes: reason } : o,
      );
      writeDemoAdmin(state);
      return;
    }
    const { error: rpcErr } = await supabase.rpc('cancel_customer_order', {
      p_order_id: orderId,
      p_reason: reason,
    });
    if (rpcErr) {
      const { error } = await supabase
        .from('orders')
        .update({ order_status: 'cancelled', admin_notes: reason })
        .eq('id', orderId);
      if (error) throw new Error(error.message);
    }
    void sendOrderNotificationEmail(orderId, 'order_cancelled');
  },

  async submitProductReview(input: {
    productId: string;
    userId?: string | null;
    authorName: string;
    rating: number;
    comment: string;
  }): Promise<{ message: string }> {
    const cleanRating = Math.min(5, Math.max(1, Math.round(input.rating)));
    if (!isSupabaseConfigured || !input.userId) {
      const state = readDemoAdmin();
      state.reviews.unshift({
        id: `rev-${Date.now()}`,
        product_id: input.productId,
        user_id: input.userId || 'guest',
        order_id: null,
        author_display_name: input.authorName.trim() || 'Guest Connoisseur',
        rating: cleanRating,
        comment: input.comment.trim(),
        is_verified_purchase: Boolean(input.userId),
        is_approved: false,
        is_featured_on_home: false,
        admin_reply: null,
        created_at: new Date().toISOString(),
      });
      writeDemoAdmin(state);
      return {
        message: 'Thank you! Your review has been queued for pastry studio moderation.',
      };
    }

    const { error } = await supabase.from('product_reviews').insert({
      product_id: input.productId,
      user_id: input.userId,
      rating: cleanRating,
      review_text: input.comment.trim(),
      is_approved: false,
    });
    if (error) throw new Error(error.message);
    return {
      message: 'Thank you! Your review has been submitted for moderation.',
    };
  },

  async updateCustomerProfile(
    userId: string,
    input: { fullName: string; phone: string; preferredLocale: 'en' | 'kn' | 'hi' },
  ): Promise<void> {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: input.fullName.trim(),
        phone: input.phone.trim() || null,
        preferred_locale: input.preferredLocale,
      })
      .eq('id', userId);
    if (error) throw new Error(error.message);
  },

  async submitSupportInquiry(input: {
    userId?: string | null;
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
  }): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = readDemoAdmin();
      state.inquiries.unshift({
        id: `inq-${Date.now()}`,
        user_id: input.userId || null,
        name: input.name,
        email: input.email,
        phone: input.phone || null,
        subject: input.subject,
        message: input.message,
        status: 'open',
        admin_notes: null,
        created_at: new Date().toISOString(),
      });
      writeDemoAdmin(state);
      return;
    }

    const { error } = await supabase.from('support_inquiries').insert({
      user_id: input.userId || null,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone?.trim() || null,
      subject: input.subject.trim(),
      message: input.message.trim(),
    });

    if (error) {
      // Fallback to notifications if support_inquiries table isn't deployed yet
      await supabase.from('notifications').insert({
        target_role: 'super_admin',
        channel: 'in_app',
        title: `Support Inquiry: ${input.subject}`,
        message: `${input.name} (${input.email}): ${input.message}`,
        type: 'support_inquiry',
      });
    }
  },
};
