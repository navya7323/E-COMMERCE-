import type { BusinessSettings, DeliverySlot, DeliveryZone } from '@/types/database';
import type { CartItem } from '@/store/useCartStore';

export interface CodEligibilityResult {
  eligible: boolean;
  reasons: string[];
}

export interface GstBreakdownResult {
  isGstApplied: boolean;
  isInterstate: boolean;
  taxableValue: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTax: number;
  grandTotal: number;
}

export interface OrderTaxLineInput {
  key: string;
  name: string;
  hsnCode?: string | null;
  quantity: number;
  lineTotal: number;
  gstRatePct?: number | null;
  isTaxInclusive?: boolean;
}

export interface OrderTaxLineResult {
  key: string;
  name: string;
  hsnCode: string;
  quantity: number;
  grossAmount: number;
  discountAllocated: number;
  taxableValue: number;
  gstRatePct: number;
  cgstRatePct: number;
  sgstRatePct: number;
  igstRatePct: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTax: number;
  linePayable: number;
}

export interface OrderTaxBreakdownResult extends GstBreakdownResult {
  subtotal: number;
  discountTotal: number;
  deliveryFee: number;
  slotSurcharge: number;
  shippingTaxableValue: number;
  shippingTax: number;
  roundOff: number;
  lines: OrderTaxLineResult[];
}

/**
 * Evaluates Cash-on-Delivery eligibility against live business_settings,
 * delivery zone rules, and cart items (custom/photo cakes blocked).
 */
export function evaluateCodEligibility(params: {
  settings: BusinessSettings;
  items: CartItem[];
  totalAmount: number;
  fulfillmentType: 'delivery' | 'pickup';
  zone: DeliveryZone | null;
}): CodEligibilityResult {
  const { settings, items, totalAmount, fulfillmentType, zone } = params;
  const reasons: string[] = [];

  if (!settings.cod_enabled) {
    reasons.push('Cash on Delivery is currently disabled by store settings.');
  }

  const hasCustomOrPhoto = items.some((i) => i.requiresDesignReview || Boolean(i.customPhotoUrl));
  if (settings.cod_blocked_for_custom && hasCustomOrPhoto) {
    reasons.push('Custom & Photo cakes require 100% online prepayment.');
  }

  if (items.some((i) => !i.allowsCod)) {
    reasons.push('One or more selected cakes require online prepayment.');
  }

  const minCod = Number(settings.cod_min_order_amount ?? 0);
  if (minCod > 0 && totalAmount < minCod) {
    reasons.push(`Cash on Delivery requires a minimum order of ₹${minCod.toLocaleString('en-IN')}.`);
  }

  if (totalAmount >= settings.cod_max_order_amount) {
    reasons.push(
      `Cash on Delivery is available only for orders strictly under ₹${settings.cod_max_order_amount.toLocaleString('en-IN')}.`,
    );
  }

  if (fulfillmentType === 'delivery' && zone && !zone.cod_supported) {
    reasons.push(`Cash on Delivery is not supported for pin code ${zone.pincode}.`);
  }

  return {
    eligible: reasons.length === 0,
    reasons,
  };
}

/**
 * Computes delivery fee and slot surcharge from business_settings, matched delivery_zone, and slot.
 */
export function calculateShippingAndSlotFees(params: {
  settings: BusinessSettings;
  fulfillmentType: 'delivery' | 'pickup';
  subtotalAfterDiscount: number;
  zone: DeliveryZone | null;
  slot: DeliverySlot | null;
}): { deliveryFee: number; slotSurcharge: number } {
  const { settings, fulfillmentType, subtotalAfterDiscount, zone, slot } = params;

  const slotSurcharge = slot ? Number(slot.surcharge) : 0;

  if (fulfillmentType === 'pickup') {
    return { deliveryFee: 0, slotSurcharge };
  }

  const freeThreshold =
    zone?.free_above !== null && zone?.free_above !== undefined
      ? Number(zone.free_above)
      : Number(settings.free_delivery_threshold);

  if (freeThreshold > 0 && subtotalAfterDiscount >= freeThreshold) {
    return { deliveryFee: 0, slotSurcharge };
  }

  const baseDeliveryFee = zone ? Number(zone.delivery_fee) : Number(settings.default_delivery_fee);
  return { deliveryFee: baseDeliveryFee, slotSurcharge };
}

/**
 * Computes GST breakdown (CGST+SGST for intra-state vs IGST for inter-state).
 * Returns zero tax whenever business_settings.is_gst_registered is false.
 */
export function calculateGstBreakdown(params: {
  settings: BusinessSettings;
  taxableBaseAmount: number;
  deliveryState: string | null;
}): GstBreakdownResult {
  const { settings, taxableBaseAmount, deliveryState } = params;

  if (!settings.is_gst_registered || settings.default_gst_rate_pct <= 0) {
    return {
      isGstApplied: false,
      isInterstate: false,
      taxableValue: round2(taxableBaseAmount),
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      totalTax: 0,
      grandTotal: round2(taxableBaseAmount),
    };
  }

  const rate = Number(settings.default_gst_rate_pct);
  const storeStateNorm = (settings.store_state || '').trim().toLowerCase();
  const destStateNorm = (deliveryState || '').trim().toLowerCase();
  const isInterstate = Boolean(storeStateNorm && destStateNorm && storeStateNorm !== destStateNorm);

  let taxableValue = taxableBaseAmount;
  let totalTax = 0;

  if (settings.prices_include_tax) {
    taxableValue = round2(taxableBaseAmount / (1 + rate / 100));
    totalTax = round2(taxableBaseAmount - taxableValue);
  } else {
    taxableValue = round2(taxableBaseAmount);
    totalTax = round2((taxableBaseAmount * rate) / 100);
  }

  const cgstAmount = isInterstate ? 0 : round2(totalTax / 2);
  const sgstAmount = isInterstate ? 0 : round2(totalTax - cgstAmount);
  const igstAmount = isInterstate ? totalTax : 0;

  const grandTotal = settings.prices_include_tax
    ? round2(taxableBaseAmount)
    : round2(taxableValue + totalTax);

  return {
    isGstApplied: true,
    isInterstate,
    taxableValue,
    cgstAmount,
    sgstAmount,
    igstAmount,
    totalTax,
    grandTotal,
  };
}

/**
 * Deterministic itemized GST engine matching SQL place_storefront_order:
 * - Allocates cart/coupon discounts proportionally across line items BEFORE tax.
 * - Supports mixed-rate carts (0, 5, 12, 18, 28%) & inclusive vs exclusive pricing.
 * - Splits intra-state (CGST + SGST) vs inter-state (IGST).
 * - Optionally calculates GST on shipping charges.
 */
export function calculateOrderTaxBreakdown(params: {
  settings: BusinessSettings;
  lines: OrderTaxLineInput[];
  discountTotal: number;
  deliveryFee: number;
  slotSurcharge: number;
  deliveryState: string | null;
}): OrderTaxBreakdownResult {
  const { settings, lines, discountTotal, deliveryFee, slotSurcharge, deliveryState } = params;
  const subtotal = round2(lines.reduce((s, l) => s + round2(l.lineTotal), 0));
  const clampedDiscount = Math.min(subtotal, Math.max(0, round2(discountTotal)));

  const storeStateNorm = (settings.store_state || '').trim().toLowerCase();
  const destStateNorm = (deliveryState || '').trim().toLowerCase();
  const isInterstate = Boolean(storeStateNorm && destStateNorm && storeStateNorm !== destStateNorm);
  const gstRegistered = Boolean(settings.is_gst_registered);

  let remainingDiscount = clampedDiscount;
  let totalTaxable = 0;
  let cgstAmount = 0;
  let sgstAmount = 0;
  let igstAmount = 0;
  let itemsPayable = 0;

  const lineResults: OrderTaxLineResult[] = lines.map((line, idx) => {
    const gross = round2(line.lineTotal);
    const isLast = idx === lines.length - 1;
    const lineDiscount = isLast
      ? remainingDiscount
      : subtotal > 0
        ? Math.min(remainingDiscount, round2((clampedDiscount * gross) / subtotal))
        : 0;
    remainingDiscount = Math.max(0, round2(remainingDiscount - lineDiscount));

    const netAfterDiscount = Math.max(0, round2(gross - lineDiscount));
    const rate = gstRegistered
      ? Number(line.gstRatePct ?? settings.default_gst_rate_pct ?? 0)
      : 0;
    const inclusive = line.isTaxInclusive ?? settings.prices_include_tax ?? true;

    let taxableValue = netAfterDiscount;
    let lineTax = 0;
    let linePayable = netAfterDiscount;

    if (gstRegistered && rate > 0 && netAfterDiscount > 0) {
      if (inclusive) {
        taxableValue = round2(netAfterDiscount / (1 + rate / 100));
        lineTax = round2(netAfterDiscount - taxableValue);
        linePayable = netAfterDiscount;
      } else {
        taxableValue = netAfterDiscount;
        lineTax = round2((netAfterDiscount * rate) / 100);
        linePayable = round2(taxableValue + lineTax);
      }
    }

    const lineCgst = isInterstate ? 0 : round2(lineTax / 2);
    const lineSgst = isInterstate ? 0 : round2(lineTax - lineCgst);
    const lineIgst = isInterstate ? lineTax : 0;

    totalTaxable = round2(totalTaxable + taxableValue);
    cgstAmount = round2(cgstAmount + lineCgst);
    sgstAmount = round2(sgstAmount + lineSgst);
    igstAmount = round2(igstAmount + lineIgst);
    itemsPayable = round2(itemsPayable + linePayable);

    return {
      key: line.key,
      name: line.name,
      hsnCode: line.hsnCode || settings.hsn_cakes || '1905',
      quantity: line.quantity,
      grossAmount: gross,
      discountAllocated: lineDiscount,
      taxableValue,
      gstRatePct: rate,
      cgstRatePct: rate > 0 && !isInterstate ? round2(rate / 2) : 0,
      sgstRatePct: rate > 0 && !isInterstate ? round2(rate / 2) : 0,
      igstRatePct: rate > 0 && isInterstate ? rate : 0,
      cgstAmount: lineCgst,
      sgstAmount: lineSgst,
      igstAmount: lineIgst,
      totalTax: lineTax,
      linePayable,
    };
  });

  const shipBase = round2(Math.max(0, deliveryFee) + Math.max(0, slotSurcharge));
  const shipRate =
    gstRegistered && settings.shipping_is_taxable && shipBase > 0
      ? Number(settings.shipping_gst_rate_pct ?? settings.default_gst_rate_pct ?? 5)
      : 0;

  let shippingTaxableValue = shipBase;
  let shippingTax = 0;
  let shippingPayable = shipBase;

  if (shipRate > 0) {
    if (settings.prices_include_tax) {
      shippingTaxableValue = round2(shipBase / (1 + shipRate / 100));
      shippingTax = round2(shipBase - shippingTaxableValue);
      shippingPayable = shipBase;
    } else {
      shippingTaxableValue = shipBase;
      shippingTax = round2((shipBase * shipRate) / 100);
      shippingPayable = round2(shippingTaxableValue + shippingTax);
    }
    const shipCgst = isInterstate ? 0 : round2(shippingTax / 2);
    const shipSgst = isInterstate ? 0 : round2(shippingTax - shipCgst);
    const shipIgst = isInterstate ? shippingTax : 0;

    cgstAmount = round2(cgstAmount + shipCgst);
    sgstAmount = round2(sgstAmount + shipSgst);
    igstAmount = round2(igstAmount + shipIgst);
  }

  totalTaxable = round2(totalTaxable + shippingTaxableValue);
  const totalTax = round2(cgstAmount + sgstAmount + igstAmount);
  const rawGrandTotal = round2(itemsPayable + shippingPayable);

  return {
    isGstApplied: totalTax > 0,
    isInterstate,
    subtotal,
    discountTotal: clampedDiscount,
    deliveryFee: round2(deliveryFee),
    slotSurcharge: round2(slotSurcharge),
    shippingTaxableValue,
    shippingTax,
    taxableValue: totalTaxable,
    cgstAmount,
    sgstAmount,
    igstAmount,
    totalTax,
    roundOff: 0,
    grandTotal: rawGrandTotal,
    lines: lineResults,
  };
}

export function cartItemsToTaxLines(items: CartItem[], settings: BusinessSettings): OrderTaxLineInput[] {
  return items.map((item) => {
    const addonsSum = item.addons.reduce((s, a) => s + a.price * a.quantity, 0);
    const unitWithDiet = item.unitPrice + (item.dietaryType === 'eggless' ? item.egglessSurcharge : 0);
    return {
      key: item.cartItemId,
      name: item.name,
      hsnCode: item.hsnCode || settings.hsn_cakes || '1905',
      quantity: item.quantity,
      lineTotal: round2((unitWithDiet + addonsSum) * item.quantity),
      gstRatePct: item.gstRatePct ?? settings.default_gst_rate_pct,
      isTaxInclusive: item.isTaxInclusive ?? settings.prices_include_tax,
    };
  });
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
