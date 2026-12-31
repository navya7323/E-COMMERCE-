import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { MapPin, Calendar, Clock, Gift, Building2, Tag, AlertCircle, ShieldCheck } from 'lucide-react';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { storefrontService } from '@/lib/storefrontService';
import {
  calculateOrderTaxBreakdown,
  calculateShippingAndSlotFees,
  cartItemsToTaxLines,
  evaluateCodEligibility,
} from '@/lib/commerceEngine';
import {
  createServerRazorpayOrder,
  getPublicRazorpayKey,
  loadRazorpayScript,
  verifyServerRazorpayPayment,
} from '@/lib/razorpay';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { getCartTotals, useCartStore } from '@/store/useCartStore';
import { useLocationStore } from '@/store/useLocationStore';
import type { BusinessSettings, DeliverySlot, DeliveryZone } from '@/types/database';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { user, profile, userRole, isLoading, isDemoMode } = useAuth();
  const isAuthenticatedUser = Boolean(user || (isDemoMode && userRole));
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);
  const { subtotal, hasCustomDesignReview } = getCartTotals(items);

  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [slots, setSlots] = useState<DeliverySlot[]>([]);

  const [fulfillmentType, setFulfillmentType] = useState<'delivery' | 'pickup'>('delivery');
  const [customerName, setCustomerName] = useState(profile?.full_name || '');
  const [customerEmail, setCustomerEmail] = useState(profile?.email || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');

  const {
    pincode: savedPin,
    city: savedCity,
    state: savedState,
    setDeliveryLocation,
  } = useLocationStore();

  const [pincode, setPincode] = useState(savedPin || '');
  const [checkingPincode, setCheckingPincode] = useState(false);
  const [activeZones, setActiveZones] = useState<DeliveryZone[]>([]);
  const [pincodeChecked, setPincodeChecked] = useState<{
    configuredZonesCount: number;
    serviceable: boolean;
    zone: DeliveryZone | null;
    invalidFormat?: boolean;
    errorMessage?: string;
    checkedValue?: string;
  } | null>(null);
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState(savedCity || '');
  const [stateName, setStateName] = useState(savedState || 'Karnataka');

  const minDate = new Date(Date.now() + (hasCustomDesignReview ? 24 : 0) * 3600 * 1000)
    .toISOString()
    .slice(0, 10);
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [deliveryDate, setDeliveryDate] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');

  const [showGiftAndGstin, setShowGiftAndGstin] = useState(false);
  const [isGift, setIsGift] = useState(false);
  const [giftMessage, setGiftMessage] = useState('');
  const [hidePriceOnSlip, setHidePriceOnSlip] = useState(false);

  const [customerGstin, setCustomerGstin] = useState('');
  const [customerCompany, setCustomerCompany] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('razorpay');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingPaymentOrder, setPendingPaymentOrder] = useState<{
    id: string;
    orderNumber: string;
  } | null>(null);

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.full_name || '');
      setCustomerEmail((prev) => prev || profile.email || '');
      setCustomerPhone((prev) => prev || profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    Promise.all([
      storefrontService.getBusinessSettings(),
      storefrontService.getDeliverySlots(),
      storefrontService.listActiveDeliveryZones(),
    ]).then(([biz, slotList, zoneRes]) => {
      setSettings(biz);
      setSlots(slotList);
      setActiveZones(zoneRes.zones);
      if (savedPin && savedPin.length === 6) {
        void runPincodeCheck(savedPin);
      }
    });
  }, []);

  async function runPincodeCheck(rawPin: string) {
    const clean = rawPin.replace(/\D/g, '').slice(0, 6);
    if (!clean) {
      setPincodeChecked(null);
      return null;
    }
    setCheckingPincode(true);
    try {
      const res = await storefrontService.checkPincode(clean);
      setPincodeChecked({ ...res, checkedValue: clean });
      if (res.activeZones.length > 0) setActiveZones(res.activeZones);
      if (res.zone) {
        setCity(res.zone.city);
        setStateName(res.zone.state);
        setDeliveryLocation({
          city: res.zone.city,
          pincode: clean,
          state: res.zone.state,
          zone: res.zone,
        });
      }
      return res;
    } finally {
      setCheckingPincode(false);
    }
  }

  async function handleCheckPincode() {
    await runPincodeCheck(pincode);
  }

  function handlePincodeChange(nextRaw: string) {
    const cleaned = nextRaw.replace(/\D/g, '').slice(0, 6);
    setPincode(cleaned);
    if (cleaned.length === 6) {
      void runPincodeCheck(cleaned);
    } else {
      setPincodeChecked(null);
    }
  }

  async function handleApplyCoupon() {
    const res = await storefrontService.validateCoupon(couponInput, subtotal);
    setCouponFeedback(res.message);
    if (res.valid) {
      setCouponDiscount(res.discount);
      setAppliedCouponCode(res.coupon?.code ?? couponInput.toUpperCase());
    } else {
      setCouponDiscount(0);
      setAppliedCouponCode(null);
    }
  }

  const selectedSlot = scheduleEnabled
    ? (slots.find((s) => s.id === selectedSlotId) ?? null)
    : null;
  const subtotalAfterDiscount = Math.max(0, subtotal - couponDiscount);

  const { deliveryFee, slotSurcharge } = settings
    ? calculateShippingAndSlotFees({
        settings,
        fulfillmentType,
        subtotalAfterDiscount,
        zone: pincodeChecked?.zone ?? null,
        slot: selectedSlot,
      })
    : { deliveryFee: 0, slotSurcharge: 0 };

  const preTaxTotal = subtotalAfterDiscount + deliveryFee + slotSurcharge;
  const gstBreakdown = settings
    ? calculateOrderTaxBreakdown({
        settings,
        lines: cartItemsToTaxLines(items, settings),
        discountTotal: couponDiscount,
        deliveryFee,
        slotSurcharge,
        deliveryState: fulfillmentType === 'pickup' ? settings.store_state : stateName || null,
      })
    : {
        isGstApplied: false,
        isInterstate: false,
        taxableValue: preTaxTotal,
        cgstAmount: 0,
        sgstAmount: 0,
        igstAmount: 0,
        totalTax: 0,
        grandTotal: preTaxTotal,
      };

  const totalAmount = gstBreakdown.grandTotal;

  const razorpayEnabled = settings ? settings.razorpay_enabled !== false : true;

  const codEval = settings
    ? evaluateCodEligibility({
        settings,
        items,
        totalAmount,
        fulfillmentType,
        zone: pincodeChecked?.zone ?? null,
      })
    : { eligible: false, reasons: [] };

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.full_name || '');
      setCustomerEmail((prev) => prev || profile.email || '');
      setCustomerPhone((prev) => prev || profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!codEval.eligible && paymentMethod === 'cod' && razorpayEnabled) {
      setPaymentMethod('razorpay');
    } else if (!razorpayEnabled && paymentMethod === 'razorpay' && codEval.eligible) {
      setPaymentMethod('cod');
    }
  }, [codEval.eligible, paymentMethod, razorpayEnabled]);

  async function openRazorpayForOrder(orderId: string, orderNumber: string, rzpKey: string) {
    const sdkLoaded = await loadRazorpayScript();
    if (!sdkLoaded || !window.Razorpay) {
      throw new Error('Could not load Razorpay Checkout SDK.');
    }

    const rzpOrder = await createServerRazorpayOrder(orderId);
    await new Promise<void>((resolve, reject) => {
      const rzp = new window.Razorpay!({
        key: rzpOrder.keyId || rzpKey,
        amount: rzpOrder.amountPaise,
        currency: rzpOrder.currency,
        name: settings?.brand_name || 'CAKETATTVA',
        description: `Order ${orderNumber}`,
        order_id: rzpOrder.razorpayOrderId,
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: customerPhone,
        },
        theme: { color: '#24140E' },
        handler: async (response) => {
          try {
            await verifyServerRazorpayPayment({
              orderId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            resolve();
          } catch (verifyErr) {
            reject(verifyErr);
          }
        },
        modal: {
          ondismiss: () =>
            reject(
              new Error(
                `Payment window closed before completion. Your order ${orderNumber} is saved — click Retry Payment below or pay from Order Tracking.`,
              ),
            ),
        },
      });
      rzp.open();
    });
  }

  async function handleRetryPendingPayment() {
    if (!pendingPaymentOrder) return;
    const rzpKey = getPublicRazorpayKey();
    if (!rzpKey) {
      setErrorMsg('Razorpay public key (VITE_RAZORPAY_KEY_ID) is not configured.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await openRazorpayForOrder(pendingPaymentOrder.id, pendingPaymentOrder.orderNumber, rzpKey);
      const completedNum = pendingPaymentOrder.orderNumber;
      setPendingPaymentOrder(null);
      clearCart();
      navigate(`/orders/${completedNum}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Payment retry failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitOrder(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (settings?.maintenance_mode) {
      setErrorMsg('Checkout is temporarily paused for scheduled maintenance. Please try again shortly.');
      return;
    }
    if (!isAuthenticatedUser) {
      setErrorMsg('Please log in or create an account before placing an order.');
      navigate('/login?redirect=/checkout', { replace: true });
      return;
    }
    if (items.length === 0) return;

    const rzpKey = getPublicRazorpayKey();
    if (paymentMethod === 'razorpay' && !razorpayEnabled) {
      setErrorMsg('Online Razorpay payments are currently disabled in Admin Business Settings.');
      return;
    }
    if (paymentMethod === 'razorpay' && isSupabaseConfigured && !rzpKey) {
      setErrorMsg(
        'Online Razorpay payments require VITE_RAZORPAY_KEY_ID to be configured. Please set it in your environment or use Cash on Delivery if eligible.',
      );
      return;
    }

    if (pendingPaymentOrder && paymentMethod === 'razorpay' && isSupabaseConfigured && rzpKey) {
      await handleRetryPendingPayment();
      return;
    }

    if (!customerName.trim() || !customerPhone.trim() || !customerEmail.trim()) {
      setErrorMsg('Please fill in your full name, phone number, and email address.');
      return;
    }

    if (paymentMethod === 'cod' && !codEval.eligible) {
      setErrorMsg(codEval.reasons[0] || 'Cash on Delivery is not eligible for this order.');
      return;
    }

    if (fulfillmentType === 'delivery') {
      const cleanPin = pincode.replace(/\D/g, '');
      if (cleanPin.length !== 6) {
        setErrorMsg('Please enter a valid 6-digit delivery pin code.');
        return;
      }

      const verified =
        pincodeChecked && pincodeChecked.checkedValue === cleanPin
          ? pincodeChecked
          : await runPincodeCheck(cleanPin);

      if (verified?.errorMessage) {
        setErrorMsg(verified.errorMessage);
        return;
      }

      if (verified && verified.configuredZonesCount > 0 && !verified.serviceable) {
        setErrorMsg(
          `Pin code ${cleanPin} is currently outside active delivery zones. Choose a serviceable Karnataka hub or select Store Pickup.`,
        );
        return;
      }

      if (!addressLine1.trim()) {
        setErrorMsg('Please enter your delivery street address.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const order = await storefrontService.placeOrder({
        userId: user?.id,
        customerName,
        customerEmail,
        customerPhone,
        fulfillmentType,
        deliveryAddress:
          fulfillmentType === 'delivery'
            ? { address_line1: addressLine1, city, state: stateName, pincode }
            : null,
        deliveryPincode: fulfillmentType === 'delivery' ? pincode || null : null,
        deliveryDate: scheduleEnabled && deliveryDate ? deliveryDate : minDate,
        deliverySlotId: selectedSlot?.id ?? null,
        deliverySlotLabel:
          selectedSlot?.label ??
          (fulfillmentType === 'pickup' ? 'Standard Store Pickup' : 'Standard Delivery Window'),
        isGift,
        giftMessage,
        hidePriceOnSlip,
        customerGstin,
        customerCompanyName: customerCompany,
        couponCode: appliedCouponCode,
        subtotal,
        discountAmount: couponDiscount,
        deliveryFee,
        slotSurcharge,
        cgstTotal: gstBreakdown.cgstAmount,
        sgstTotal: gstBreakdown.sgstAmount,
        igstTotal: gstBreakdown.igstAmount,
        totalAmount,
        paymentMethod,
        items,
      });

      const rzpKey = getPublicRazorpayKey();
      if (paymentMethod === 'razorpay' && isSupabaseConfigured && rzpKey) {
        setPendingPaymentOrder({ id: order.id, orderNumber: order.order_number });
        await openRazorpayForOrder(order.id, order.order_number, rzpKey);
        setPendingPaymentOrder(null);
      }

      clearCart();
      navigate(`/orders/${order.order_number}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not complete checkout.');
    } finally {
      setSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <StorefrontShell>
        <div className="py-24 text-center text-sm text-[var(--text-espresso-secondary)]">
          Verifying your session…
        </div>
      </StorefrontShell>
    );
  }

  if (!isAuthenticatedUser) {
    return (
      <Navigate
        to="/login?redirect=/checkout"
        state={{
          from: '/checkout',
          message:
            'Please log in or create an account to proceed to checkout. Your shopping bag is saved.',
        }}
        replace
      />
    );
  }

  if (items.length === 0) {
    return (
      <StorefrontShell>
        <div className="py-24 text-center space-y-4">
          <h1 className="display-h2">Your Bag Is Empty</h1>
          <Link to="/our-cakes" className="inline-block">
            <EditorialButton variant="solid-dark" withArrow>
              Browse Cakes
            </EditorialButton>
          </Link>
        </div>
      </StorefrontShell>
    );
  }

  return (
    <StorefrontShell>
      <section className="py-12 md:py-16 bg-[var(--bg-cream-primary)]">
        <div className="editorial-container">
          <div className="mb-8">
            <p className="eyebrow-label text-[var(--text-espresso-muted)]">Schedule &amp; Checkout</p>
            <h1 className="display-h1 mt-1">Complete Your Order</h1>
          </div>

          <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-6">
              {/* Contact Info */}
              <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-medium">1. Customer Contact &amp; Account</h2>
                  {user?.email && (
                    <span className="rounded-full bg-[var(--bg-cream-primary)] px-3 py-1 text-[11px] font-semibold text-[var(--text-espresso-secondary)]">
                      Signed in as {profile?.username ? `@${profile.username}` : user.email}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full Name *"
                    className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 text-sm"
                  />
                  <input
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Phone / WhatsApp Number *"
                    className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
                <input
                  required
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email Address (for order updates & PDF invoice) *"
                  className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>

              {/* Fulfillment Mode & Pin-Code Checker */}
              <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <h2 className="font-display text-2xl font-medium flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-[var(--accent-gold-warm)]" /> 2. Delivery &amp; Pin-Code
                  </h2>
                  <div className="inline-flex rounded-full border border-[var(--border-light-subtle)] bg-white p-1">
                    {(['delivery', 'pickup'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setFulfillmentType(mode)}
                        className={`rounded-full px-4 py-1 text-xs font-semibold capitalize ${
                          fulfillmentType === mode
                            ? 'bg-[var(--accent-cocoa-cta)] text-white'
                            : 'text-[var(--text-espresso-secondary)]'
                        }`}
                      >
                        {mode === 'delivery' ? 'Home Delivery' : 'Store Pickup (Free)'}
                      </button>
                    ))}
                  </div>
                </div>

                {fulfillmentType === 'delivery' && (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <input
                        value={pincode}
                        onChange={(e) => handlePincodeChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleCheckPincode();
                          }
                        }}
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="Enter 6-digit Pin Code (e.g., 560001)"
                        className="flex-1 rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 text-sm"
                      />
                      <button
                        type="button"
                        onClick={handleCheckPincode}
                        disabled={checkingPincode}
                        className="rounded-xl bg-[var(--accent-cocoa-cta)] text-white px-5 text-xs font-semibold uppercase disabled:opacity-60"
                      >
                        {checkingPincode ? 'Checking…' : 'Check'}
                      </button>
                    </div>

                    {activeZones.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-espresso-muted)]">
                        <span className="font-medium">Active hubs:</span>
                        {activeZones.map((z) => (
                          <button
                            key={z.id}
                            type="button"
                            onClick={() => handlePincodeChange(z.pincode)}
                            className={`rounded-full border px-2.5 py-0.5 transition ${
                              pincode === z.pincode
                                ? 'border-[var(--accent-cocoa-cta)] bg-[var(--accent-cocoa-cta)] text-white font-semibold'
                                : 'border-[var(--border-light-subtle)] bg-white hover:border-[var(--accent-gold-warm)]'
                            }`}
                          >
                            {z.city} · {z.pincode}
                          </button>
                        ))}
                      </div>
                    )}

                    {pincodeChecked && (
                      <div className="rounded-xl bg-[var(--bg-cream-primary)] px-4 py-2.5 text-xs">
                        {pincodeChecked.errorMessage ? (
                          <span className="text-[var(--accent-berry-rose)] font-semibold">
                            {pincodeChecked.errorMessage}
                          </span>
                        ) : pincodeChecked.configuredZonesCount === 0 ? (
                          <span>
                            No custom pin-code zones configured in Admin Shipping yet; applying default delivery rule.
                          </span>
                        ) : pincodeChecked.serviceable && pincodeChecked.zone ? (
                          <span className="font-semibold text-emerald-800">
                            Serviceable: {pincodeChecked.zone.city}, {pincodeChecked.zone.state} ({pincodeChecked.zone.pincode}) ·{' '}
                            {pincodeChecked.zone.free_above && subtotalAfterDiscount >= pincodeChecked.zone.free_above
                              ? 'Free Delivery Unlocked'
                              : `Delivery ₹${pincodeChecked.zone.delivery_fee}${pincodeChecked.zone.free_above ? ` (Free ≥ ₹${pincodeChecked.zone.free_above.toLocaleString('en-IN')})` : ''}`}{' '}
                            · {pincodeChecked.zone.cod_supported ? 'COD Eligible' : 'Prepaid Only'}
                          </span>
                        ) : (
                          <span className="text-[var(--accent-berry-rose)] font-semibold">
                            Pin code {pincodeChecked.checkedValue ?? pincode} is currently outside active delivery zones.
                            {activeZones.length > 0
                              ? ` Select an active city hub above or switch to Store Pickup.`
                              : ' You may select Store Pickup.'}
                          </span>
                        )}
                      </div>
                    )}

                    <input
                      required
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      placeholder="House / Flat No., Building & Street Address *"
                      className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <input
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="City *"
                        required
                        className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 text-sm"
                      />
                      <input
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        placeholder="State *"
                        required
                        className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Optional Delivery Date & Time Slot */}
              <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-medium flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-[var(--accent-gold-warm)]" /> 3. Celebration Date &amp; Time Slot{' '}
                      <span className="text-xs font-sans font-semibold uppercase tracking-[0.08em] text-[var(--text-espresso-muted)]">
                        (Optional)
                      </span>
                    </h2>
                    <p className="text-xs text-[var(--text-espresso-secondary)] mt-0.5">
                      {scheduleEnabled
                        ? 'Select your preferred celebration date and delivery window below.'
                        : 'Skipped — we will dispatch in the earliest available standard window.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !scheduleEnabled;
                      setScheduleEnabled(next);
                      if (next) {
                        if (!deliveryDate) setDeliveryDate(minDate);
                      } else {
                        setDeliveryDate('');
                        setSelectedSlotId('');
                      }
                    }}
                    className="rounded-full border border-[var(--border-light-subtle)] bg-white px-4 py-1.5 text-xs font-semibold hover:border-[var(--accent-gold-warm)] transition-colors"
                  >
                    {scheduleEnabled ? 'Use Earliest Window' : 'Schedule Date & Slot'}
                  </button>
                </div>

                {hasCustomDesignReview && (
                  <p className="text-xs text-[var(--accent-berry-rose)] flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5" /> Custom/Photo cakes require minimum 24h advance notice &amp; studio design review.
                  </p>
                )}

                {scheduleEnabled && (
                  <div className="space-y-4 pt-2 border-t border-[var(--border-light-subtle)]">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Delivery / Pickup Date (Optional)
                      </label>
                      <input
                        type="date"
                        min={minDate}
                        value={deliveryDate}
                        onChange={(e) => setDeliveryDate(e.target.value)}
                        className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {slots.map((slot) => (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() =>
                            setSelectedSlotId((prev) => (prev === slot.id ? '' : slot.id))
                          }
                          className={`text-left rounded-xl border p-3 transition-colors flex items-center justify-between ${
                            selectedSlotId === slot.id
                              ? 'border-[var(--accent-cocoa-cta)] bg-[var(--bg-espresso-deep)] text-white'
                              : 'border-[var(--border-light-subtle)] bg-white'
                          }`}
                        >
                          <span className="inline-flex items-center gap-2 text-xs font-semibold">
                            <Clock className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" />
                            {slot.label}
                          </span>
                          {slot.surcharge > 0 && (
                            <span className="text-[11px] font-semibold">+₹{slot.surcharge}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Optional Gift Mode & Corporate GSTIN */}
              <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-medium flex items-center gap-2">
                      <Gift className="h-4 w-4 text-[var(--accent-gold-warm)]" /> 4. Gift Mode &amp; B2B GSTIN{' '}
                      <span className="text-xs font-sans font-semibold uppercase tracking-[0.08em] text-[var(--text-espresso-muted)]">
                        (Optional)
                      </span>
                    </h2>
                    {!showGiftAndGstin && (
                      <p className="text-xs text-[var(--text-espresso-secondary)] mt-0.5">
                        Add a gift note, hide prices on slip, or enter a business GSTIN if needed.
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowGiftAndGstin((v) => !v)}
                    className="rounded-full border border-[var(--border-light-subtle)] bg-white px-4 py-1.5 text-xs font-semibold hover:border-[var(--accent-gold-warm)] transition-colors"
                  >
                    {showGiftAndGstin ? 'Hide Options' : 'Add Gift / GSTIN'}
                  </button>
                </div>

                {showGiftAndGstin && (
                  <div className="space-y-4 pt-2 border-t border-[var(--border-light-subtle)]">
                    <label className="flex items-center gap-2 text-xs font-medium">
                      <input type="checkbox" checked={isGift} onChange={(e) => setIsGift(e.target.checked)} />
                      This is a Gift (include printed greeting note)
                    </label>
                    {isGift && (
                      <div className="space-y-3 pl-5">
                        <textarea
                          rows={2}
                          value={giftMessage}
                          onChange={(e) => setGiftMessage(e.target.value)}
                          placeholder="Write your personalized gift card message..."
                          className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-xs"
                        />
                        <label className="flex items-center gap-2 text-xs">
                          <input
                            type="checkbox"
                            checked={hidePriceOnSlip}
                            onChange={(e) => setHidePriceOnSlip(e.target.checked)}
                          />
                          Hide prices on physical packing slip
                        </label>
                      </div>
                    )}

                    <div className="pt-3 border-t border-[var(--border-light-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold uppercase text-[var(--text-espresso-muted)] flex items-center gap-1 mb-1">
                          <Building2 className="h-3 w-3" /> Optional Customer GSTIN
                        </label>
                        <input
                          value={customerGstin}
                          onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                          placeholder="Corporate GSTIN"
                          className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs uppercase"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase text-[var(--text-espresso-muted)] mb-1">
                          Company Name
                        </label>
                        <input
                          value={customerCompany}
                          onChange={(e) => setCustomerCompany(e.target.value)}
                          placeholder="Optional Company Name"
                          className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Summary & Payment Selection */}
            <div className="lg:col-span-5 rounded-3xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 md:p-7 shadow-card-subtle space-y-5 lg:sticky lg:top-24">
              <h2 className="font-display text-2xl font-medium">Order Summary</h2>

              <div className="space-y-3 border-b border-[var(--border-light-subtle)] pb-4">
                {items.map((item) => (
                  <div key={item.cartItemId} className="flex justify-between text-xs">
                    <div>
                      <p className="font-semibold">
                        {item.name} × {item.quantity}
                      </p>
                      <p className="text-[var(--text-espresso-muted)]">
                        {item.variantLabel} · {item.dietaryType}
                      </p>
                    </div>
                    <span className="font-semibold">
                      ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>

              {/* Coupon */}
              <div className="space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
                    <input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Promo code (e.g. FIRSTSLICE)"
                      className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white pl-8 pr-3 py-2 text-xs uppercase"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="rounded-xl border border-[var(--border-light-subtle)] px-4 text-xs font-semibold hover:bg-[var(--bg-cream-primary)]"
                  >
                    Apply
                  </button>
                </div>
                {couponFeedback && (
                  <p className="text-[11px] text-[var(--text-espresso-secondary)]">{couponFeedback}</p>
                )}
              </div>

              {/* Totals & Dynamic GST Breakdown */}
              <dl className="space-y-2 text-xs border-t border-[var(--border-light-subtle)] pt-4">
                <div className="flex justify-between">
                  <dt className="text-[var(--text-espresso-secondary)]">Subtotal</dt>
                  <dd className="font-semibold">₹{subtotal.toLocaleString('en-IN')}</dd>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-[var(--accent-gold-warm)]">
                    <dt>Discount ({appliedCouponCode})</dt>
                    <dd>-₹{couponDiscount.toLocaleString('en-IN')}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-[var(--text-espresso-secondary)]">Delivery Fee</dt>
                  <dd>{deliveryFee === 0 ? 'Complimentary' : `₹${deliveryFee}`}</dd>
                </div>
                {slotSurcharge > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-[var(--text-espresso-secondary)]">Midnight Slot Surcharge</dt>
                    <dd>₹{slotSurcharge}</dd>
                  </div>
                )}
                {gstBreakdown.isGstApplied && (
                  <>
                    <div className="flex justify-between text-[var(--text-espresso-muted)]">
                      <dt>Taxable Value</dt>
                      <dd>₹{gstBreakdown.taxableValue.toLocaleString('en-IN')}</dd>
                    </div>
                    {gstBreakdown.isInterstate ? (
                      <div className="flex justify-between text-[var(--text-espresso-muted)]">
                        <dt>IGST</dt>
                        <dd>₹{gstBreakdown.igstAmount.toLocaleString('en-IN')}</dd>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between text-[var(--text-espresso-muted)]">
                          <dt>CGST</dt>
                          <dd>₹{gstBreakdown.cgstAmount.toLocaleString('en-IN')}</dd>
                        </div>
                        <div className="flex justify-between text-[var(--text-espresso-muted)]">
                          <dt>SGST</dt>
                          <dd>₹{gstBreakdown.sgstAmount.toLocaleString('en-IN')}</dd>
                        </div>
                      </>
                    )}
                  </>
                )}
                <div className="flex items-baseline justify-between text-base pt-2 border-t border-[var(--border-light-subtle)]">
                  <dt className="font-semibold">Total Payable</dt>
                  <dd className="font-display text-2xl font-semibold leading-none [font-variant-numeric:lining-nums_tabular-nums]">
                    ₹{totalAmount.toLocaleString('en-IN')}
                  </dd>
                </div>
              </dl>

              {/* Payment Method */}
              <div className="space-y-2.5 pt-2">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Payment Method
                </p>
                <label
                  className={`flex items-start gap-3 rounded-xl border bg-white p-3 text-xs transition-colors ${
                    paymentMethod === 'razorpay'
                      ? 'border-[var(--accent-cocoa-cta)]'
                      : 'border-[var(--border-light-subtle)]'
                  } ${razorpayEnabled ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}
                >
                  <input
                    type="radio"
                    name="payMethod"
                    className="mt-0.5 accent-[var(--accent-cocoa-cta)]"
                    disabled={!razorpayEnabled}
                    checked={paymentMethod === 'razorpay'}
                    onChange={() => setPaymentMethod('razorpay')}
                  />
                  <div>
                    <span className="block font-medium">
                      Razorpay Checkout (UPI, Cards, NetBanking, Wallets)
                    </span>
                    {!razorpayEnabled && (
                      <span className="block text-[11px] text-[var(--accent-berry-rose)] mt-0.5">
                        Online Razorpay payments are currently disabled by the store.
                      </span>
                    )}
                  </div>
                </label>
                <label
                  className={`flex items-start gap-3 rounded-xl border bg-white p-3 text-xs transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-[var(--accent-cocoa-cta)]'
                      : 'border-[var(--border-light-subtle)]'
                  } ${codEval.eligible ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}
                >
                  <input
                    type="radio"
                    name="payMethod"
                    className="mt-0.5 accent-[var(--accent-cocoa-cta)]"
                    disabled={!codEval.eligible}
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                  />
                  <div>
                    <span className="block font-medium">Cash on Delivery</span>
                    {!codEval.eligible && codEval.reasons[0] && (
                      <span className="block text-[11px] text-[var(--accent-berry-rose)] mt-0.5">
                        {codEval.reasons[0]}
                      </span>
                    )}
                  </div>
                </label>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-[var(--accent-berry-rose)]/40 bg-[var(--accent-berry-rose)]/10 p-3 text-xs text-[var(--accent-berry-rose)] font-medium space-y-2"
                >
                  <p>{errorMsg}</p>
                  {pendingPaymentOrder && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-[var(--text-espresso-secondary)]">
                        Order saved: <strong className="font-semibold">{pendingPaymentOrder.orderNumber}</strong>
                      </span>
                      <Link
                        to={`/orders/${pendingPaymentOrder.orderNumber}`}
                        className="rounded-full border border-[var(--border-light-subtle)] bg-white text-[var(--text-espresso-primary)] px-3.5 py-1 text-[11px] font-semibold"
                      >
                        View Order
                      </Link>
                    </div>
                  )}
                </div>
              )}

              <EditorialButton type="submit" variant="solid-dark" withArrow className="w-full" disabled={submitting}>
                {submitting
                  ? 'Processing…'
                  : pendingPaymentOrder && paymentMethod === 'razorpay'
                  ? `Retry Payment ₹${totalAmount.toLocaleString('en-IN')}`
                  : paymentMethod === 'razorpay'
                  ? `Pay ₹${totalAmount.toLocaleString('en-IN')} Online`
                  : 'Confirm COD Order'}
              </EditorialButton>
            </div>
          </form>
        </div>
      </section>
    </StorefrontShell>
  );
}
