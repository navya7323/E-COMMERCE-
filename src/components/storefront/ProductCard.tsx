import { Link } from 'react-router-dom';
import { Heart, Rotate3d, Sparkles, Star } from 'lucide-react';
import { SculpturalCakeArt, inferFlavorTheme } from './PatisserieArt';
import { Magic360Image, useMagic360Spin } from './Magic360Stage';
import { resolveI18n } from '@/i18n';
import { useTranslations } from '@/store/useLocaleStore';
import type { Product } from '@/types/database';

interface ProductCardProps {
  product: Product;
  isWished: boolean;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product) => void;
}

/**
 * Unified storefront Product Card with "Today Available" badge, star rating,
 * weight pill, wishlist toggle, 360° magic rotation trigger, and smart Add-to-Bag / Customize action.
 */
export function ProductCard({
  product,
  isWished,
  onToggleWishlist,
  onQuickAdd,
}: ProductCardProps) {
  const { locale } = useTranslations();
  const { angle, isSpinning, triggerSpin } = useMagic360Spin(0);
  const name = resolveI18n(product.name_i18n, locale) || product.name_en;
  const tagline = resolveI18n(product.short_tagline_i18n, locale);
  const firstVar = product.variants?.[0];
  const displayPrice = firstVar?.price ?? product.base_price;
  const displayMrp = firstVar?.compare_at_price ?? product.compare_at_price;
  const isCustomOnly = product.requires_design_review || product.requires_photo_upload;
  const reverseImg = product.gallery_urls?.[1] || product.primary_image_url;

  return (
    <article className="group rounded-[20px] border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] overflow-hidden shadow-card-subtle flex flex-col justify-between transition-transform duration-300 ease-luxury hover:-translate-y-1">
      <div>
        <div className="relative aspect-[4/4] bg-[var(--bg-cream-soft)] p-5 flex items-center justify-center">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              triggerSpin(1050, 360);
            }}
            aria-label={`Rotate ${name} 360 degrees`}
            title="Click to spin cake 360°"
            className="absolute top-3.5 left-3.5 z-10 inline-flex items-center gap-1 rounded-full bg-white/95 border border-[var(--border-light-subtle)] px-2.5 py-1 text-[10px] font-semibold text-[var(--text-espresso-primary)] shadow-xs hover:border-[var(--accent-gold-warm)] hover:text-[var(--accent-cocoa-cta)] transition-colors"
          >
            <Rotate3d className={`h-3 w-3 text-[var(--accent-gold-warm)] ${isSpinning ? 'animate-spin' : ''}`} />
            <span>360°</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-label={isWished ? 'Remove from wishlist' : 'Save to wishlist'}
            className="absolute top-3.5 right-3.5 z-10 h-9 w-9 rounded-full bg-white/95 border border-[var(--border-light-subtle)] flex items-center justify-center shadow-xs"
          >
            <Heart
              className={`h-4 w-4 ${
                isWished
                  ? 'fill-[var(--accent-berry-rose)] text-[var(--accent-berry-rose)]'
                  : 'text-[var(--text-espresso-muted)]'
              }`}
            />
          </button>

          {product.same_day_eligible ? (
            <span className="absolute bottom-3 left-3.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-emerald-200 px-2.5 py-1 text-[10px] font-semibold text-emerald-800 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
              Today Available
            </span>
          ) : (
            <span className="absolute bottom-3 left-3.5 z-10 inline-flex items-center gap-1 rounded-full bg-white/95 border border-[var(--border-light-subtle)] px-2.5 py-1 text-[10px] font-semibold text-[var(--text-espresso-secondary)] shadow-xs">
              Pre-Order · {product.lead_time_hours}h
            </span>
          )}

          <Link
            to={`/cakes/${product.slug}`}
            className="w-full h-full flex items-center justify-center transition-transform duration-500 group-hover:scale-105"
          >
            {product.primary_image_url ? (
              <Magic360Image
                frontSrc={product.primary_image_url}
                backSrc={reverseImg}
                alt={name}
                angle={angle}
                isMagicActive={isSpinning}
                loading="lazy"
                imgClassName="max-h-56 w-auto rounded-2xl object-contain mx-auto"
              />
            ) : (
              <div
                className="w-56 flex items-center justify-center"
                style={{ transform: `perspective(900px) rotateY(${angle}deg)` }}
              >
                <SculpturalCakeArt
                  theme={inferFlavorTheme(product.slug)}
                  showMagicSparkles={isSpinning}
                  className="w-56"
                />
              </div>
            )}
          </Link>
        </div>

        <div className="p-5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.1em]">
            <span className="inline-flex items-center gap-1 text-[var(--text-espresso-primary)]">
              <Star className="h-3 w-3 fill-[var(--accent-gold-warm)] text-[var(--accent-gold-warm)]" />
              {product.rating_avg.toFixed(1)}
            </span>
            {isCustomOnly ? (
              <span className="inline-flex items-center gap-1 text-[var(--accent-berry-rose)]">
                <Sparkles className="h-3 w-3" /> Bespoke Review
              </span>
            ) : (
              <span className="rounded-full bg-[var(--bg-cream-primary)] px-2 py-0.5 text-[var(--text-espresso-secondary)]">
                {firstVar?.label ?? 'Standard'}
              </span>
            )}
          </div>

          <Link to={`/cakes/${product.slug}`}>
            <h2 className="font-display text-xl md:text-2xl font-medium text-[var(--text-espresso-primary)] hover:text-[var(--accent-gold-warm)] transition-colors line-clamp-1">
              {name}
            </h2>
          </Link>
          {tagline && (
            <p className="text-xs text-[var(--text-espresso-secondary)] line-clamp-2">{tagline}</p>
          )}
        </div>
      </div>

      <div className="px-5 pb-5 pt-2.5 flex items-center justify-between gap-2 border-t border-[var(--border-light-subtle)]/60">
        <div>
          <div className="flex items-baseline gap-1.5">
            <p className="text-base font-semibold">₹{displayPrice.toLocaleString('en-IN')}</p>
            {displayMrp && displayMrp > displayPrice && (
              <p className="text-[11px] line-through text-[var(--text-espresso-muted)]">
                ₹{displayMrp.toLocaleString('en-IN')}
              </p>
            )}
          </div>
          <p className="text-[11px] text-[var(--text-espresso-muted)]">
            {product.is_eggless_available ? 'Eggless Avail.' : 'Artisanal'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isCustomOnly ? (
            <Link
              to={`/cakes/${product.slug}`}
              className="rounded-full bg-[var(--accent-cocoa-cta)] text-white px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] hover:opacity-90"
            >
              View &amp; Customize
            </Link>
          ) : (
            <>
              <Link
                to={`/cakes/${product.slug}`}
                className="rounded-full border border-[var(--border-light-subtle)] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] hover:bg-[var(--bg-cream-primary)]"
              >
                View
              </Link>
              <button
                type="button"
                onClick={() => onQuickAdd(product)}
                className="rounded-full bg-[var(--accent-cocoa-cta)] text-white px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] hover:opacity-90"
              >
                Add Bag
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
