import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { ProductCard } from '@/components/storefront/ProductCard';
import { QuickCakeModal } from '@/components/storefront/QuickCakeModal';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { storefrontService } from '@/lib/storefrontService';
import { useAuth } from '@/context/AuthContext';
import { useCartStore } from '@/store/useCartStore';
import { useTranslations } from '@/store/useLocaleStore';
import { resolveI18n } from '@/i18n';
import type { Product } from '@/types/database';

export function WishlistPage() {
  const { user } = useAuth();
  const { locale } = useTranslations();
  const addItem = useCartStore((s) => s.addItem);

  const [products, setProducts] = useState<Product[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [quickCakeProduct, setQuickCakeProduct] = useState<Product | null>(null);

  useEffect(() => {
    Promise.all([
      storefrontService.getProducts(),
      storefrontService.getCustomerProfileData(user?.id),
    ]).then(([prods, prof]) => {
      setProducts(prods);
      setWishlistIds(prof.wishlistIds);
      setLoading(false);
    });
  }, [user?.id]);

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  async function handleToggleWishlist(productId: string) {
    const updated = await storefrontService.toggleWishlist(productId, user?.id);
    setWishlistIds(updated);
  }

  function handleQuickAdd(product: Product) {
    if (product.is_customizable) {
      setQuickCakeProduct(product);
      return;
    }
    const firstVar = product.variants?.[0];
    addItem({
      productId: product.id,
      slug: product.slug,
      name: resolveI18n(product.name_i18n, locale) || product.name_en,
      imageUrl: firstVar?.image_url || product.primary_image_url,
      variantId: firstVar?.id ?? null,
      variantLabel: firstVar?.label ?? 'Standard',
      dietaryType: product.is_eggless_available ? 'eggless' : 'egg',
      unitPrice: firstVar?.price ?? product.base_price,
      egglessSurcharge: product.eggless_surcharge,
      quantity: 1,
      requiresDesignReview: product.requires_design_review,
      allowsCod: product.allows_cod,
      hsnCode: product.hsn_code,
      gstRatePct: product.gst_rate_override,
      isTaxInclusive: product.is_tax_inclusive,
      addons: [],
    });
  }

  return (
    <StorefrontShell>
      <section className="py-12 md:py-16 bg-[var(--bg-cream-primary)]">
        <div className="editorial-container space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-light-subtle)] pb-5">
            <div>
              <p className="eyebrow-label text-[var(--text-espresso-muted)]">Saved Favorites</p>
              <h1 className="display-h1 mt-1">Your Wishlist ({savedProducts.length})</h1>
            </div>
            <Link
              to="/our-cakes"
              className="text-xs font-semibold uppercase tracking-[0.12em] underline underline-offset-4 text-[var(--text-espresso-secondary)]"
            >
              Browse All Cakes →
            </Link>
          </div>

          {loading ? (
            <p className="text-sm text-[var(--text-espresso-secondary)] py-12 text-center">
              Loading your saved creations…
            </p>
          ) : savedProducts.length === 0 ? (
            <div className="rounded-3xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-12 text-center space-y-4">
              <Heart className="h-10 w-10 mx-auto text-[var(--accent-berry-rose)]" />
              <h2 className="font-display text-3xl font-medium">No cakes saved yet</h2>
              <p className="text-sm text-[var(--text-espresso-secondary)] max-w-md mx-auto">
                Tap the heart icon on any cake to bookmark flavors for upcoming birthdays and anniversaries.
              </p>
              <Link to="/our-cakes" className="inline-block pt-2">
                <EditorialButton variant="solid-dark" withArrow>
                  Explore Cakes
                </EditorialButton>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {savedProducts.map((prod) => (
                <ProductCard
                  key={prod.id}
                  product={prod}
                  isWished={true}
                  onToggleWishlist={handleToggleWishlist}
                  onQuickAdd={handleQuickAdd}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <QuickCakeModal product={quickCakeProduct} onClose={() => setQuickCakeProduct(null)} />
    </StorefrontShell>
  );
}
