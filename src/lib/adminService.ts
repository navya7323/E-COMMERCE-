import { INITIAL_ADMIN_DEMO_STATE, type AdminDemoStoreState } from '@/data/adminPreviewSeed';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  BusinessSettings,
  Category,
  Coupon,
  OrderStatus,
  Product,
  ProductVariant,
  StaffMember,
  StaffRole,
} from '@/types/database';
import type {
  AdminAnalyticsSummary,
  AdminCustomerRow,
  AdminOrderView,
  HomepageBanner,
  LoyaltyLedgerEntry,
  ReviewItem,
  SupportInquiry,
} from '@/types/admin';

const DEMO_STORAGE_KEY = 'caketattva-admin-demo-v1';

function loadDemoState(): AdminDemoStoreState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AdminDemoStoreState;
  } catch {
    // ignore storage parse failure
  }
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(INITIAL_ADMIN_DEMO_STATE));
  return structuredClone(INITIAL_ADMIN_DEMO_STATE);
}

function saveDemoState(state: AdminDemoStoreState) {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}`;
}

export const adminService = {
  // --------------------------------------------------------------------------
  // ANALYTICS
  // --------------------------------------------------------------------------
  async getAnalytics(): Promise<AdminAnalyticsSummary> {
    const [orders, settings] = await Promise.all([this.listOrders(), this.getBusinessSettings()]);
    const todayStr = new Date().toISOString().slice(0, 10);

    const activeOrders = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'rejected');
    const todayRevenue = activeOrders
      .filter((o) => o.created_at.slice(0, 10) === todayStr || o.delivery_date === todayStr)
      .reduce((sum, o) => sum + Number(o.total_amount), 0);
    const monthlyRevenue = activeOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);

    const pendingDesignReviews = orders.filter(
      (o) => o.status === 'pending_design_review' || o.design_review_status === 'pending',
    ).length;

    const customOrdersCount = activeOrders.filter((o) => o.requires_design_review).length;
    const standardOrdersCount = activeOrders.length - customOrdersCount;

    const flavorMap = new Map<string, { count: number; revenue: number }>();
    const slotMap = new Map<string, number>();

    for (const order of activeOrders) {
      const slot = order.delivery_slot_label || 'Store Pickup';
      slotMap.set(slot, (slotMap.get(slot) ?? 0) + 1);

      for (const item of order.items) {
        const key = item.product_name;
        const curr = flavorMap.get(key) ?? { count: 0, revenue: 0 };
        flavorMap.set(key, {
          count: curr.count + item.quantity,
          revenue: curr.revenue + Number(item.line_total),
        });
      }
    }

    const topFlavors = Array.from(flavorMap.entries())
      .map(([label, stats]) => ({ label, ...stats }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const peakSlots = Array.from(slotMap.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);

    const todayBakedCount = activeOrders.filter((o) =>
      ['confirmed', 'baking', 'decorating', 'ready', 'out_for_delivery', 'delivered'].includes(o.status),
    ).length;

    return {
      todayRevenue,
      monthlyRevenue,
      totalOrders: orders.length,
      pendingDesignReviews,
      standardOrdersCount,
      customOrdersCount,
      todayBakedCount,
      dailyCapacity: settings.daily_kitchen_capacity,
      topFlavors,
      peakSlots,
    };
  },

  // --------------------------------------------------------------------------
  // BUSINESS SETTINGS (Capacity & Loyalty Rules)
  // --------------------------------------------------------------------------
  async getBusinessSettings(): Promise<BusinessSettings> {
    if (!isSupabaseConfigured) return loadDemoState().businessSettings;
    const { data, error } = await supabase.from('business_settings').select('*').eq('id', 1).single();
    if (error) throw new Error(error.message);
    return data as BusinessSettings;
  },

  async updateBusinessSettings(patch: Partial<BusinessSettings>): Promise<BusinessSettings> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.businessSettings = {
        ...state.businessSettings,
        ...patch,
        updated_at: new Date().toISOString(),
      };
      saveDemoState(state);
      return state.businessSettings;
    }
    const { data, error } = await supabase
      .from('business_settings')
      .update(patch)
      .eq('id', 1)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as BusinessSettings;
  },

  // --------------------------------------------------------------------------
  // CATEGORIES CRUD
  // --------------------------------------------------------------------------
  async listCategories(): Promise<Category[]> {
    if (!isSupabaseConfigured) {
      return loadDemoState().categories.sort((a, b) => a.sort_order - b.sort_order);
    }
    const { data, error } = await supabase.from('categories').select('*').order('sort_order');
    if (error) throw new Error(error.message);
    return (data ?? []) as Category[];
  },

  async upsertCategory(input: {
    id?: string;
    name_en: string;
    slug: string;
    description: string;
    parent_id: string | null;
    category_type: 'primary' | 'addon';
    sort_order: number;
    is_active: boolean;
  }): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      if (input.id) {
        state.categories = state.categories.map((c) =>
          c.id === input.id
            ? {
                ...c,
                name_en: input.name_en,
                name_i18n: { ...c.name_i18n, en: input.name_en },
                description_i18n: { ...c.description_i18n, en: input.description },
                slug: input.slug,
                parent_id: input.parent_id,
                category_type: input.category_type,
                sort_order: input.sort_order,
                is_active: input.is_active,
              }
            : c,
        );
      } else {
        state.categories.push({
          id: makeId('cat'),
          slug: input.slug,
          name_en: input.name_en,
          name_i18n: { en: input.name_en },
          description_i18n: { en: input.description },
          parent_id: input.parent_id,
          category_type: input.category_type,
          image_url: null,
          sort_order: input.sort_order,
          is_active: input.is_active,
          created_at: new Date().toISOString(),
        });
      }
      saveDemoState(state);
      return;
    }

    const payload = {
      slug: input.slug,
      name_en: input.name_en,
      name_i18n: { en: input.name_en },
      description_i18n: { en: input.description },
      parent_id: input.parent_id,
      category_type: input.category_type,
      sort_order: input.sort_order,
      is_active: input.is_active,
    };
    const { error } = input.id
      ? await supabase.from('categories').update(payload).eq('id', input.id)
      : await supabase.from('categories').insert(payload);
    if (error) throw new Error(error.message);
  },

  async deleteCategory(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.categories = state.categories.filter((c) => c.id !== id);
      saveDemoState(state);
      return;
    }
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --------------------------------------------------------------------------
  // PRODUCTS & WEIGHT VARIANTS CRUD
  // --------------------------------------------------------------------------
  async listProducts(): Promise<Product[]> {
    if (!isSupabaseConfigured) {
      return loadDemoState().products;
    }
    const { data, error } = await supabase
      .from('products')
      .select('*, variants:product_variants(*)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Product[];
  },

  async upsertProduct(input: {
    id?: string;
    name_en: string;
    slug: string;
    sku: string;
    category_id: string;
    subcategory_id: string | null;
    short_tagline: string;
    description: string;
    base_price: number;
    eggless_surcharge: number;
    lead_time_hours: number;
    same_day_eligible: boolean;
    is_customizable: boolean;
    requires_photo_upload: boolean;
    requires_design_review: boolean;
    allows_cod: boolean;
    is_featured: boolean;
    is_active: boolean;
    daily_stock_limit: number | null;
    stock_remaining: number | null;
    primary_image_url: string | null;
    variants: { id?: string; label: string; weight_grams: number | null; servings_text: string; price: number }[];
  }): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      const productId = input.id || makeId('prod');
      const mappedVariants: ProductVariant[] = input.variants.map((v, idx) => ({
        id: v.id || makeId('var'),
        product_id: productId,
        label: v.label,
        weight_grams: v.weight_grams,
        servings_text: v.servings_text,
        price: v.price,
        compare_at_price: null,
        sku_suffix: v.label.toUpperCase().replace(/\s+/g, ''),
        sort_order: idx + 1,
        is_active: true,
      }));

      if (input.id) {
        state.products = state.products.map((p) =>
          p.id === input.id
            ? {
                ...p,
                name_en: input.name_en,
                name_i18n: { ...p.name_i18n, en: input.name_en },
                slug: input.slug,
                sku: input.sku,
                category_id: input.category_id,
                subcategory_id: input.subcategory_id,
                short_tagline_i18n: { ...p.short_tagline_i18n, en: input.short_tagline },
                description_i18n: { ...p.description_i18n, en: input.description },
                base_price: input.base_price,
                eggless_surcharge: input.eggless_surcharge,
                lead_time_hours: input.lead_time_hours,
                same_day_eligible: input.same_day_eligible,
                is_customizable: input.is_customizable,
                requires_photo_upload: input.requires_photo_upload,
                requires_design_review: input.requires_design_review,
                allows_cod: input.allows_cod,
                is_featured: input.is_featured,
                is_active: input.is_active,
                daily_stock_limit: input.daily_stock_limit,
                stock_remaining: input.stock_remaining,
                primary_image_url: input.primary_image_url,
                variants: mappedVariants,
                updated_at: new Date().toISOString(),
              }
            : p,
        );
      } else {
        const nowIso = new Date().toISOString();
        state.products.unshift({
          id: productId,
          slug: input.slug,
          sku: input.sku,
          category_id: input.category_id,
          subcategory_id: input.subcategory_id,
          name_en: input.name_en,
          name_i18n: { en: input.name_en },
          short_tagline_i18n: { en: input.short_tagline },
          description_i18n: { en: input.description },
          ingredients_i18n: { en: '' },
          allergens: [],
          storage_instructions_i18n: { en: '' },
          hsn_code: null,
          gst_rate_override: null,
          base_price: input.base_price,
          compare_at_price: null,
          is_customizable: input.is_customizable,
          requires_photo_upload: input.requires_photo_upload,
          requires_design_review: input.requires_design_review,
          allows_cod: input.allows_cod,
          is_eggless_available: true,
          is_egg_available: true,
          eggless_surcharge: input.eggless_surcharge,
          lead_time_hours: input.lead_time_hours,
          same_day_eligible: input.same_day_eligible,
          daily_stock_limit: input.daily_stock_limit,
          stock_remaining: input.stock_remaining,
          is_featured: input.is_featured,
          is_hero_flavor: false,
          hero_flavor_label: null,
          hero_watermark_word: null,
          mood_tags: [],
          flavor_tags: [],
          occasion_tags: [],
          dna_layers: [],
          turntable_frames: [],
          primary_image_url: input.primary_image_url,
          gallery_urls: [],
          rating_avg: 5,
          review_count: 0,
          is_active: input.is_active,
          created_at: nowIso,
          updated_at: nowIso,
          variants: mappedVariants,
        });
      }
      saveDemoState(state);
      return;
    }

    const payload = {
      name_en: input.name_en,
      name_i18n: { en: input.name_en },
      slug: input.slug,
      sku: input.sku,
      category_id: input.category_id,
      subcategory_id: input.subcategory_id,
      short_tagline_i18n: { en: input.short_tagline },
      description_i18n: { en: input.description },
      base_price: input.base_price,
      eggless_surcharge: input.eggless_surcharge,
      lead_time_hours: input.lead_time_hours,
      same_day_eligible: input.same_day_eligible,
      is_customizable: input.is_customizable,
      requires_photo_upload: input.requires_photo_upload,
      requires_design_review: input.requires_design_review,
      allows_cod: input.allows_cod,
      is_featured: input.is_featured,
      is_active: input.is_active,
      daily_stock_limit: input.daily_stock_limit,
      stock_remaining: input.stock_remaining,
      primary_image_url: input.primary_image_url,
    };

    let productId = input.id;
    if (productId) {
      const { error } = await supabase.from('products').update(payload).eq('id', productId);
      if (error) throw new Error(error.message);
      await supabase.from('product_variants').delete().eq('product_id', productId);
    } else {
      const { data, error } = await supabase.from('products').insert(payload).select('id').single();
      if (error) throw new Error(error.message);
      productId = (data as { id: string }).id;
    }

    if (input.variants.length > 0) {
      const variantRows = input.variants.map((v, idx) => ({
        product_id: productId,
        label: v.label,
        weight_grams: v.weight_grams,
        servings_text: v.servings_text,
        price: v.price,
        sort_order: idx + 1,
        is_active: true,
      }));
      const { error: varError } = await supabase.from('product_variants').insert(variantRows);
      if (varError) throw new Error(varError.message);
    }
  },

  async deleteProduct(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.products = state.products.filter((p) => p.id !== id);
      saveDemoState(state);
      return;
    }
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async updateProductStock(id: string, stockRemaining: number, dailyLimit: number): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.products = state.products.map((p) =>
        p.id === id ? { ...p, stock_remaining: stockRemaining, daily_stock_limit: dailyLimit } : p,
      );
      saveDemoState(state);
      return;
    }
    const { error } = await supabase
      .from('products')
      .update({ stock_remaining: stockRemaining, daily_stock_limit: dailyLimit })
      .eq('id', id);
    if (error) throw new Error(error.message);
  },

  async setFeaturedProduct(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.products = state.products.map((p) => ({ ...p, is_featured: p.id === id }));
      saveDemoState(state);
      return;
    }
    await supabase.from('products').update({ is_featured: false }).neq('id', id);
    const { error } = await supabase.from('products').update({ is_featured: true }).eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --------------------------------------------------------------------------
  // HOMEPAGE BANNERS
  // --------------------------------------------------------------------------
  async listBanners(): Promise<HomepageBanner[]> {
    if (!isSupabaseConfigured) return loadDemoState().banners;
    const { data, error } = await supabase.from('homepage_banners').select('*').order('sort_order');
    if (error) throw new Error(error.message);
    return (data ?? []) as HomepageBanner[];
  },

  async upsertBanner(input: {
    id?: string;
    placement: 'hero' | 'promo_strip' | 'footer_cta';
    eyebrow: string;
    title: string;
    subtitle: string;
    cta_label: string;
    cta_href: string;
    is_active: boolean;
  }): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      if (input.id) {
        state.banners = state.banners.map((b) =>
          b.id === input.id
            ? {
                ...b,
                placement: input.placement,
                eyebrow_i18n: { ...b.eyebrow_i18n, en: input.eyebrow },
                title_i18n: { ...b.title_i18n, en: input.title },
                subtitle_i18n: { ...b.subtitle_i18n, en: input.subtitle },
                cta_label_i18n: { ...b.cta_label_i18n, en: input.cta_label },
                cta_href: input.cta_href,
                is_active: input.is_active,
              }
            : b,
        );
      } else {
        state.banners.push({
          id: makeId('ban'),
          placement: input.placement,
          eyebrow_i18n: { en: input.eyebrow },
          title_i18n: { en: input.title },
          subtitle_i18n: { en: input.subtitle },
          cta_label_i18n: { en: input.cta_label },
          cta_href: input.cta_href,
          image_url: null,
          sort_order: state.banners.length + 1,
          is_active: input.is_active,
          starts_at: null,
          ends_at: null,
        });
      }
      saveDemoState(state);
      return;
    }

    const payload = {
      placement: input.placement,
      eyebrow_i18n: { en: input.eyebrow },
      title_i18n: { en: input.title },
      subtitle_i18n: { en: input.subtitle },
      cta_label_i18n: { en: input.cta_label },
      cta_href: input.cta_href,
      is_active: input.is_active,
    };
    const { error } = input.id
      ? await supabase.from('homepage_banners').update(payload).eq('id', input.id)
      : await supabase.from('homepage_banners').insert(payload);
    if (error) throw new Error(error.message);
  },

  // --------------------------------------------------------------------------
  // ORDERS & CUSTOM CAKE DESIGN REVIEW WORKFLOW
  // --------------------------------------------------------------------------
  async listOrders(): Promise<AdminOrderView[]> {
    if (!isSupabaseConfigured) return loadDemoState().orders;
    const { data, error } = await supabase
      .from('orders')
      .select('*, items:order_items(*), profile:profiles(full_name, email, phone)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);

    return ((data ?? []) as Array<Record<string, unknown>>).map((row) => {
      const profile = row.profile as { full_name?: string; email?: string; phone?: string } | null;
      return {
        id: String(row.id),
        order_number: String(row.order_number),
        customer_name: profile?.full_name || String(row.guest_email || 'Guest Customer'),
        customer_email: profile?.email || String(row.guest_email || ''),
        customer_phone: profile?.phone || String(row.guest_phone || ''),
        status: row.status as OrderStatus,
        fulfillment_type: row.fulfillment_type as AdminOrderView['fulfillment_type'],
        delivery_pincode: (row.delivery_pincode as string | null) ?? null,
        delivery_date: String(row.delivery_date),
        delivery_slot_label: (row.delivery_slot_label as string | null) ?? null,
        subtotal: Number(row.subtotal),
        discount_amount: Number(row.discount_amount),
        delivery_fee: Number(row.delivery_fee),
        slot_surcharge: Number(row.slot_surcharge),
        total_amount: Number(row.total_amount),
        payment_method: row.payment_method as AdminOrderView['payment_method'],
        payment_status: row.payment_status as AdminOrderView['payment_status'],
        requires_design_review: Boolean(row.requires_design_review),
        design_review_status: row.design_review_status as AdminOrderView['design_review_status'],
        design_review_notes: (row.design_review_notes as string | null) ?? null,
        created_at: String(row.created_at),
        items: (row.items as AdminOrderView['items']) ?? [],
      };
    });
  },

  async reviewCustomOrder(
    orderId: string,
    decision: 'approved' | 'rejected',
    notes: string,
  ): Promise<void> {
    const nextStatus: OrderStatus = decision === 'approved' ? 'confirmed' : 'rejected';
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.orders = state.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              design_review_status: decision,
              design_review_notes: notes,
              status: nextStatus,
              payment_status: decision === 'rejected' && o.payment_status === 'captured' ? 'refunded' : o.payment_status,
            }
          : o,
      );
      saveDemoState(state);
      return;
    }

    const { error } = await supabase
      .from('orders')
      .update({
        design_review_status: decision,
        design_review_notes: notes,
        status: nextStatus,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', orderId);
    if (error) throw new Error(error.message);
  },

  async updateOrderStatus(orderId: string, nextStatus: OrderStatus): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.orders = state.orders.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o));
      saveDemoState(state);
      return;
    }
    const { error } = await supabase.from('orders').update({ status: nextStatus }).eq('id', orderId);
    if (error) throw new Error(error.message);
  },

  async initiateOrderRefund(orderId: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.orders = state.orders.map((o) =>
        o.id === orderId ? { ...o, payment_status: 'refunded', status: 'cancelled' } : o,
      );
      saveDemoState(state);
      return;
    }
    await supabase.from('orders').update({ payment_status: 'refunded', status: 'cancelled' }).eq('id', orderId);
  },

  // --------------------------------------------------------------------------
  // COUPONS & LOYALTY
  // --------------------------------------------------------------------------
  async listCoupons(): Promise<Coupon[]> {
    if (!isSupabaseConfigured) return loadDemoState().coupons;
    const { data, error } = await supabase.from('coupons').select('*').order('valid_from', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Coupon[];
  },

  async upsertCoupon(input: Omit<Coupon, 'id' | 'used_count' | 'valid_from'> & { id?: string }): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      if (input.id) {
        state.coupons = state.coupons.map((c) => (c.id === input.id ? { ...c, ...input } : c));
      } else {
        state.coupons.unshift({
          ...input,
          id: makeId('coup'),
          code: input.code.toUpperCase(),
          used_count: 0,
          valid_from: new Date().toISOString(),
        });
      }
      saveDemoState(state);
      return;
    }

    const payload = { ...input, code: input.code.toUpperCase() };
    const { error } = input.id
      ? await supabase.from('coupons').update(payload).eq('id', input.id)
      : await supabase.from('coupons').insert(payload);
    if (error) throw new Error(error.message);
  },

  async deleteCoupon(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.coupons = state.coupons.filter((c) => c.id !== id);
      saveDemoState(state);
      return;
    }
    const { error } = await supabase.from('coupons').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async listLoyaltyLedger(): Promise<LoyaltyLedgerEntry[]> {
    if (!isSupabaseConfigured) return loadDemoState().loyaltyLedger;
    const { data, error } = await supabase
      .from('loyalty_ledger')
      .select('*, profile:profiles(full_name)')
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      user_id: String(row.user_id),
      customer_name: (row.profile as { full_name?: string } | null)?.full_name ?? 'Customer',
      order_id: (row.order_id as string | null) ?? null,
      points_delta: Number(row.points_delta),
      reason: String(row.reason),
      created_at: String(row.created_at),
    }));
  },

  // --------------------------------------------------------------------------
  // CUSTOMERS, REVIEWS & SUPPORT INQUIRIES
  // --------------------------------------------------------------------------
  async listCustomers(): Promise<AdminCustomerRow[]> {
    if (!isSupabaseConfigured) return loadDemoState().customers;
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, phone, loyalty_points, created_at')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      full_name: String(row.full_name || 'Guest'),
      email: String(row.email || ''),
      phone: (row.phone as string | null) ?? null,
      loyalty_points: Number(row.loyalty_points ?? 0),
      orders_count: 0,
      total_spent: 0,
      created_at: String(row.created_at),
    }));
  },

  async listReviews(): Promise<ReviewItem[]> {
    if (!isSupabaseConfigured) return loadDemoState().reviews;
    const { data, error } = await supabase
      .from('reviews')
      .select('*, product:products(name_en)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      product_id: String(row.product_id),
      product_name: (row.product as { name_en?: string } | null)?.name_en ?? 'Cake',
      user_id: String(row.user_id),
      order_id: (row.order_id as string | null) ?? null,
      author_display_name: String(row.author_display_name),
      rating: Number(row.rating),
      comment: String(row.comment),
      is_verified_purchase: Boolean(row.is_verified_purchase),
      is_approved: Boolean(row.is_approved),
      is_featured_on_home: Boolean(row.is_featured_on_home),
      admin_reply: (row.admin_reply as string | null) ?? null,
      created_at: String(row.created_at),
    }));
  },

  async updateReviewModeration(
    id: string,
    patch: { is_approved?: boolean; is_featured_on_home?: boolean; admin_reply?: string },
  ): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.reviews = state.reviews.map((r) => (r.id === id ? { ...r, ...patch } : r));
      saveDemoState(state);
      return;
    }
    const { error } = await supabase.from('reviews').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
  },

  async deleteReview(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.reviews = state.reviews.filter((r) => r.id !== id);
      saveDemoState(state);
      return;
    }
    const { error } = await supabase.from('reviews').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async listInquiries(): Promise<SupportInquiry[]> {
    if (!isSupabaseConfigured) return loadDemoState().inquiries;
    const { data, error } = await supabase
      .from('support_inquiries')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as SupportInquiry[];
  },

  async updateInquiry(id: string, status: SupportInquiry['status'], adminNotes: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.inquiries = state.inquiries.map((inq) =>
        inq.id === id ? { ...inq, status, admin_notes: adminNotes } : inq,
      );
      saveDemoState(state);
      return;
    }
    const { error } = await supabase
      .from('support_inquiries')
      .update({ status, admin_notes: adminNotes })
      .eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --------------------------------------------------------------------------
  // STAFF ROLE ASSIGNMENT (6 RBAC ROLES)
  // --------------------------------------------------------------------------
  async listStaffMembers(): Promise<StaffMember[]> {
    if (!isSupabaseConfigured) return loadDemoState().staffMembers;
    const { data, error } = await supabase
      .from('staff_members')
      .select('*, profile:profiles(*)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as StaffMember[];
  },

  async assignStaffRole(input: {
    email: string;
    fullName: string;
    role: StaffRole;
    notes: string;
  }): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      const nowIso = new Date().toISOString();
      const existing = state.staffMembers.find(
        (s) => s.profile?.email?.toLowerCase() === input.email.toLowerCase(),
      );
      if (existing) {
        state.staffMembers = state.staffMembers.map((s) =>
          s.id === existing.id ? { ...s, role: input.role, notes: input.notes, is_active: true, updated_at: nowIso } : s,
        );
      } else {
        const uid = makeId('usr');
        state.staffMembers.push({
          id: makeId('stf'),
          user_id: uid,
          role: input.role,
          is_active: true,
          assigned_zone_ids: [],
          notes: input.notes,
          created_by: null,
          created_at: nowIso,
          updated_at: nowIso,
          profile: {
            id: uid,
            full_name: input.fullName,
            email: input.email,
            phone: null,
            avatar_url: null,
            preferred_locale: 'en',
            loyalty_points: 0,
            referral_code: null,
            referred_by: null,
            created_at: nowIso,
            updated_at: nowIso,
          },
        });
      }
      saveDemoState(state);
      return;
    }

    // In live Supabase mode, look up existing profile by email first
    const { data: profileData, error: profErr } = await supabase
      .from('profiles')
      .select('id')
      .ilike('email', input.email)
      .maybeSingle();

    if (profErr) throw new Error(profErr.message);
    if (!profileData) {
      throw new Error('No registered user found with that email. Ask the staff member to sign up first.');
    }

    const { error } = await supabase.from('staff_members').upsert(
      {
        user_id: (profileData as { id: string }).id,
        role: input.role,
        notes: input.notes,
        is_active: true,
      },
      { onConflict: 'user_id' },
    );
    if (error) throw new Error(error.message);
  },

  async updateStaffMember(id: string, patch: { role?: StaffRole; is_active?: boolean; notes?: string }): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.staffMembers = state.staffMembers.map((s) =>
        s.id === id ? { ...s, ...patch, updated_at: new Date().toISOString() } : s,
      );
      saveDemoState(state);
      return;
    }
    const { error } = await supabase.from('staff_members').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
  },
};
