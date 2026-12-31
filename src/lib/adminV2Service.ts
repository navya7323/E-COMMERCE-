import { INITIAL_ADMIN_V2_DEMO, type AdminV2DemoState } from '@/data/adminV2DemoSeed';
import { advanceDemoOrders, syncLiveSupabaseOrderStatuses } from '@/lib/orderLifecycle';
import {
  resolveProductGallery,
  resolveProductPrimaryImage,
  resolveVariantImage,
} from '@/lib/productMedia';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  AdminActivityLogItem,
  AdminBannerSection,
  AdminBrand,
  AdminBusinessConfig,
  AdminCategory,
  AdminCouponRow,
  AdminDeliverySlot,
  AdminGstRate,
  AdminInventoryLog,
  AdminNotificationItem,
  AdminOrderSnapshot,
  AdminPaymentTransaction,
  AdminProductFull,
  AdminProductVariant,
  AdminRefundRow,
  AdminShippingZone,
  AdminStaffUserRow,
  AdminSubcategory,
  AdminSupplier,
  AdminSupportInquiry,
  AdminWebhookEventRow,
} from '@/types/adminV2';
import type { ReviewItem } from '@/types/admin';
import type { StaffPermissionKey, StaffTaskItem } from '@/lib/staffPermissions';
import type { StaffRole } from '@/types/database';

const DEMO_V2_KEY = 'caketattva-admin-v2-demo-v2';

function readDemo(): AdminV2DemoState {
  try {
    const raw = localStorage.getItem(DEMO_V2_KEY);
    if (raw) return JSON.parse(raw) as AdminV2DemoState;
  } catch {
    // ignore
  }
  localStorage.setItem(DEMO_V2_KEY, JSON.stringify(INITIAL_ADMIN_V2_DEMO));
  return structuredClone(INITIAL_ADMIN_V2_DEMO);
}

function writeDemo(state: AdminV2DemoState, logEntry?: Omit<AdminActivityLogItem, 'id' | 'created_at'>) {
  if (logEntry) {
    state.activityLogs.unshift({
      ...logEntry,
      id: `al-${Date.now()}`,
      created_at: new Date().toISOString(),
    });
  }
  localStorage.setItem(DEMO_V2_KEY, JSON.stringify(state));
}

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const adminV2Service = {
  // --------------------------------------------------------------------------
  // DASHBOARD, NOTIFICATIONS & LOGS
  // --------------------------------------------------------------------------
  async listNotifications(): Promise<AdminNotificationItem[]> {
    if (!isSupabaseConfigured) return readDemo().notifications;
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminNotificationItem[];
  },

  async markNotificationRead(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.notifications = s.notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n));
      writeDemo(s);
      return;
    }
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  },

  async listActivityLogs(): Promise<AdminActivityLogItem[]> {
    if (!isSupabaseConfigured) return readDemo().activityLogs;
    const { data, error } = await supabase
      .from('activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminActivityLogItem[];
  },

  // --------------------------------------------------------------------------
  // BRANDS / COLLECTIONS
  // --------------------------------------------------------------------------
  async listBrands(): Promise<AdminBrand[]> {
    if (!isSupabaseConfigured) return readDemo().brands;
    const { data, error } = await supabase.from('brands').select('*').order('display_order');
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminBrand[];
  },

  async upsertBrand(input: Omit<AdminBrand, 'id'> & { id?: string }): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      if (input.id) {
        s.brands = s.brands.map((b) => (b.id === input.id ? { ...b, ...input, id: b.id } : b));
      } else {
        s.brands.push({ ...input, id: uid('br') });
      }
      writeDemo(s, { actor_id: 'u-admin', actor_role: 'super_admin', action: input.id ? 'UPDATE' : 'INSERT', entity_type: 'brands', entity_id: input.id ?? null, old_data: null, new_data: { name: input.name } });
      return;
    }
    const { id, ...payload } = input;
    const { error } = id
      ? await supabase.from('brands').update(payload).eq('id', id)
      : await supabase.from('brands').insert(payload);
    if (error) throw new Error(error.message);
  },

  async deleteBrand(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.brands = s.brands.filter((b) => b.id !== id);
      writeDemo(s);
      return;
    }
    const { error } = await supabase.from('brands').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --------------------------------------------------------------------------
  // CATEGORIES & SUBCATEGORIES
  // --------------------------------------------------------------------------
  async listCategories(): Promise<AdminCategory[]> {
    if (!isSupabaseConfigured) return readDemo().categories;
    const { data, error } = await supabase.from('categories').select('*').order('display_order');
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminCategory[];
  },

  async upsertCategory(input: Omit<AdminCategory, 'id'> & { id?: string }): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      if (input.id) {
        s.categories = s.categories.map((c) => (c.id === input.id ? { ...c, ...input, id: c.id } : c));
      } else {
        s.categories.push({ ...input, id: uid('cat') });
      }
      writeDemo(s, { actor_id: 'u-admin', actor_role: 'product_manager', action: input.id ? 'UPDATE' : 'INSERT', entity_type: 'categories', entity_id: input.id ?? null, old_data: null, new_data: { name: input.name } });
      return;
    }
    const { id, ...payload } = input;
    const { error } = id
      ? await supabase.from('categories').update(payload).eq('id', id)
      : await supabase.from('categories').insert(payload);
    if (error) throw new Error(error.message);
  },

  async deleteCategory(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.categories = s.categories.filter((c) => c.id !== id);
      writeDemo(s);
      return;
    }
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async listSubcategories(): Promise<AdminSubcategory[]> {
    if (!isSupabaseConfigured) return readDemo().subcategories;
    const { data, error } = await supabase.from('subcategories').select('*').order('display_order');
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminSubcategory[];
  },

  async upsertSubcategory(input: Omit<AdminSubcategory, 'id'> & { id?: string }): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      if (input.id) {
        s.subcategories = s.subcategories.map((sub) => (sub.id === input.id ? { ...sub, ...input, id: sub.id } : sub));
      } else {
        s.subcategories.push({ ...input, id: uid('sub') });
      }
      writeDemo(s);
      return;
    }
    const { id, ...payload } = input;
    const { error } = id
      ? await supabase.from('subcategories').update(payload).eq('id', id)
      : await supabase.from('subcategories').insert(payload);
    if (error) throw new Error(error.message);
  },

  // --------------------------------------------------------------------------
  // SUPPLIERS & INVENTORY LOGS
  // --------------------------------------------------------------------------
  async listSuppliers(): Promise<AdminSupplier[]> {
    if (!isSupabaseConfigured) return readDemo().suppliers;
    const { data, error } = await supabase.from('suppliers').select('*').order('name');
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminSupplier[];
  },

  async upsertSupplier(input: Omit<AdminSupplier, 'id'> & { id?: string }): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      if (input.id) {
        s.suppliers = s.suppliers.map((sup) => (sup.id === input.id ? { ...sup, ...input, id: sup.id } : sup));
      } else {
        s.suppliers.push({ ...input, id: uid('sup') });
      }
      writeDemo(s, { actor_id: 'u-admin', actor_role: 'product_manager', action: input.id ? 'UPDATE' : 'INSERT', entity_type: 'suppliers', entity_id: input.id ?? null, old_data: null, new_data: { name: input.name } });
      return;
    }
    const { id, ...payload } = input;
    const { error } = id
      ? await supabase.from('suppliers').update(payload).eq('id', id)
      : await supabase.from('suppliers').insert(payload);
    if (error) throw new Error(error.message);
  },

  async deleteSupplier(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.suppliers = s.suppliers.filter((sup) => sup.id !== id);
      writeDemo(s);
      return;
    }
    const { error } = await supabase.from('suppliers').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async listInventoryLogs(): Promise<AdminInventoryLog[]> {
    if (!isSupabaseConfigured) return readDemo().inventoryLogs;
    const { data, error } = await supabase
      .from('inventory_logs')
      .select('*, variant:product_variants(sku), supplier:suppliers(name)')
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      variant_id: String(row.variant_id),
      variant_sku: (row.variant as { sku?: string } | null)?.sku,
      supplier_id: (row.supplier_id as string | null) ?? null,
      supplier_name: (row.supplier as { name?: string } | null)?.name,
      change_qty: Number(row.change_qty),
      reason: String(row.reason),
      performed_by: (row.performed_by as string | null) ?? null,
      created_at: String(row.created_at),
    }));
  },

  async logStockAdjustment(input: {
    variantId: string;
    supplierId: string | null;
    changeQty: number;
    reason: string;
  }): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      let matchedSku = '';
      s.products = s.products.map((p) => ({
        ...p,
        variants: p.variants.map((v) => {
          if (v.id === input.variantId) {
            matchedSku = v.sku;
            return { ...v, stock_quantity: Math.max(0, v.stock_quantity + input.changeQty) };
          }
          return v;
        }),
      }));
      const supName = s.suppliers.find((sp) => sp.id === input.supplierId)?.name;
      s.inventoryLogs.unshift({
        id: uid('il'),
        variant_id: input.variantId,
        variant_sku: matchedSku,
        supplier_id: input.supplierId,
        supplier_name: supName,
        change_qty: input.changeQty,
        reason: input.reason,
        performed_by: 'Admin',
        created_at: new Date().toISOString(),
      });
      writeDemo(s);
      return;
    }

    const { data: currVar } = await supabase
      .from('product_variants')
      .select('stock_quantity')
      .eq('id', input.variantId)
      .single();

    const nextQty = Math.max(0, Number((currVar as { stock_quantity?: number } | null)?.stock_quantity ?? 0) + input.changeQty);
    await supabase.from('product_variants').update({ stock_quantity: nextQty }).eq('id', input.variantId);
    await supabase.from('inventory_logs').insert({
      variant_id: input.variantId,
      supplier_id: input.supplierId,
      change_qty: input.changeQty,
      reason: input.reason,
    });
  },

  // --------------------------------------------------------------------------
  // PRODUCTS, MULTI-IMAGES & VARIANTS
  // --------------------------------------------------------------------------
  async uploadProductImage(file: File): Promise<string> {
    if (!isSupabaseConfigured) {
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image'));
        reader.readAsDataURL(file);
      });
    }
    const ext = file.name.split('.').pop() || 'webp';
    const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from('product-media').upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from('product-media').getPublicUrl(path);
    return data.publicUrl;
  },

  async listProducts(): Promise<AdminProductFull[]> {
    const hydrate = (rows: AdminProductFull[]): AdminProductFull[] =>
      rows.map((p) => {
        const gallery = resolveProductGallery(
          p.slug,
          (p.images ?? []).map((img) => img.image_url).filter(Boolean),
        );
        const images =
          p.images && p.images.length > 0
            ? p.images
            : gallery.map((url, idx) => ({
                id: `media-${p.id}-${idx}`,
                product_id: p.id,
                image_url: url,
                alt_text: p.name,
                display_order: idx,
                is_primary: idx === 0,
              }));
        const primaryUrl =
          images.find((i) => i.is_primary)?.image_url ??
          resolveProductPrimaryImage(p.slug, images[0]?.image_url ?? null);

        return {
          ...p,
          images,
          variants: (p.variants ?? []).map((v) => ({
            ...v,
            image_url: resolveVariantImage(p.slug, v.sku, v.image_url, primaryUrl),
          })),
        };
      });

    if (!isSupabaseConfigured) return hydrate(readDemo().products);
    const { data, error } = await supabase
      .from('products')
      .select('*, images:product_images(*), variants:product_variants(*)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return hydrate((data ?? []) as AdminProductFull[]);
  },

  async upsertProduct(input: Omit<AdminProductFull, 'id'> & { id?: string }): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      const prodId = input.id || uid('prod');
      const normalized: AdminProductFull = {
        ...input,
        id: prodId,
        images: input.images.map((img, i) => ({ ...img, id: img.id || uid('img'), product_id: prodId, display_order: i })),
        variants: input.variants.map((v) => ({ ...v, id: v.id || uid('pv'), product_id: prodId })),
      };
      if (input.id) {
        s.products = s.products.map((p) => (p.id === input.id ? normalized : p));
      } else {
        s.products.unshift(normalized);
      }
      writeDemo(s, { actor_id: 'u-admin', actor_role: 'product_manager', action: input.id ? 'UPDATE' : 'INSERT', entity_type: 'products', entity_id: prodId, old_data: null, new_data: { name: input.name, base_price: input.base_price } });
      return;
    }

    const { id, images, variants, ...prodPayload } = input;
    const { gst_rate: _gstRate, is_tax_inclusive: _taxIncl, ...legacyProdPayload } = prodPayload;
    let prodId = id;
    if (prodId) {
      let { error } = await supabase.from('products').update(prodPayload).eq('id', prodId);
      if (error && (error.message.includes('gst_rate') || error.message.includes('is_tax_inclusive'))) {
        error = (await supabase.from('products').update(legacyProdPayload).eq('id', prodId)).error;
      }
      if (error) throw new Error(error.message);
      await supabase.from('product_images').delete().eq('product_id', prodId);
      await supabase.from('product_variants').delete().eq('product_id', prodId);
    } else {
      let ins = await supabase.from('products').insert(prodPayload).select('id').single();
      if (ins.error && (ins.error.message.includes('gst_rate') || ins.error.message.includes('is_tax_inclusive'))) {
        ins = await supabase.from('products').insert(legacyProdPayload).select('id').single();
      }
      if (ins.error) throw new Error(ins.error.message);
      prodId = (ins.data as { id: string }).id;
    }

    if (images.length > 0) {
      await supabase.from('product_images').insert(
        images.map((img, idx) => ({
          product_id: prodId,
          image_url: img.image_url,
          alt_text: img.alt_text,
          display_order: idx,
          is_primary: img.is_primary,
        })),
      );
    }

    if (variants.length > 0) {
      const baseVariantRows = variants.map((v: AdminProductVariant) => ({
        product_id: prodId,
        sku: v.sku,
        weight_label: v.weight_label,
        dietary_type: v.dietary_type,
        flavor_option: v.flavor_option,
        color_finish: v.color_finish,
        mrp: v.mrp,
        selling_price: v.selling_price,
        stock_quantity: v.stock_quantity,
        daily_baking_limit: v.daily_baking_limit,
        low_stock_threshold: v.low_stock_threshold,
        image_url: v.image_url ?? null,
        is_active: v.is_active,
      }));
      const { error: varErr } = await supabase.from('product_variants').insert(baseVariantRows);
      if (varErr && varErr.message.includes('image_url')) {
        await supabase.from('product_variants').insert(
          baseVariantRows.map(({ image_url: _omit, ...rest }) => rest),
        );
      } else if (varErr) {
        throw new Error(varErr.message);
      }
    }
  },

  async deleteProduct(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.products = s.products.filter((p) => p.id !== id);
      writeDemo(s, { actor_id: 'u-admin', actor_role: 'product_manager', action: 'DELETE', entity_type: 'products', entity_id: id, old_data: null, new_data: null });
      return;
    }
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async toggleProductActive(id: string, isActive: boolean): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.products = s.products.map((p) => (p.id === id ? { ...p, is_active: isActive } : p));
      writeDemo(s, {
        actor_id: 'u-pm',
        actor_role: 'product_manager',
        action: 'PRODUCT_AVAILABILITY',
        entity_type: 'products',
        entity_id: id,
        old_data: { is_active: !isActive },
        new_data: { is_active: isActive },
      });
      return;
    }
    const { error } = await supabase.from('products').update({ is_active: isActive }).eq('id', id);
    if (error) throw new Error(error.message);
  },

  async updateVariantDailyLimit(variantId: string, dailyLimit: number): Promise<void> {
    const clean = Math.max(0, Math.round(dailyLimit));
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.products = s.products.map((p) => ({
        ...p,
        variants: p.variants.map((v) =>
          v.id === variantId ? { ...v, daily_baking_limit: clean } : v,
        ),
      }));
      writeDemo(s, {
        actor_id: 'u-pm',
        actor_role: 'product_manager',
        action: 'DAILY_LIMIT_UPDATED',
        entity_type: 'product_variants',
        entity_id: variantId,
        old_data: null,
        new_data: { daily_baking_limit: clean },
      });
      return;
    }
    const { error } = await supabase
      .from('product_variants')
      .update({ daily_baking_limit: clean })
      .eq('id', variantId);
    if (error) throw new Error(error.message);
  },

  // --------------------------------------------------------------------------
  // GST RATES, SHIPPING ZONES, DELIVERY SLOTS & BUSINESS SETTINGS
  // --------------------------------------------------------------------------
  async listGstRates(): Promise<AdminGstRate[]> {
    if (!isSupabaseConfigured) return readDemo().gstRates;
    const { data, error } = await supabase.from('gst_rates').select('*').order('hsn_code');
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminGstRate[];
  },

  async upsertGstRate(input: Omit<AdminGstRate, 'id'> & { id?: string }): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      if (input.id) {
        s.gstRates = s.gstRates.map((g) => (g.id === input.id ? { ...g, ...input, id: g.id } : g));
      } else {
        s.gstRates.push({ ...input, id: uid('gst') });
      }
      writeDemo(s, { actor_id: 'u-admin', actor_role: 'super_admin', action: input.id ? 'UPDATE' : 'INSERT', entity_type: 'gst_rates', entity_id: input.id ?? null, old_data: null, new_data: { slab_name: input.slab_name } });
      return;
    }
    const { id, ...payload } = input;
    const { error } = id
      ? await supabase.from('gst_rates').update(payload).eq('id', id)
      : await supabase.from('gst_rates').insert(payload);
    if (error) throw new Error(error.message);
  },

  async deleteGstRate(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.gstRates = s.gstRates.filter((g) => g.id !== id);
      writeDemo(s);
      return;
    }
    const { error } = await supabase.from('gst_rates').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async listShippingZones(): Promise<AdminShippingZone[]> {
    if (!isSupabaseConfigured) return readDemo().shippingZones;
    const { data, error } = await supabase.from('shipping_zones').select('*').order('pincode');
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminShippingZone[];
  },

  async upsertShippingZone(input: Omit<AdminShippingZone, 'id'> & { id?: string }): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      if (input.id) {
        s.shippingZones = s.shippingZones.map((z) => (z.id === input.id ? { ...z, ...input, id: z.id } : z));
      } else {
        s.shippingZones.push({ ...input, id: uid('sz') });
      }
      writeDemo(s, { actor_id: 'u-admin', actor_role: 'store_manager', action: input.id ? 'UPDATE' : 'INSERT', entity_type: 'shipping_zones', entity_id: input.id ?? null, old_data: null, new_data: { pincode: input.pincode } });
      return;
    }
    const { id, ...payload } = input;
    const { error } = id
      ? await supabase.from('shipping_zones').update(payload).eq('id', id)
      : await supabase.from('shipping_zones').insert(payload);
    if (error) {
      if (error.message.includes('state') && 'state' in payload) {
        const { state: _ignored, ...legacyPayload } = payload;
        const retry = id
          ? await supabase.from('shipping_zones').update(legacyPayload).eq('id', id)
          : await supabase.from('shipping_zones').insert(legacyPayload);
        if (retry.error) throw new Error(retry.error.message);
        return;
      }
      throw new Error(error.message);
    }
  },

  async deleteShippingZone(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.shippingZones = s.shippingZones.filter((z) => z.id !== id);
      writeDemo(s);
      return;
    }
    const { error } = await supabase.from('shipping_zones').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async listDeliverySlots(): Promise<AdminDeliverySlot[]> {
    if (!isSupabaseConfigured) return readDemo().deliverySlots;
    const { data, error } = await supabase.from('delivery_slots').select('*').order('start_time');
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminDeliverySlot[];
  },

  async upsertDeliverySlot(input: Omit<AdminDeliverySlot, 'id'> & { id?: string }): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      if (input.id) {
        s.deliverySlots = s.deliverySlots.map((sl) => (sl.id === input.id ? { ...sl, ...input, id: sl.id } : sl));
      } else {
        s.deliverySlots.push({ ...input, id: uid('ds') });
      }
      writeDemo(s);
      return;
    }
    const { id, ...payload } = input;
    const { error } = id
      ? await supabase.from('delivery_slots').update(payload).eq('id', id)
      : await supabase.from('delivery_slots').insert(payload);
    if (error) throw new Error(error.message);
  },

  async getBusinessSettings(): Promise<AdminBusinessConfig> {
    if (!isSupabaseConfigured) return readDemo().businessSettings;
    const { data, error } = await supabase.from('business_settings').select('*').eq('id', 1).single();
    if (error) throw new Error(error.message);
    return data as AdminBusinessConfig;
  },

  async updateBusinessSettings(patch: Partial<AdminBusinessConfig>): Promise<AdminBusinessConfig> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.businessSettings = { ...s.businessSettings, ...patch };
      writeDemo(s, { actor_id: 'u-admin', actor_role: 'super_admin', action: 'UPDATE', entity_type: 'business_settings', entity_id: '1', old_data: null, new_data: patch as Record<string, unknown> });
      return s.businessSettings;
    }
    const { data, error } = await supabase
      .from('business_settings')
      .update(patch)
      .eq('id', 1)
      .select('*')
      .single();
    if (error) {
      // Fallback for databases where migration 006 columns are not yet applied
      const corePatch = {
        store_name: patch.store_name,
        tagline: patch.tagline,
        legal_business_name: patch.legal_business_name,
        gstin: patch.gstin,
        fssai_number: patch.fssai_number,
        business_state: patch.business_state,
        business_state_code: patch.business_state_code,
        address: patch.address,
        support_email: patch.support_email,
        support_phone: patch.support_phone,
        whatsapp_number: patch.whatsapp_number,
        invoice_prefix: patch.invoice_prefix,
        cod_max_order_amount: patch.cod_max_order_amount,
        allow_guest_checkout: patch.allow_guest_checkout,
        maintenance_mode: patch.maintenance_mode,
      };
      const retry = await supabase
        .from('business_settings')
        .update(corePatch)
        .eq('id', 1)
        .select('*')
        .single();
      if (retry.error) throw new Error(retry.error.message);
      return retry.data as AdminBusinessConfig;
    }
    return data as AdminBusinessConfig;
  },

  // --------------------------------------------------------------------------
  // ORDERS, INVOICES, COUPONS, BANNERS, CUSTOMERS, REVIEWS, STAFF
  // --------------------------------------------------------------------------
  async listOrders(): Promise<AdminOrderSnapshot[]> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      if (advanceDemoOrders(s.orders, false)) {
        writeDemo(s);
      }
      return s.orders;
    }
    await syncLiveSupabaseOrderStatuses();
    const { data, error } = await supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminOrderSnapshot[];
  },

  async updateOrder(
    orderId: string,
    patch: Partial<
      Pick<
        AdminOrderSnapshot,
        'order_status' | 'payment_status' | 'admin_notes' | 'shipping_carrier' | 'tracking_id' | 'tracking_url' | 'shipping_status'
      >
    >,
  ): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.orders = s.orders.map((o) => (o.id === orderId ? { ...o, ...patch } : o));
      writeDemo(s, { actor_id: 'u-admin', actor_role: 'order_manager', action: 'UPDATE', entity_type: 'orders', entity_id: orderId, old_data: null, new_data: patch as Record<string, unknown> });
      return;
    }
    const { error } = await supabase.from('orders').update(patch).eq('id', orderId);
    if (error) throw new Error(error.message);
  },

  async listPayments(): Promise<AdminPaymentTransaction[]> {
    if (!isSupabaseConfigured) {
      return readDemo().orders.map((o) => ({
        id: `pay-${o.id}`,
        order_id: o.id,
        order_number: o.order_number,
        customer_name: o.customer_name,
        customer_email: o.customer_email,
        provider: o.payment_method,
        razorpay_order_id: o.razorpay_order_id ?? null,
        razorpay_payment_id: o.razorpay_payment_id ?? null,
        amount: Number(o.grand_total),
        amount_paise: Math.round(Number(o.grand_total) * 100),
        refunded_amount: Number(o.refunded_amount ?? 0),
        currency: 'INR',
        method: o.payment_method === 'cod' ? 'cod' : 'upi',
        status: o.payment_status,
        verified_at: o.payment_status === 'paid' ? o.created_at : null,
        created_at: o.created_at,
      }));
    }
    const { data, error } = await supabase
      .from('payments')
      .select('*, order:orders(order_number, customer_name, customer_email)')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) {
      return [];
    }
    return ((data ?? []) as Array<Record<string, unknown>>).map((row) => {
      const ord = row.order as { order_number?: string; customer_name?: string; customer_email?: string } | null;
      return {
        id: String(row.id),
        order_id: String(row.order_id),
        order_number: ord?.order_number,
        customer_name: ord?.customer_name,
        customer_email: ord?.customer_email,
        user_id: (row.user_id as string | null) ?? null,
        provider: String(row.provider || 'razorpay'),
        razorpay_order_id: (row.razorpay_order_id as string | null) ?? null,
        razorpay_payment_id: (row.razorpay_payment_id as string | null) ?? null,
        amount: Number(row.amount ?? 0),
        amount_paise: Number(row.amount_paise ?? 0),
        refunded_amount: Number(row.refunded_amount ?? 0),
        currency: String(row.currency || 'INR'),
        method: (row.method as string | null) ?? null,
        status: String(row.status || 'created'),
        error_code: (row.error_code as string | null) ?? null,
        error_description: (row.error_description as string | null) ?? null,
        failure_reason: (row.failure_reason as string | null) ?? null,
        verified_at: (row.verified_at as string | null) ?? null,
        created_at: String(row.created_at),
        updated_at: (row.updated_at as string | undefined) ?? undefined,
      };
    });
  },

  async listRefunds(orderId?: string): Promise<AdminRefundRow[]> {
    if (!isSupabaseConfigured) return [];
    let q = supabase.from('refunds').select('*').order('created_at', { ascending: false }).limit(100);
    if (orderId) q = q.eq('order_id', orderId);
    const { data, error } = await q;
    if (error) return [];
    return (data ?? []) as AdminRefundRow[];
  },

  async listWebhookEvents(): Promise<AdminWebhookEventRow[]> {
    if (!isSupabaseConfigured) return [];
    const { data, error } = await supabase
      .from('webhook_events')
      .select('id, provider, event_id, event_type, razorpay_order_id, razorpay_payment_id, processed, processing_error, received_at, processed_at')
      .order('received_at', { ascending: false })
      .limit(100);
    if (error) return [];
    return (data ?? []) as AdminWebhookEventRow[];
  },

  async listCoupons(): Promise<AdminCouponRow[]> {
    if (!isSupabaseConfigured) return readDemo().coupons;
    const { data, error } = await supabase.from('coupons').select('*').order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminCouponRow[];
  },

  async upsertCoupon(input: Omit<AdminCouponRow, 'id' | 'used_count' | 'valid_from'> & { id?: string }): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      if (input.id) {
        s.coupons = s.coupons.map((c) => (c.id === input.id ? { ...c, ...input } : c));
      } else {
        s.coupons.unshift({ ...input, id: uid('cp'), used_count: 0, valid_from: new Date().toISOString() });
      }
      writeDemo(s);
      return;
    }
    const { id, ...payload } = input;
    const { error } = id
      ? await supabase.from('coupons').update(payload).eq('id', id)
      : await supabase.from('coupons').insert(payload);
    if (error) throw new Error(error.message);
  },

  async deleteCoupon(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.coupons = s.coupons.filter((c) => c.id !== id);
      writeDemo(s);
      return;
    }
    await supabase.from('coupons').delete().eq('id', id);
  },

  async listBanners(): Promise<AdminBannerSection[]> {
    if (!isSupabaseConfigured) return readDemo().banners;
    const { data, error } = await supabase.from('banners_and_sections').select('*').order('display_order');
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminBannerSection[];
  },

  async upsertBanner(input: Omit<AdminBannerSection, 'id'> & { id?: string }): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      if (input.id) {
        s.banners = s.banners.map((b) => (b.id === input.id ? { ...b, ...input, id: b.id } : b));
      } else {
        s.banners.push({ ...input, id: uid('bn') });
      }
      writeDemo(s);
      return;
    }
    const { id, ...payload } = input;
    const { error } = id
      ? await supabase.from('banners_and_sections').update(payload).eq('id', id)
      : await supabase.from('banners_and_sections').insert(payload);
    if (error) throw new Error(error.message);
  },

  async deleteBanner(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.banners = s.banners.filter((b) => b.id !== id);
      writeDemo(s);
      return;
    }
    await supabase.from('banners_and_sections').delete().eq('id', id);
  },

  async listReviews(): Promise<ReviewItem[]> {
    if (!isSupabaseConfigured) return readDemo().reviews;
    const { data, error } = await supabase
      .from('product_reviews')
      .select('*, product:products(name), profile:profiles(full_name)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      product_id: String(row.product_id),
      product_name: (row.product as { name?: string } | null)?.name ?? 'Cake',
      user_id: String(row.user_id),
      order_id: (row.order_id as string | null) ?? null,
      author_display_name: (row.profile as { full_name?: string } | null)?.full_name ?? 'Customer',
      rating: Number(row.rating),
      comment: String(row.review_text),
      is_verified_purchase: Boolean(row.order_id),
      is_approved: Boolean(row.is_approved),
      is_featured_on_home: false,
      admin_reply: (row.admin_reply as string | null) ?? null,
      created_at: String(row.created_at),
    }));
  },

  async updateReview(id: string, patch: { is_approved?: boolean; admin_reply?: string }): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.reviews = s.reviews.map((r) => (r.id === id ? { ...r, ...patch } : r));
      writeDemo(s);
      return;
    }
    await supabase.from('product_reviews').update(patch).eq('id', id);
  },

  async listAllUsers(): Promise<AdminStaffUserRow[]> {
    if (!isSupabaseConfigured) return readDemo().users;
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, username, email, phone, address, role, is_active, loyalty_points, created_at')
      .order('created_at', { ascending: false });
    if (error) {
      // Graceful fallback if username/address columns are not yet applied in remote DB
      const { data: fallbackData, error: fallbackErr } = await supabase
        .from('profiles')
        .select('id, full_name, email, phone, role, is_active, loyalty_points, created_at')
        .order('created_at', { ascending: false });
      if (fallbackErr) throw new Error(fallbackErr.message);
      return (fallbackData ?? []) as AdminStaffUserRow[];
    }
    return (data ?? []) as AdminStaffUserRow[];
  },

  async updateUserRoleAndStatus(
    userId: string,
    patch: { role?: StaffRole | 'customer'; is_active?: boolean },
  ): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.users = s.users.map((u) => (u.id === userId ? { ...u, ...patch } : u));
      writeDemo(s, { actor_id: 'u-admin', actor_role: 'super_admin', action: 'UPDATE', entity_type: 'profiles', entity_id: userId, old_data: null, new_data: patch as Record<string, unknown> });
      return;
    }
    const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
    if (error) throw new Error(error.message);
  },

  async createStaffAccount(input: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    role: StaffRole;
    permissionOverrides?: Partial<Record<StaffPermissionKey, boolean>>;
  }): Promise<{ userId: string }> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      const id = uid('u-staff');
      s.users.unshift({
        id,
        full_name: input.fullName.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone?.trim() || null,
        role: input.role,
        is_active: true,
        loyalty_points: 0,
        created_at: new Date().toISOString(),
      });
      if (input.permissionOverrides) {
        s.staffPermissionOverrides = {
          ...(s.staffPermissionOverrides ?? {}),
          [id]: input.permissionOverrides,
        };
      }
      writeDemo(s, {
        actor_id: 'u-admin',
        actor_role: 'super_admin',
        action: 'STAFF_CREATED',
        entity_type: 'profiles',
        entity_id: id,
        old_data: null,
        new_data: { email: input.email, role: input.role },
      });
      return { userId: id };
    }

    const { data, error } = await supabase.functions.invoke('create-staff-user', {
      body: input,
    });
    if (error) throw new Error(error.message);
    if (data && typeof data === 'object' && 'error' in data && data.error) {
      throw new Error(String(data.error));
    }
    const uidRes = (data as { userId?: string } | null)?.userId || '';
    return { userId: uidRes };
  },

  async getStaffPermissionOverrides(
    userId: string,
  ): Promise<Partial<Record<StaffPermissionKey, boolean>>> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      return (s.staffPermissionOverrides ?? {})[userId] ?? {};
    }
    const { data, error } = await supabase
      .from('staff_permissions')
      .select('permission_key, is_allowed, can_read, can_write')
      .eq('user_id', userId);
    if (error) return {};
    const out: Partial<Record<StaffPermissionKey, boolean>> = {};
    for (const row of (data ?? []) as Array<Record<string, unknown>>) {
      const key = String(row.permission_key) as StaffPermissionKey;
      out[key] =
        row.is_allowed !== undefined ? Boolean(row.is_allowed) : Boolean(row.can_read || row.can_write);
    }
    return out;
  },

  async saveStaffPermissionOverrides(
    userId: string,
    role: StaffRole,
    overrides: Partial<Record<StaffPermissionKey, boolean>>,
  ): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.staffPermissionOverrides = {
        ...(s.staffPermissionOverrides ?? {}),
        [userId]: overrides,
      };
      writeDemo(s, {
        actor_id: 'u-admin',
        actor_role: 'super_admin',
        action: 'PERMISSIONS_UPDATED',
        entity_type: 'staff_permissions',
        entity_id: userId,
        old_data: null,
        new_data: overrides as Record<string, unknown>,
      });
      return;
    }

    const rows = Object.entries(overrides).map(([permissionKey, isAllowed]) => ({
      user_id: userId,
      role,
      permission_key: permissionKey,
      can_read: Boolean(isAllowed),
      can_write: Boolean(isAllowed),
      can_delete: false,
      is_allowed: Boolean(isAllowed),
    }));
    await supabase.from('staff_permissions').delete().eq('user_id', userId);
    if (rows.length > 0) {
      const { error } = await supabase.from('staff_permissions').insert(rows);
      if (error) throw new Error(error.message);
    }
  },

  async listStaffTasks(): Promise<StaffTaskItem[]> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      return s.staffTasks ?? INITIAL_ADMIN_V2_DEMO.staffTasks;
    }
    const { data, error } = await supabase
      .from('staff_tasks')
      .select('*, assignee:profiles!staff_tasks_assigned_to_fkey(full_name)')
      .order('created_at', { ascending: false });
    if (error) return [];
    return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      title: String(row.title),
      description: (row.description as string | null) ?? null,
      assigned_to: String(row.assigned_to),
      assigned_to_name: (row.assignee as { full_name?: string } | null)?.full_name ?? null,
      assigned_by: (row.assigned_by as string | null) ?? null,
      order_id: (row.order_id as string | null) ?? null,
      priority: (row.priority as StaffTaskItem['priority']) ?? 'medium',
      status: (row.status as StaffTaskItem['status']) ?? 'pending',
      due_at: (row.due_at as string | null) ?? null,
      completed_at: (row.completed_at as string | null) ?? null,
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
    }));
  },

  async createStaffTask(input: {
    title: string;
    description?: string;
    assigned_to: string;
    assigned_to_name?: string;
    order_id?: string | null;
    priority: StaffTaskItem['priority'];
    due_at?: string | null;
  }): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      const tasks = s.staffTasks ?? [...INITIAL_ADMIN_V2_DEMO.staffTasks];
      const nowIso = new Date().toISOString();
      tasks.unshift({
        id: uid('tsk'),
        title: input.title.trim(),
        description: input.description?.trim() || null,
        assigned_to: input.assigned_to,
        assigned_to_name: input.assigned_to_name || null,
        assigned_by: 'u-admin',
        order_id: input.order_id || null,
        priority: input.priority,
        status: 'pending',
        due_at: input.due_at || null,
        completed_at: null,
        created_at: nowIso,
        updated_at: nowIso,
      });
      s.staffTasks = tasks;
      writeDemo(s, {
        actor_id: 'u-admin',
        actor_role: 'super_admin',
        action: 'STAFF_TASK_CREATED',
        entity_type: 'staff_tasks',
        entity_id: tasks[0]!.id,
        old_data: null,
        new_data: { title: input.title, assigned_to: input.assigned_to },
      });
      return;
    }

    const { data: userRes } = await supabase.auth.getUser();
    const { error } = await supabase.from('staff_tasks').insert({
      title: input.title.trim(),
      description: input.description?.trim() || null,
      assigned_to: input.assigned_to,
      assigned_by: userRes.user?.id ?? null,
      order_id: input.order_id || null,
      priority: input.priority,
      due_at: input.due_at || null,
    });
    if (error) throw new Error(error.message);
  },

  async updateStaffTaskStatus(
    taskId: string,
    status: StaffTaskItem['status'],
  ): Promise<void> {
    const completedAt = status === 'completed' ? new Date().toISOString() : null;
    if (!isSupabaseConfigured) {
      const s = readDemo();
      const tasks = s.staffTasks ?? [...INITIAL_ADMIN_V2_DEMO.staffTasks];
      s.staffTasks = tasks.map((t) =>
        t.id === taskId ? { ...t, status, completed_at: completedAt, updated_at: new Date().toISOString() } : t,
      );
      writeDemo(s, {
        actor_id: 'u-admin',
        actor_role: 'super_admin',
        action: 'STAFF_TASK_UPDATED',
        entity_type: 'staff_tasks',
        entity_id: taskId,
        old_data: null,
        new_data: { status },
      });
      return;
    }
    const { error } = await supabase
      .from('staff_tasks')
      .update({ status, completed_at: completedAt })
      .eq('id', taskId);
    if (error) throw new Error(error.message);
  },

  async assignOrderToStaff(
    orderId: string,
    assignment: { assigned_delivery_staff_id?: string | null; assigned_order_manager_id?: string | null },
  ): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      s.orders = s.orders.map((o) =>
        o.id === orderId ? { ...o, ...assignment } : o,
      );
      writeDemo(s, {
        actor_id: 'u-admin',
        actor_role: 'store_manager',
        action: 'ORDER_ASSIGNED_DELIVERY',
        entity_type: 'orders',
        entity_id: orderId,
        old_data: null,
        new_data: assignment as Record<string, unknown>,
      });
      return;
    }
    const { error } = await supabase.from('orders').update(assignment).eq('id', orderId);
    if (error) throw new Error(error.message);
  },

  // --------------------------------------------------------------------------
  // CUSTOMER ENQUIRIES
  // --------------------------------------------------------------------------
  async listSupportInquiries(): Promise<AdminSupportInquiry[]> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      return s.supportInquiries ?? INITIAL_ADMIN_V2_DEMO.supportInquiries ?? [];
    }
    const { data, error } = await supabase
      .from('support_inquiries')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return [];
    return (data ?? []) as AdminSupportInquiry[];
  },

  async updateSupportInquiry(
    id: string,
    patch: { status?: AdminSupportInquiry['status']; admin_notes?: string | null },
  ): Promise<void> {
    if (!isSupabaseConfigured) {
      const s = readDemo();
      const list = s.supportInquiries ?? [...(INITIAL_ADMIN_V2_DEMO.supportInquiries ?? [])];
      s.supportInquiries = list.map((item) =>
        item.id === id ? { ...item, ...patch, updated_at: new Date().toISOString() } : item,
      );
      writeDemo(s, {
        actor_id: 'u-admin',
        actor_role: 'super_admin',
        action: 'UPDATE',
        entity_type: 'support_inquiries',
        entity_id: id,
        old_data: null,
        new_data: patch as Record<string, unknown>,
      });
      return;
    }
    const { error } = await supabase.from('support_inquiries').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
  },
};
