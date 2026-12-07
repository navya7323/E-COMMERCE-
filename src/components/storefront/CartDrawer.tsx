import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Plus, Minus, Trash2, Sparkles, ShoppingBag, Tag } from 'lucide-react';
import { getCartTotals, useCartStore } from '@/store/useCartStore';
import { storefrontService } from '@/lib/storefrontService';
import { resolveI18n } from '@/i18n';
import { useTranslations } from '@/store/useLocaleStore';
import { useAuth } from '@/context/AuthContext';
import { EditorialButton } from '@/components/ui/EditorialButton';
import type { Coupon, ProductAddon } from '@/types/database';

export function CartDrawer() {
  const { locale } = useTranslations();
  const { user, userRole, isDemoMode } = useAuth();
  const isAuthenticatedUser = Boolean(user || (isDemoMode && userRole));
  const items = useCartStore((s) => s.items);
  const isOpen = useCartStore((s) => s.isDrawerOpen);
  const closeDrawer = useCartStore((s) => s.closeDrawer);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const addItem = useCartStore((s) => s.addItem);

  const [freeThreshold, setFreeThreshold] = useState(1499);
  const [upsells, setUpsells] = useState<ProductAddon[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    Promise.all([
      storefrontService.getBusinessSettings(),
      storefrontService.getAddons(),
      storefrontService.listPublicCoupons(),
    ]).then(([biz, addons, couponList]) => {
      setFreeThreshold(biz.free_delivery_threshold);
      setUpsells(addons.slice(0, 3));
      setCoupons(couponList.slice(0, 3));
    });
  }, [isOpen]);

  const { itemCount, subtotal } = getCartTotals(items);
  const remainingForFree = Math.max(0, freeThreshold - subtotal);
  const progressPct = freeThreshold > 0 ? Math.min(100, Math.round((subtotal / freeThreshold) * 100)) : 100;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Shopping Bag"
            className="relative z-10 w-full max-w-md h-full bg-[var(--bg-cream-soft)] text-[var(--text-espresso-primary)] shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-[var(--border-light-subtle)] flex items-center justify-between">
              <div>
                <p className="eyebrow-label text-[var(--text-espresso-muted)]">Your Celebration Bag</p>
                <h2 className="font-display text-2xl font-medium">
                  {itemCount} {itemCount === 1 ? 'Item' : 'Items'}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close bag"
                className="h-9 w-9 rounded-full border border-[var(--border-light-subtle)] flex items-center justify-center hover:bg-[var(--bg-cream-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Free Delivery Progress */}
            {freeThreshold > 0 && (
              <div className="px-6 py-3 bg-[var(--bg-cream-primary)] border-b border-[var(--border-light-subtle)] space-y-1.5">
                <p className="text-xs font-medium text-[var(--text-espresso-secondary)]">
                  {remainingForFree === 0
                    ? 'Complimentary doorstep delivery unlocked!'
                    : `Add ₹${remainingForFree.toLocaleString('en-IN')} more for complimentary delivery`}
                </p>
                <div className="h-1.5 w-full rounded-full bg-[var(--border-light-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-gold-warm)] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {items.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <ShoppingBag className="h-8 w-8 mx-auto text-[var(--text-espresso-muted)]" />
                  <p className="font-display text-xl">Your patisserie bag is empty.</p>
                  <p className="text-xs text-[var(--text-espresso-secondary)]">
                    Explore our artisanal cakes or craft your own bespoke centerpiece.
                  </p>
                  <Link to="/our-cakes" onClick={closeDrawer} className="inline-block pt-2">
                    <EditorialButton variant="solid-dark" withArrow>
                      Explore Cakes
                    </EditorialButton>
                  </Link>
                </div>
              ) : (
                items.map((item) => {
                  const addonsSum = item.addons.reduce((s, a) => s + a.price * a.quantity, 0);
                  const unitTotal =
                    item.unitPrice +
                    (item.dietaryType === 'eggless' ? item.egglessSurcharge : 0) +
                    addonsSum;

                  return (
                    <div
                      key={item.cartItemId}
                      className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-sm">{item.name}</h3>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            <span className="rounded-full bg-[var(--bg-cream-primary)] px-2 py-0.5 text-[10px] font-semibold">
                              {item.variantLabel}
                            </span>
                            <span className="rounded-full bg-[var(--bg-cream-primary)] px-2 py-0.5 text-[10px] font-semibold">
                              {item.dietaryType === 'eggless' ? '100% Eggless' : 'Classic Egg'}
                            </span>
                            {item.requiresDesignReview && (
                              <span className="rounded-full bg-[var(--accent-berry-rose)]/15 text-[var(--accent-berry-rose)] px-2 py-0.5 text-[10px] font-semibold">
                                Design Review
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.cartItemId)}
                          aria-label={`Remove ${item.name}`}
                          className="text-[var(--text-espresso-muted)] hover:text-[var(--accent-berry-rose)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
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

                      <div className="flex items-center justify-between pt-1">
                        <div className="inline-flex items-center rounded-full border border-[var(--border-light-subtle)] bg-white">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="p-1.5 hover:bg-[var(--bg-cream-primary)] rounded-l-full"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-3 text-xs font-semibold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="p-1.5 hover:bg-[var(--bg-cream-primary)] rounded-r-full"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="font-semibold text-sm">
                          ₹{(unitTotal * item.quantity).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Complete Your Celebration Cross-Sells */}
              {upsells.length > 0 && (
                <div className="pt-4 border-t border-[var(--border-light-subtle)] space-y-3">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" />
                    <p className="eyebrow-label text-[var(--text-espresso-muted)]">
                      Complete Your Celebration
                    </p>
                  </div>
                  <div className="space-y-2">
                    {upsells.map((addon) => {
                      const title = resolveI18n(addon.name_i18n, locale);
                      return (
                        <div
                          key={addon.id}
                          className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 flex items-center justify-between gap-3"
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
                            className="rounded-full border border-[var(--border-light-subtle)] px-3 py-1 text-[11px] font-semibold hover:bg-[var(--accent-cocoa-cta)] hover:text-white transition-colors"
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

            {/* Footer CTA */}
            {items.length > 0 && (
              <div className="p-6 border-t border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] space-y-3.5">
                {coupons.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Tag className="h-3 w-3 text-[var(--accent-gold-warm)] shrink-0" />
                    {coupons.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(c.code);
                          setCopiedCode(c.code);
                          setTimeout(() => setCopiedCode(null), 1400);
                        }}
                        className="rounded-md border border-dashed border-[var(--accent-gold-warm)] bg-[var(--bg-cream-primary)] px-2 py-0.5 text-[10px] font-bold"
                      >
                        {copiedCode === c.code ? `${c.code} Copied!` : c.code}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-[0.12em] text-[var(--text-espresso-muted)]">
                    Subtotal
                  </span>
                  <span className="font-display text-2xl font-semibold">
                    ₹{subtotal.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {!isAuthenticatedUser && (
                    <p className="text-[11px] text-center text-[var(--text-espresso-secondary)]">
                      Login required before checkout — your bag stays saved.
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
                    onClick={closeDrawer}
                    className="block"
                  >
                    <EditorialButton variant="solid-dark" withArrow className="w-full">
                      {isAuthenticatedUser ? 'Proceed to Checkout' : 'Login to Checkout'}
                    </EditorialButton>
                  </Link>
                  <Link
                    to="/cart"
                    onClick={closeDrawer}
                    className="block text-center text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-secondary)] hover:underline pt-0.5"
                  >
                    View Full Cart &amp; Offers →
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
