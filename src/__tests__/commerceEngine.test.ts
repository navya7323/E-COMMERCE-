import { describe, expect, it } from 'vitest';
import {
  calculateGstBreakdown,
  calculateOrderTaxBreakdown,
  calculateShippingAndSlotFees,
  evaluateCodEligibility,
} from '@/lib/commerceEngine';
import { computeAutoAdvancedStage } from '@/lib/orderLifecycle';
import { buildSequentialInvoiceNumber } from '@/lib/invoiceGenerator';
import { INITIAL_ADMIN_DEMO_STATE } from '@/data/adminPreviewSeed';
import type { CartItem } from '@/store/useCartStore';
import type { DeliverySlot, DeliveryZone } from '@/types/database';

const baseSettings = INITIAL_ADMIN_DEMO_STATE.businessSettings;

const standardItem: CartItem = {
  cartItemId: 'item-1',
  productId: 'prod-choc-truffle',
  slug: 'belgian-chocolate-truffle',
  name: 'Chocolate Truffle',
  imageUrl: null,
  variantId: 'var-1',
  variantLabel: '500g',
  dietaryType: 'eggless',
  unitPrice: 1299,
  egglessSurcharge: 0,
  quantity: 1,
  requiresDesignReview: false,
  allowsCod: true,
  addons: [],
};

const customPhotoItem: CartItem = {
  ...standardItem,
  cartItemId: 'item-2',
  productId: 'prod-photo-cake',
  requiresDesignReview: true,
  allowsCod: false,
  customPhotoUrl: 'https://example.com/photo.jpg',
};

const sampleZone: DeliveryZone = {
  id: 'z-1',
  zone_name: 'Central Zone',
  city: 'Udupi',
  state: 'Karnataka',
  pincode: '576101',
  delivery_fee: 79,
  free_above: null,
  same_day_supported: true,
  cod_supported: true,
  estimated_minutes: 60,
  is_active: true,
};

const midnightSlot: DeliverySlot = {
  id: 'slot-5',
  label: 'Midnight 11:00 PM – 12:00 AM',
  start_time: '23:00',
  end_time: '23:59',
  is_midnight_slot: true,
  surcharge: 199,
  max_orders: 8,
  cutoff_hours_before: 4,
  is_active: true,
};

describe('Conditional COD Eligibility Engine', () => {
  it('allows COD for standard orders strictly under ₹2,000 in COD-supported zones', () => {
    const res = evaluateCodEligibility({
      settings: baseSettings,
      items: [standardItem],
      totalAmount: 1999,
      fulfillmentType: 'delivery',
      zone: sampleZone,
    });
    expect(res.eligible).toBe(true);
    expect(res.reasons).toHaveLength(0);
  });

  it('blocks COD when order reaches ₹2,000 threshold', () => {
    const res = evaluateCodEligibility({
      settings: baseSettings,
      items: [standardItem],
      totalAmount: 2000,
      fulfillmentType: 'delivery',
      zone: sampleZone,
    });
    expect(res.eligible).toBe(false);
    expect(res.reasons[0]).toContain('2,000');
  });

  it('blocks COD for custom / photo cakes even if under ₹2,000', () => {
    const res = evaluateCodEligibility({
      settings: baseSettings,
      items: [customPhotoItem],
      totalAmount: 1599,
      fulfillmentType: 'delivery',
      zone: sampleZone,
    });
    expect(res.eligible).toBe(false);
  });

  it('blocks COD when delivery zone disables COD', () => {
    const res = evaluateCodEligibility({
      settings: baseSettings,
      items: [standardItem],
      totalAmount: 1299,
      fulfillmentType: 'delivery',
      zone: { ...sampleZone, cod_supported: false },
    });
    expect(res.eligible).toBe(false);
  });
});

describe('Shipping & Slot Surcharge Engine', () => {
  it('charges ₹0 delivery fee for Store Pickup while keeping midnight surcharge if selected', () => {
    const res = calculateShippingAndSlotFees({
      settings: baseSettings,
      fulfillmentType: 'pickup',
      subtotalAfterDiscount: 1299,
      zone: sampleZone,
      slot: midnightSlot,
    });
    expect(res.deliveryFee).toBe(0);
    expect(res.slotSurcharge).toBe(199);
  });

  it('unlocks complimentary delivery when subtotal meets free_delivery_threshold', () => {
    const res = calculateShippingAndSlotFees({
      settings: baseSettings,
      fulfillmentType: 'delivery',
      subtotalAfterDiscount: 1499,
      zone: sampleZone,
      slot: null,
    });
    expect(res.deliveryFee).toBe(0);
  });

  it('applies zone delivery fee when subtotal is below free threshold', () => {
    const res = calculateShippingAndSlotFees({
      settings: baseSettings,
      fulfillmentType: 'delivery',
      subtotalAfterDiscount: 999,
      zone: sampleZone,
      slot: null,
    });
    expect(res.deliveryFee).toBe(79);
  });
});

describe('GST Tax Breakdown Engine', () => {
  it('applies zero GST when is_gst_registered is false', () => {
    const res = calculateGstBreakdown({
      settings: { ...baseSettings, is_gst_registered: false, default_gst_rate_pct: 5 },
      taxableBaseAmount: 1050,
      deliveryState: 'Karnataka',
    });
    expect(res.isGstApplied).toBe(false);
    expect(res.cgstAmount).toBe(0);
    expect(res.sgstAmount).toBe(0);
    expect(res.igstAmount).toBe(0);
  });

  it('splits GST evenly into CGST + SGST for intra-state orders (inclusive tax)', () => {
    const res = calculateGstBreakdown({
      settings: {
        ...baseSettings,
        is_gst_registered: true,
        store_state: 'Karnataka',
        default_gst_rate_pct: 5,
        prices_include_tax: true,
      },
      taxableBaseAmount: 1050,
      deliveryState: 'Karnataka',
    });
    expect(res.isGstApplied).toBe(true);
    expect(res.isInterstate).toBe(false);
    expect(res.taxableValue).toBe(1000);
    expect(res.cgstAmount).toBe(25);
    expect(res.sgstAmount).toBe(25);
    expect(res.igstAmount).toBe(0);
    expect(res.grandTotal).toBe(1050);
  });

  it('charges IGST for inter-state orders (exclusive tax)', () => {
    const res = calculateGstBreakdown({
      settings: {
        ...baseSettings,
        is_gst_registered: true,
        store_state: 'Karnataka',
        default_gst_rate_pct: 18,
        prices_include_tax: false,
      },
      taxableBaseAmount: 1000,
      deliveryState: 'Maharashtra',
    });
    expect(res.isInterstate).toBe(true);
    expect(res.cgstAmount).toBe(0);
    expect(res.sgstAmount).toBe(0);
    expect(res.igstAmount).toBe(180);
    expect(res.grandTotal).toBe(1180);
  });
});

describe('Automatic Order Lifecycle Progression (5 min/stage, 25 min completion)', () => {
  const placedAt = Date.parse('2026-12-04T10:00:00Z');
  const placedIso = new Date(placedAt).toISOString();

  it('advances one stage every 5 minutes and finishes delivered at 25 minutes', () => {
    const at2Min = computeAutoAdvancedStage('confirmed', placedIso, placedAt + 2 * 60 * 1000);
    expect(at2Min.nextStatus).toBe('confirmed');
    expect(at2Min.changed).toBe(false);
    expect(at2Min.nextStageLabel).toBe('Baking');

    const at5Min = computeAutoAdvancedStage('confirmed', placedIso, placedAt + 5 * 60 * 1000);
    expect(at5Min.nextStatus).toBe('baking');
    expect(at5Min.changed).toBe(true);
    expect(at5Min.nextStageLabel).toBe('Decorating');

    const at10Min = computeAutoAdvancedStage('confirmed', placedIso, placedAt + 10 * 60 * 1000);
    expect(at10Min.nextStatus).toBe('decorating');

    const at15Min = computeAutoAdvancedStage('confirmed', placedIso, placedAt + 15 * 60 * 1000);
    expect(at15Min.nextStatus).toBe('ready_for_dispatch');

    const at20Min = computeAutoAdvancedStage('confirmed', placedIso, placedAt + 20 * 60 * 1000);
    expect(at20Min.nextStatus).toBe('out_for_delivery');

    const at25Min = computeAutoAdvancedStage('confirmed', placedIso, placedAt + 25 * 60 * 1000);
    expect(at25Min.nextStatus).toBe('delivered');
    expect(at25Min.nextStageLabel).toBeNull();
  });

  it('keeps delivered, cancelled, and pending_payment orders unchanged', () => {
    expect(computeAutoAdvancedStage('delivered', placedIso, placedAt + 60 * 60 * 1000).changed).toBe(false);
    expect(computeAutoAdvancedStage('cancelled', placedIso, placedAt + 60 * 60 * 1000).changed).toBe(false);
    expect(computeAutoAdvancedStage('pending_payment', placedIso, placedAt + 60 * 60 * 1000).changed).toBe(false);
  });

  it('formats sequential invoice numbers with prefix and financial year', () => {
    expect(buildSequentialInvoiceNumber(baseSettings, 7)).toBe('CT/2026-27/0007');
  });
});

describe('Itemized Multi-Slab GST Engine (Proportional Discount & Shipping GST)', () => {
  it('allocates discount proportionally before GST across 5% cake and 18% chocolate items (exclusive)', () => {
    const res = calculateOrderTaxBreakdown({
      settings: {
        ...baseSettings,
        is_gst_registered: true,
        store_state: 'Karnataka',
        prices_include_tax: false,
        shipping_is_taxable: true,
        shipping_gst_rate_pct: 5,
      },
      lines: [
        { key: 'cake', name: 'Truffle Cake', hsnCode: '1905', quantity: 1, lineTotal: 1000, gstRatePct: 5, isTaxInclusive: false },
        { key: 'choc', name: 'Praline Box', hsnCode: '1806', quantity: 1, lineTotal: 1000, gstRatePct: 18, isTaxInclusive: false },
      ],
      discountTotal: 200,
      deliveryFee: 100,
      slotSurcharge: 0,
      deliveryState: 'Karnataka',
    });

    // Cake net = 900 -> 5% = 45; Chocolate net = 900 -> 18% = 162; Shipping = 100 -> 5% = 5; Total Tax = 212
    expect(res.isInterstate).toBe(false);
    expect(res.totalTax).toBe(212);
    expect(res.cgstAmount).toBe(106);
    expect(res.sgstAmount).toBe(106);
    expect(res.igstAmount).toBe(0);
    expect(res.grandTotal).toBe(2112);
  });

  it('computes IGST for inter-state inclusive carts with zero double taxation', () => {
    const res = calculateOrderTaxBreakdown({
      settings: {
        ...baseSettings,
        is_gst_registered: true,
        store_state: 'Karnataka',
        prices_include_tax: true,
        shipping_is_taxable: false,
      },
      lines: [
        { key: 'cake', name: 'Cake', hsnCode: '1905', quantity: 1, lineTotal: 1050, gstRatePct: 5, isTaxInclusive: true },
      ],
      discountTotal: 0,
      deliveryFee: 49,
      slotSurcharge: 0,
      deliveryState: 'Maharashtra',
    });

    expect(res.isInterstate).toBe(true);
    expect(res.igstAmount).toBe(50);
    expect(res.cgstAmount).toBe(0);
    expect(res.sgstAmount).toBe(0);
    expect(res.grandTotal).toBe(1099);
  });
});
