import { useEffect, useState } from 'react';
import { X, ShoppingBag } from 'lucide-react';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { useCartStore } from '@/store/useCartStore';
import { useTranslations } from '@/store/useLocaleStore';
import { resolveI18n } from '@/i18n';
import type { DietaryType, Product, ProductVariant } from '@/types/database';

interface QuickCakeModalProps {
  product: Product | null;
  onClose: () => void;
}

/**
 * Quick "Message on Cake" & Variant selector modal matching JustBake's smooth Add Cart UX,
 * rendered in CAKETATTVA's editorial espresso/cream styling.
 */
export function QuickCakeModal({ product, onClose }: QuickCakeModalProps) {
  const { locale } = useTranslations();
  const addItem = useCartStore((s) => s.addItem);

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [dietaryType, setDietaryType] = useState<DietaryType>('eggless');
  const [inscription, setInscription] = useState('');

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants?.[0] ?? null);
      setDietaryType(product.is_eggless_available ? 'eggless' : 'egg');
      setInscription('');
    }
  }, [product]);

  if (!product) return null;

  const name = resolveI18n(product.name_i18n, locale) || product.name_en;
  const activeImg = selectedVariant?.image_url || product.primary_image_url;
  const baseUnitPrice = selectedVariant?.price ?? product.base_price;
  const finalPrice =
    baseUnitPrice + (dietaryType === 'eggless' ? product.eggless_surcharge : 0);

  function handleConfirm() {
    if (!product) return;
    addItem({
      productId: product.id,
      slug: product.slug,
      name,
      imageUrl: activeImg,
      variantId: selectedVariant?.id ?? null,
      variantLabel: selectedVariant?.label ?? '500g',
      dietaryType,
      unitPrice: baseUnitPrice,
      egglessSurcharge: product.eggless_surcharge,
      quantity: 1,
      inscriptionText: inscription.trim() || undefined,
      requiresDesignReview: product.requires_design_review,
      allowsCod: product.allows_cod,
      hsnCode: product.hsn_code,
      gstRatePct: product.gst_rate_override,
      isTaxInclusive: product.is_tax_inclusive,
      addons: [],
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-3xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-light-subtle)] pb-3">
          <div className="flex items-center gap-3">
            {activeImg && (
              <img
                src={activeImg}
                alt={name}
                className="h-14 w-14 rounded-2xl object-cover border border-[var(--border-light-subtle)] shrink-0"
              />
            )}
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-gold-warm)]">
                Quick Customize
              </p>
              <h3 className="font-display text-xl font-medium text-[var(--text-espresso-primary)]">
                {name}
              </h3>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close quick modal" className="p-1">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Weight Selector */}
        {product.variants && product.variants.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
              Weight / Format
            </p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((v) => {
                const active = selectedVariant?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariant(v)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-[var(--accent-cocoa-cta)] bg-[var(--accent-cocoa-cta)] text-white'
                        : 'border-[var(--border-light-subtle)] bg-white hover:border-[var(--accent-gold-warm)]'
                    }`}
                  >
                    {v.label} · ₹{v.price.toLocaleString('en-IN')}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Dietary Toggle */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
            Preference
          </p>
          <div className="inline-flex rounded-full border border-[var(--border-light-subtle)] bg-white p-1">
            {product.is_eggless_available && (
              <button
                type="button"
                onClick={() => setDietaryType('eggless')}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                  dietaryType === 'eggless'
                    ? 'bg-[var(--accent-cocoa-cta)] text-white'
                    : 'text-[var(--text-espresso-secondary)]'
                }`}
              >
                100% Eggless
              </button>
            )}
            {product.is_egg_available && (
              <button
                type="button"
                onClick={() => setDietaryType('egg')}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                  dietaryType === 'egg'
                    ? 'bg-[var(--accent-cocoa-cta)] text-white'
                    : 'text-[var(--text-espresso-secondary)]'
                }`}
              >
                Classic Egg
              </button>
            )}
          </div>
        </div>

        {/* Message on Cake */}
        {product.is_customizable && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-semibold text-[var(--text-espresso-primary)]">
                Message on Cake
              </label>
              <span className="text-[11px] text-[var(--text-espresso-muted)]">
                {40 - inscription.length} characters left
              </span>
            </div>
            <input
              type="text"
              maxLength={40}
              value={inscription}
              onChange={(e) => setInscription(e.target.value)}
              placeholder="Happy Birthday ..... (Optional)"
              className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 text-sm"
            />
            <p className="text-[11px] text-[var(--text-espresso-muted)]">
              Optional — leave blank if you do not need an inscription.
            </p>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-light-subtle)]">
          <div>
            <p className="text-[11px] text-[var(--text-espresso-muted)]">Total Item Price</p>
            <p className="font-display text-2xl font-semibold">
              ₹{finalPrice.toLocaleString('en-IN')}
            </p>
          </div>
          <EditorialButton type="button" variant="solid-dark" onClick={handleConfirm}>
            <span className="inline-flex items-center gap-1.5">
              <ShoppingBag className="h-3.5 w-3.5" /> Add to Bag
            </span>
          </EditorialButton>
        </div>
      </div>
    </div>
  );
}
