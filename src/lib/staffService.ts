import { INITIAL_ADMIN_DEMO_STATE, type AdminDemoStoreState } from '@/data/adminPreviewSeed';
import { advanceDemoOrders, syncLiveSupabaseOrderStatuses } from '@/lib/orderLifecycle';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { OrderStatus, PaymentMethod, PaymentStatus } from '@/types/database';
import type { AdminOrderView } from '@/types/admin';

const DEMO_STORAGE_KEY = 'caketattva-admin-demo-v2';

function loadDemoState(): AdminDemoStoreState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AdminDemoStoreState;
  } catch {
    // ignore
  }
  return structuredClone(INITIAL_ADMIN_DEMO_STATE);
}

function saveDemoState(state: AdminDemoStoreState) {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
}

export interface FinancialLedgerRow {
  orderId: string;
  orderNumber: string;
  invoiceNumber: string | null;
  date: string;
  customerName: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  subtotal: number;
  discount: number;
  deliveryAndSlotFee: number;
  taxCgst: number;
  taxSgst: number;
  taxIgst: number;
  totalAmount: number;
}

export interface DeliveryRunItem extends AdminOrderView {
  addressText: string;
  isGift: boolean;
  hidePriceOnSlip: boolean;
}

function mapDbStatusToStaffStatus(raw: unknown): OrderStatus {
  const val = String(raw || 'confirmed');
  if (val === 'ready_for_dispatch') return 'ready';
  if (val === 'refunded') return 'cancelled';
  return val as OrderStatus;
}

function mapStaffStatusToDbStatus(status: OrderStatus): string {
  return status === 'ready' ? 'ready_for_dispatch' : status;
}

function mapDbPaymentStatus(raw: unknown): PaymentStatus {
  const val = String(raw || 'pending');
  if (val === 'paid') return 'captured';
  return val as PaymentStatus;
}

function mapDbOrderItems(rawItems: unknown): AdminOrderView['items'] {
  if (!Array.isArray(rawItems)) return [];
  return (rawItems as Array<Record<string, unknown>>).map((item) => ({
    id: String(item.id),
    product_id: (item.product_id as string | null) ?? null,
    product_name: String(item.product_name_snapshot ?? item.product_name ?? 'Artisanal Cake'),
    variant_label: (item.variant_label_snapshot ?? item.variant_label ?? null) as string | null,
    dietary_type: String(item.variant_label_snapshot || '').toLowerCase().includes('egg') && !String(item.variant_label_snapshot || '').toLowerCase().includes('eggless')
      ? 'egg'
      : ((item.dietary_type as 'egg' | 'eggless') ?? 'eggless'),
    quantity: Number(item.quantity ?? 1),
    unit_price: Number(item.unit_price_snapshot ?? item.unit_price ?? 0),
    eggless_surcharge: Number(item.eggless_surcharge ?? 0),
    addons_total: Number(item.addons_total ?? 0),
    inscription_text: (item.cake_inscription ?? item.inscription_text ?? null) as string | null,
    custom_photo_url: (item.custom_photo_url as string | null) ?? null,
    custom_builder_spec: (item.custom_builder_spec as Record<string, unknown> | null) ?? null,
    line_total: Number(item.line_total ?? 0),
  }));
}

function mapDbOrderRow(row: Record<string, unknown>): AdminOrderView {
  const shipping = (row.shipping_address_snapshot ?? row.delivery_address_snapshot) as Record<string, unknown> | null;
  const orderStatus = mapDbStatusToStaffStatus(row.order_status ?? row.status);
  const fulfillmentRaw = String(row.fulfillment_type ?? 'home_delivery');
  const fulfillmentType: AdminOrderView['fulfillment_type'] =
    fulfillmentRaw === 'store_pickup' || fulfillmentRaw === 'pickup' ? 'pickup' : 'delivery';
  const pincode = (row.delivery_pincode as string | null) ?? (shipping?.pincode ? String(shipping.pincode) : null);

  return {
    id: String(row.id),
    order_number: String(row.order_number),
    customer_name: String(row.customer_name || row.guest_email || 'Guest'),
    customer_email: String(row.customer_email || row.guest_email || ''),
    customer_phone: String(row.customer_phone || row.guest_phone || ''),
    status: orderStatus,
    fulfillment_type: fulfillmentType,
    delivery_pincode: pincode,
    delivery_date: String(row.delivery_date),
    delivery_slot_label: (row.delivery_slot_snapshot ?? row.delivery_slot_label ?? null) as string | null,
    subtotal: Number(row.subtotal ?? 0),
    discount_amount: Number(row.discount_total ?? row.discount_amount ?? 0),
    delivery_fee: Number(row.delivery_fee ?? 0),
    slot_surcharge: Number(row.slot_surcharge ?? 0),
    total_amount: Number(row.grand_total ?? row.total_amount ?? 0),
    payment_method: (row.payment_method as PaymentMethod) ?? 'razorpay',
    payment_status: mapDbPaymentStatus(row.payment_status),
    requires_design_review: Boolean(row.requires_design_review ?? orderStatus === 'pending_design_review'),
    design_review_status:
      (row.design_review_status as AdminOrderView['design_review_status']) ??
      (orderStatus === 'pending_design_review' ? 'pending' : 'not_required'),
    design_review_notes: (row.admin_notes ?? row.design_review_notes ?? null) as string | null,
    created_at: String(row.created_at),
    items: mapDbOrderItems(row.items),
  };
}

export const staffService = {
  // --------------------------------------------------------------------------
  // ORDER MANAGER (KITCHEN LEAD)
  // --------------------------------------------------------------------------
  async listKitchenQueue(): Promise<AdminOrderView[]> {
    const kitchenStatuses: OrderStatus[] = [
      'confirmed',
      'baking',
      'decorating',
      'ready',
      'pending_design_review',
    ];

    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      if (advanceDemoOrders(state.orders, true)) saveDemoState(state);
      return state.orders.filter((o) => kitchenStatuses.includes(o.status));
    }

    await syncLiveSupabaseOrderStatuses();
    const dbStatuses = kitchenStatuses.map(mapStaffStatusToDbStatus);
    const { data, error } = await supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .in('order_status', dbStatuses)
      .order('delivery_date', { ascending: true });
    if (error) throw new Error(error.message);

    return ((data ?? []) as Array<Record<string, unknown>>).map(mapDbOrderRow);
  },

  async updateKitchenStatus(orderId: string, nextStatus: OrderStatus): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.orders = state.orders.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o));
      saveDemoState(state);
      return;
    }
    const { error } = await supabase
      .from('orders')
      .update({ order_status: mapStaffStatusToDbStatus(nextStatus) })
      .eq('id', orderId);
    if (error) throw new Error(error.message);
  },

  // --------------------------------------------------------------------------
  // DELIVERY STAFF RUN-SHEET
  // --------------------------------------------------------------------------
  async listAssignedDeliveries(): Promise<DeliveryRunItem[]> {
    const runStatuses: OrderStatus[] = ['ready', 'out_for_delivery', 'delivered'];

    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      if (advanceDemoOrders(state.orders, true)) saveDemoState(state);
      return state.orders
        .filter((o) => runStatuses.includes(o.status) || o.status === 'confirmed' || o.status === 'baking')
        .map((o) => ({
          ...o,
          addressText:
            o.fulfillment_type === 'pickup'
              ? 'Store Pickup Counter'
              : `Doorstep Delivery${o.delivery_pincode ? ` · Pin ${o.delivery_pincode}` : ''}`,
          isGift: false,
          hidePriceOnSlip: false,
        }));
    }

    await syncLiveSupabaseOrderStatuses();
    const { data, error } = await supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .in('order_status', ['confirmed', 'baking', 'decorating', 'ready_for_dispatch', 'out_for_delivery', 'delivered'])
      .order('delivery_date', { ascending: true });
    if (error) throw new Error(error.message);

    return ((data ?? []) as Array<Record<string, unknown>>).map((row) => {
      const base = mapDbOrderRow(row);
      const addr = (row.shipping_address_snapshot ?? row.delivery_address_snapshot) as Record<string, unknown> | null;
      const addressText =
        base.fulfillment_type === 'pickup'
          ? 'Store Pickup'
          : addr
          ? [addr.address_line1, addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')
          : 'Address on file';

      return {
        ...base,
        addressText,
        isGift: Boolean(row.is_gift),
        hidePriceOnSlip: Boolean(row.hide_price_on_slip ?? row.is_gift),
      };
    });
  },

  async updateDeliveryStatus(
    orderId: string,
    nextStatus: 'out_for_delivery' | 'delivered',
    markCodCollected: boolean,
    deliveryNotes?: string,
  ): Promise<void> {
    if (!isSupabaseConfigured) {
      const state = loadDemoState();
      state.orders = state.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: nextStatus,
              payment_status:
                markCodCollected && o.payment_method === 'cod' ? 'cod_collected' : o.payment_status,
            }
          : o,
      );
      saveDemoState(state);
      return;
    }

    const patch: Record<string, unknown> = { order_status: nextStatus };
    if (markCodCollected) patch.payment_status = 'paid';
    if (deliveryNotes !== undefined) patch.delivery_notes = deliveryNotes.trim() || null;
    if (nextStatus === 'delivered') patch.delivered_at = new Date().toISOString();
    const { error } = await supabase.from('orders').update(patch).eq('id', orderId);
    if (error) throw new Error(error.message);
  },

  // --------------------------------------------------------------------------
  // ACCOUNTANT (READ-ONLY FINANCIAL & GST LEDGER)
  // --------------------------------------------------------------------------
  async listFinancialLedger(): Promise<FinancialLedgerRow[]> {
    if (!isSupabaseConfigured) {
      return loadDemoState().orders.map((o) => ({
        orderId: o.id,
        orderNumber: o.order_number,
        invoiceNumber: null,
        date: o.created_at.slice(0, 10),
        customerName: o.customer_name,
        paymentMethod: o.payment_method,
        paymentStatus: o.payment_status,
        orderStatus: o.status,
        subtotal: o.subtotal,
        discount: o.discount_amount,
        deliveryAndSlotFee: o.delivery_fee + o.slot_surcharge,
        taxCgst: 0,
        taxSgst: 0,
        taxIgst: 0,
        totalAmount: o.total_amount,
      }));
    }

    const { data, error } = await supabase
      .from('orders')
      .select(
        'id, order_number, invoice_number_snapshot, created_at, customer_name, order_status, payment_method, payment_status, subtotal, discount_total, delivery_fee, slot_surcharge, cgst_total, sgst_total, igst_total, grand_total, refunded_amount, invoice:invoices(invoice_number)',
      )
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    return ((data ?? []) as Array<Record<string, unknown>>).map((row) => {
      const inv = row.invoice as { invoice_number?: string } | { invoice_number?: string }[] | null;
      const invNum =
        (row.invoice_number_snapshot as string | null) ??
        (Array.isArray(inv) ? inv[0]?.invoice_number ?? null : inv?.invoice_number ?? null);

      return {
        orderId: String(row.id),
        orderNumber: String(row.order_number),
        invoiceNumber: invNum,
        date: String(row.created_at).slice(0, 10),
        customerName: String(row.customer_name || 'Guest'),
        paymentMethod: (row.payment_method as PaymentMethod) ?? 'razorpay',
        paymentStatus: mapDbPaymentStatus(row.payment_status),
        orderStatus: mapDbStatusToStaffStatus(row.order_status ?? row.status),
        subtotal: Number(row.subtotal ?? 0),
        discount: Number(row.discount_total ?? row.discount_amount ?? 0),
        deliveryAndSlotFee: Number(row.delivery_fee ?? 0) + Number(row.slot_surcharge ?? 0),
        taxCgst: Number(row.cgst_total ?? row.tax_cgst ?? 0),
        taxSgst: Number(row.sgst_total ?? row.tax_sgst ?? 0),
        taxIgst: Number(row.igst_total ?? row.tax_igst ?? 0),
        totalAmount: Number(row.grand_total ?? row.total_amount ?? 0),
      };
    });
  },
};
