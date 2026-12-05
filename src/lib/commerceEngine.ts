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
    taxableValue = taxableBaseAmount / (1 + rate / 100);
    totalTax = taxableBaseAmount - taxableValue;
  } else {
    taxableValue = taxableBaseAmount;
    totalTax = (taxableBaseAmount * rate) / 100;
  }

  taxableValue = round2(taxableValue);
  totalTax = round2(totalTax);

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

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
