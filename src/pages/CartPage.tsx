import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Sparkles, Tag, Trash2 } from 'lucide-react';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { getCartTotals, useCartStore } from '@/store/useCartStore';
import { storefrontService } from '@/lib/storefrontService';
import { resolveI18n } from '@/i18n';
import { useTranslations } from '@/store/useLocaleStore';
import { useAuth } from '@/context/AuthContext';
import type { Coupon, ProductAddon } from '@/types/database';

export function CartPage() {
  const { locale } = useTranslations();
  const { user, userRole, isDemoMode } = useAuth();
  const isAuthenticatedUser = Boolean(user || (isDemoMode && userRole));
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const addItem = useCartStore((s) => s.addItem);

  const [freeThreshold, setFreeThreshold] = useState(1499);
  const [addons, setAddons] = useState<ProductAddon[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      storefrontService.getBusinessSettings(),
      storefrontService.getAddons(),
      storefrontService.listPublicCoupons(),
    ]).then(([biz, addonList, couponList]) => {
      setFreeThreshold(biz.free_delivery_threshold);
      setAddons(addonList.slice(0, 4));
      setCoupons(couponList);
    });
  }, []);

  const { itemCount, subtotal } = getCartTotals(items);
  const remainingForFree = Math.max(0, freeThreshold - subtotal);

  return (
    <StorefrontShell>
      <section className="py-12 md:py-16 bg-[var(--bg-cream-primary)]">
        <div className="editorial-container space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-light-subtle)] pb-5">
            <div>
              <p className="eyebrow-label text-[var(--text-espresso-muted)]">Celebration Bag</p>
              <h1 className="display-h1 mt-1">
                Your Shopping Cart ({itemCount})
              </h1>
            </div>
            <Link
              to="/our-cakes"
              className="text-xs font-semibold uppercase tracking-[0.12em] underline underline-offset-4 text-[var(--text-espresso-secondary)]"
            >
              Continue Browsing →
            </Link>
          </div>

          {items.length === 0 ? (
            <div className="rounded-3xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-12 text-center space-y-4">
              <ShoppingBag className="h-10 w-10 mx-auto text-[var(--text-espresso-muted)]" />
              <h2 className="font-display text-3xl font-medium">Your patisserie bag is empty</h2>
              <p className="text-sm text-[var(--text-espresso-secondary)] max-w-md mx-auto">
                Explore our signature chocolate, fresh cream, cheese, mousse, and photo cakes.
              </p>
              <Link to="/our-cakes" className="inline-block pt-2">
                <EditorialButton variant="solid-dark" withArrow>
                  Explore Cakes
                </EditorialButton>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8 space-y-4">
                {freeThreshold > 0 && (
                  <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] px-5 py-3.5 text-xs font-medium">
                    {remainingForFree === 0
                      ? 'Complimentary doorstep delivery unlocked on this order!'
                      : `Add ₹${remainingForFree.toLocaleString('en-IN')} more to unlock complimentary delivery.`}
                  </div>
                )}

                {items.map((item) => {
                  const addonsSum = item.addons.reduce((s, a) => s + a.price * a.quantity, 0);
                  const unitTotal =
                    item.unitPrice +
                    (item.dietaryType === 'eggless' ? item.egglessSurcharge : 0) +
                    addonsSum;

                  return (
                    <div
                      key={item.cartItemId}
                      className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4">
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-20 w-20 rounded-2xl object-cover border border-[var(--border-light-subtle)] shrink-0"
                          />
                        )}
                        <div className="space-y-1.5">
                          <Link
                            to={`/cakes/${item.slug}`}
                            className="font-display text-2xl font-medium hover:text-[var(--accent-gold-warm)]"
                          >
                            {item.name}
                          </Link>
                          <div className="flex flex-wrap gap-1.5">
                            <span className="rounded-full bg-[var(--bg-cream-primary)] px-2.5 py-0.5 text-[11px] font-semibold">
                              {item.variantLabel}
                            </span>
                            <span className="rounded-full bg-[var(--bg-cream-primary)] px-2.5 py-0.5 text-[11px] font-semibold">
                              {item.dietaryType === 'eggless' ? '100% Eggless' : 'Classic Egg'}
                            </span>
                            {item.requiresDesignReview && (
                              <span className="rounded-full bg-[var(--accent-berry-rose)]/15 text-[var(--accent-berry-rose)] px-2.5 py-0.5 text-[11px] font-semibold">
                                Custom Design Review
                              </span>
                            )}
                          </div>
                          {item.inscriptionText && (
                            <p className="text-xs italic text-[var(--text-espresso-secondary)]">
                              Message: &ldquo;{item.inscriptionText}&rdquo;
                            </p>
                          )}
                          {item.addons.length > 0 && (
                            <p className="text-[11px] text-[var(--text-espresso-muted)]">
                              Add-ons: {item.addons.map((a) => `${a.name} (₹${a.price})`).join(', ')}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 self-end sm:self-center">
                        <div className="inline-flex items-center rounded-full border border-[var(--border-light-subtle)] bg-white">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="p-2 hover:bg-[var(--bg-cream-primary)] rounded-l-full"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="px-3 text-xs font-semibold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="p-2 hover:bg-[var(--bg-cream-primary)] rounded-r-full"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <p className="font-semibold text-base min-w-[76px] text-right">
                          ₹{(unitTotal * item.quantity).toLocaleString('en-IN')}
                        </p>

                        <button
                          type="button"
                          onClick={() => removeItem(item.cartItemId)}
                          aria-label={`Remove ${item.name}`}
                          className="text-[var(--text-espresso-muted)] hover:text-[var(--accent-berry-rose)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {addons.length > 0 && (
                  <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 space-y-3">
                    <p className="eyebrow-label text-[var(--text-espresso-muted)] flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Complete Your Celebration
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {addons.map((addon) => {
                        const title = resolveI18n(addon.name_i18n, locale);
                        return (
                          <div
                            key={addon.id}
                            className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-4 py-3 flex items-center justify-between gap-3"
                          >
                            <div>
                              <p className="text-xs font-semibold">{title}</p>
                              <p className="text-[11px] text-[var(--text-espresso-muted)]">₹{addon.price}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                addItem({
                                  productId: addon.id,
                                  slug: addon.slug,
                                  name: title,
                                  imageUrl: addon.image_url,
                                  variantId: null,
                                  variantLabel: addon.addon_type === 'chocolate_sweet' ? 'Gift Box' : 'Add-On',
                                  dietaryType: 'eggless',
                                  unitPrice: addon.price,
                                  egglessSurcharge: 0,
                                  quantity: 1,
                                  requiresDesignReview: false,
                                  allowsCod: true,
                                  addons: [],
                                })
                              }
                              className="rounded-full border border-[var(--border-light-subtle)] px-3 py-1 text-[11px] font-semibold hover:bg-[var(--accent-cocoa-cta)] hover:text-white"
                            >
                              + Add
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-4 space-y-4">
                <div className="rounded-3xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-5 shadow-card-subtle">
                  <h2 className="font-display text-2xl font-medium">Bag Summary</h2>
                  <div className="space-y-2 text-sm border-b border-[var(--border-light-subtle)] pb-4">
                    <div className="flex justify-between">
                      <span className="text-[var(--text-espresso-secondary)]">Items Subtotal</span>
                      <span className="font-semibold">₹{subtotal.toLocaleString('en-IN')}</span>
                    </div>
                    <p className="text-[11px] text-[var(--text-espresso-muted)]">
                      Promo codes, delivery slot fees, and GST breakdown are calculated at Checkout.
                    </p>
                  </div>

                  {coupons.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-muted)] flex items-center gap-1">
                        <Tag className="h-3 w-3 text-[var(--accent-gold-warm)]" /> Available Offers
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {coupons.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(c.code);
                              setCopiedCode(c.code);
                              setTimeout(() => setCopiedCode(null), 1500);
                            }}
                            className="rounded-lg border border-dashed border-[var(--accent-gold-warm)] bg-[var(--bg-cream-primary)] px-2.5 py-1 text-[11px] font-bold"
                          >
                            {copiedCode === c.code ? `${c.code} Copied!` : `${c.code} · Min ₹${c.min_order_amount}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {!isAuthenticatedUser && (
                    <p className="text-[11px] text-[var(--text-espresso-secondary)] bg-[var(--bg-cream-primary)] rounded-xl px-3 py-2">
                      Sign in or create a free customer account to place your order. Your cart items will be preserved.
                    </p>
                  )}

                  <Link
                    to={isAuthenticatedUser ? '/checkout' : '/login?redirect=/checkout'}
                    state={
                      isAuthenticatedUser
                        ? undefined
                        : {
                            from: '/checkout',
                            message:
                              'Please sign in to proceed to checkout. Your shopping bag is preserved.',
                          }
                    }
                    className="block"
                  >
                    <EditorialButton variant="solid-dark" withArrow className="w-full">
                      {isAuthenticatedUser ? 'Proceed to Checkout' : 'Login to Proceed to Checkout'}
                    </EditorialButton>
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </StorefrontShell>
  );
}
