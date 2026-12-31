import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Clock } from 'lucide-react';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { ProductCard } from '@/components/storefront/ProductCard';
import { QuickCakeModal } from '@/components/storefront/QuickCakeModal';
import { storefrontService } from '@/lib/storefrontService';
import { useAuth } from '@/context/AuthContext';
import { useCartStore } from '@/store/useCartStore';
import { useLocationStore } from '@/store/useLocationStore';
import { useRecentlyViewedStore } from '@/store/useRecentlyViewedStore';
import { useTranslations } from '@/store/useLocaleStore';
import { resolveI18n } from '@/i18n';
import type { Category, Product } from '@/types/database';

export function CatalogPage() {
  const { locale } = useTranslations();
  const { user } = useAuth();
  const addItem = useCartStore((s) => s.addItem);
  const { city, pincode } = useLocationStore();
  const recentSlugs = useRecentlyViewedStore((s) => s.slugs);

  const { slug: routeCategorySlug, mood: routeMoodSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [quickCakeProduct, setQuickCakeProduct] = useState<Product | null>(null);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(
    routeCategorySlug || searchParams.get('category') || 'all',
  );
  const [selectedMood, setSelectedMood] = useState(
    routeMoodSlug || searchParams.get('mood') || 'all',
  );
  const [dietaryFilter, setDietaryFilter] = useState<'all' | 'eggless' | 'egg'>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'same-day' | 'pre-order'>(
    searchParams.get('express') === 'true' ? 'same-day' : 'all',
  );
  const [maxPrice, setMaxPrice] = useState(1500);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'top-rated'>('featured');

  useEffect(() => {
    setQuery(searchParams.get('q') || '');
    setSelectedCategory(routeCategorySlug || searchParams.get('category') || 'all');
    setSelectedMood(routeMoodSlug || searchParams.get('mood') || 'all');
    setAvailabilityFilter(searchParams.get('express') === 'true' ? 'same-day' : 'all');
  }, [searchParams, routeCategorySlug, routeMoodSlug]);

  useEffect(() => {
    Promise.all([
      storefrontService.getProducts(),
      storefrontService.getCategories(),
      storefrontService.getCustomerProfileData(user?.id),
    ]).then(([prods, cats, prof]) => {
      setProducts(prods);
      setCategories(cats.filter((c) => !c.parent_id));
      setWishlistIds(prof.wishlistIds);
      setLoading(false);
    });
  }, [user?.id]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all') {
        const cat = categories.find((c) => c.slug === selectedCategory || c.id === selectedCategory);
        if (cat && p.category_id !== cat.id) return false;
      }
      if (selectedMood !== 'all' && !p.mood_tags.includes(selectedMood)) return false;
      if (dietaryFilter === 'eggless' && !p.is_eggless_available) return false;
      if (dietaryFilter === 'egg' && !p.is_egg_available) return false;
      if (availabilityFilter === 'same-day' && !p.same_day_eligible) return false;
      if (availabilityFilter === 'pre-order' && p.same_day_eligible) return false;
      if (p.base_price > maxPrice) return false;
      if (q) {
        const hay = `${p.name_en} ${p.flavor_tags.join(' ')} ${p.occasion_tags.join(' ')} ${p.description_i18n.en ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.base_price - b.base_price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.base_price - a.base_price);
    if (sortBy === 'top-rated') return [...list].sort((a, b) => b.rating_avg - a.rating_avg);
    return list;
  }, [products, categories, selectedCategory, selectedMood, dietaryFilter, availabilityFilter, maxPrice, query, sortBy]);

  const recentlyViewedProducts = recentSlugs
    .map((slug) => products.find((p) => p.slug === slug))
    .filter((p): p is Product => Boolean(p));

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
        <div className="editorial-container space-y-10">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[var(--border-light-subtle)] pb-8">
            <div>
              <p className="eyebrow-label text-[var(--text-espresso-muted)]">
                Delivering Fresh to {city} ({pincode})
              </p>
              <h1 className="display-h1 mt-2">Our Cakes &amp; Desserts</h1>
            </div>

            <div className="relative w-full md:w-80">
              <Search className="h-4 w-4 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (e.target.value) setSearchParams({ q: e.target.value }, { replace: true });
                }}
                placeholder="Search Belgian, Red Velvet, Photo..."
                className="w-full rounded-full border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] pl-11 pr-4 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Filter Bar */}
          <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-espresso-muted)]">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Refine Selection
              </span>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedCategory('all');
                  setSelectedMood('all');
                  setDietaryFilter('all');
                  setAvailabilityFilter('all');
                  setMaxPrice(1500);
                  setSearchParams({}, { replace: true });
                }}
                className="text-xs font-semibold underline text-[var(--text-espresso-secondary)]"
              >
                Reset Filters
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Filter by category"
                className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {resolveI18n(c.name_i18n, locale) || c.name_en}
                  </option>
                ))}
              </select>

              <select
                value={selectedMood}
                onChange={(e) => setSelectedMood(e.target.value)}
                aria-label="Filter by mood"
                className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="all">All Moods</option>
                <option value="i-need-chocolate">I Need Chocolate</option>
                <option value="im-in-love">I&apos;m In Love</option>
                <option value="im-celebrating">I&apos;m Celebrating</option>
                <option value="i-want-something-beautiful">Something Beautiful</option>
              </select>

              <select
                value={dietaryFilter}
                onChange={(e) => setDietaryFilter(e.target.value as 'all' | 'eggless' | 'egg')}
                aria-label="Filter by dietary preference"
                className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="all">Egg &amp; 100% Eggless</option>
                <option value="eggless">100% Eggless Only</option>
                <option value="egg">Classic Egg Available</option>
              </select>

              <select
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value as 'all' | 'same-day' | 'pre-order')}
                aria-label="Filter by delivery availability"
                className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="all">All Lead Times</option>
                <option value="same-day">Same-Day Ready</option>
                <option value="pre-order">Made-to-Order (24h+)</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc' | 'top-rated')
                }
                aria-label="Sort cakes"
                className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="featured">Sort: Featured</option>
                <option value="top-rated">Top Rated</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>

            <div className="flex items-center gap-4 pt-1">
              <span className="text-xs text-[var(--text-espresso-secondary)]">
                Max Price: <strong>₹{maxPrice.toLocaleString('en-IN')}</strong>
              </span>
              <input
                type="range"
                min={250}
                max={1500}
                step={50}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="flex-1 max-w-xs accent-[var(--accent-cocoa-cta)]"
              />
            </div>
          </div>

          {/* Product Grid */}
          {loading ? (
            <p className="text-sm text-[var(--text-espresso-secondary)] py-12 text-center">
              Loading artisanal menu…
            </p>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-12 text-center space-y-3">
              <p className="font-display text-2xl">No cakes match those exact filters.</p>
              <p className="text-xs text-[var(--text-espresso-secondary)]">
                Try clearing a filter or design a bespoke cake from scratch.
              </p>
              <Link
                to="/create-your-cake"
                className="inline-block rounded-full bg-[var(--accent-cocoa-cta)] text-white px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em]"
              >
                Build Your Own Cake →
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWished={wishlistIds.includes(product.id)}
                  onToggleWishlist={handleToggleWishlist}
                  onQuickAdd={handleQuickAdd}
                />
              ))}
            </div>
          )}

          <QuickCakeModal product={quickCakeProduct} onClose={() => setQuickCakeProduct(null)} />

          {/* Recently Viewed */}
          {recentlyViewedProducts.length > 0 && (
            <div className="pt-8 border-t border-[var(--border-light-subtle)] space-y-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[var(--accent-gold-warm)]" />
                <h2 className="font-display text-2xl font-medium uppercase">Recently Viewed</h2>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-2">
                {recentlyViewedProducts.map((rp) => (
                  <Link
                    key={rp.id}
                    to={`/cakes/${rp.slug}`}
                    className="shrink-0 w-52 rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-4 hover:border-[var(--accent-gold-warm)] transition-colors"
                  >
                    <p className="font-semibold text-sm truncate">{rp.name_en}</p>
                    <p className="text-xs text-[var(--text-espresso-muted)] mt-1">
                      ₹{rp.base_price.toLocaleString('en-IN')} onwards
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </StorefrontShell>
  );
}
