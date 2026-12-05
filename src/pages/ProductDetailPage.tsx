import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Upload, Star, ShieldAlert, Check, Heart, Clock, MapPin } from 'lucide-react';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { TurntableViewer } from '@/components/storefront/TurntableViewer';
import { AnatomySliceMap } from '@/components/storefront/AnatomySliceMap';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { storefrontService } from '@/lib/storefrontService';
import { useAuth } from '@/context/AuthContext';
import { useCartStore } from '@/store/useCartStore';
import { useLocationStore } from '@/store/useLocationStore';
import { useRecentlyViewedStore } from '@/store/useRecentlyViewedStore';
import { useTranslations } from '@/store/useLocaleStore';
import { resolveI18n } from '@/i18n';
import type { DeliveryZone, DietaryType, Product, ProductAddon, ProductVariant } from '@/types/database';
import type { ReviewItem } from '@/types/admin';

function getTodayCutoffRemaining(): string {
  const now = new Date();
  const cutoff = new Date(now);
  cutoff.setHours(21, 0, 0, 0);
  if (now >= cutoff) {
    cutoff.setDate(cutoff.getDate() + 1);
  }
  const diffSec = Math.max(0, Math.floor((cutoff.getTime() - now.getTime()) / 1000));
  const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const s = String(diffSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function ProductDetailPage() {
  const { slug = '' } = useParams();
  const { t, locale } = useTranslations();
  const { user } = useAuth();
  const addItem = useCartStore((s) => s.addItem);
  const { city: storeCity, pincode: storePin, setDeliveryLocation } = useLocationStore();
  const recordView = useRecentlyViewedStore((s) => s.recordView);

  const [product, setProduct] = useState<Product | null>(null);
  const [addons, setAddons] = useState<ProductAddon[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [pdpPin, setPdpPin] = useState(storePin);
  const [pdpPinMsg, setPdpPinMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [cutoffCountdown, setCutoffCountdown] = useState(getTodayCutoffRemaining);

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [dietaryType, setDietaryType] = useState<DietaryType>('eggless');
  const [inscription, setInscription] = useState('');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [showStickyMobileBar, setShowStickyMobileBar] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);

  const ctaButtonRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      storefrontService.getProductBySlug(slug),
      storefrontService.getAddons(),
    ]).then(async ([prod, addonList]) => {
      setProduct(prod);
      setAddons(addonList);
      if (prod) {
        recordView(prod.slug);
        setSelectedVariant(prod.variants?.[0] ?? null);
        setDietaryType(prod.is_eggless_available ? 'eggless' : 'egg');
        const [revs, prof] = await Promise.all([
          storefrontService.getApprovedReviews(prod.id),
          storefrontService.getCustomerProfileData(user?.id),
        ]);
        setReviews(revs);
        setWishlisted(prof.wishlistIds.includes(prod.id));
      }
      setLoading(false);
    });
  }, [slug, recordView, user?.id]);

  useEffect(() => {
    const tmr = setInterval(() => setCutoffCountdown(getTodayCutoffRemaining()), 1000);
    return () => clearInterval(tmr);
  }, []);

  async function handlePdpPincodeCheck(raw: string) {
    const clean = raw.replace(/\D/g, '').slice(0, 6);
    setPdpPin(clean);
    if (clean.length !== 6) {
      setPdpPinMsg({ ok: false, text: 'Enter a valid 6-digit pin code.' });
      return;
    }
    const res = await storefrontService.checkPincode(clean);
    if (res.serviceable && res.zone) {
      const z: DeliveryZone = res.zone;
      setDeliveryLocation({ city: z.city, pincode: clean, state: z.state, zone: z });
      setPdpPinMsg({
        ok: true,
        text: `Delivers to ${z.city} (${clean}) · Fee ₹${z.delivery_fee}${
          z.free_above ? ` (Free ≥ ₹${z.free_above.toLocaleString('en-IN')})` : ''
        } · ${z.cod_supported ? 'COD Eligible' : 'Prepaid Only'}`,
      });
    } else {
      setPdpPinMsg({
        ok: false,
        text: res.errorMessage || `Pin ${clean} is outside active delivery zones.`,
      });
    }
  }

  // Sticky mobile bottom action bar observer (DESIGN.md Sec 12)
  useEffect(() => {
    function onScroll() {
      if (!ctaButtonRef.current) return;
      const rect = ctaButtonRef.current.getBoundingClientRect();
      setShowStickyMobileBar(rect.bottom < 80);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  async function handlePhotoUpload(file: File | undefined) {
    if (!file) return;
    setPhotoError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError('Please upload a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setPhotoError('Maximum file size is 10 MB.');
      return;
    }
    setUploadingPhoto(true);
    try {
      const url = await storefrontService.uploadCustomCakePhoto(file, user?.id);
      setPhotoUrl(url);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  }

  if (loading) {
    return (
      <StorefrontShell>
        <div className="py-24 text-center text-sm text-[var(--text-espresso-secondary)]">
          {t.common.loading}
        </div>
      </StorefrontShell>
    );
  }

  if (!product) {
    return (
      <StorefrontShell>
        <div className="py-24 text-center space-y-4">
          <h1 className="display-h2">Cake Not Found</h1>
          <Link to="/our-cakes" className="underline text-sm">
            Browse Our Cakes →
          </Link>
        </div>
      </StorefrontShell>
    );
  }

  const productName = resolveI18n(product.name_i18n, locale) || product.name_en;
  const baseUnitPrice = selectedVariant?.price ?? product.base_price;
  const dietExtra = dietaryType === 'eggless' ? product.eggless_surcharge : 0;
  const chosenAddons = addons.filter((a) => selectedAddonIds.includes(a.id));
  const addonsSum = chosenAddons.reduce((s, a) => s + a.price, 0);
  const totalUnitPrice = baseUnitPrice + dietExtra + addonsSum;

  function handleAddToCart() {
    if (!product) return;
    if (product.requires_photo_upload && !photoUrl) {
      setPhotoError('Please upload your photo for this Photo Cake before adding to bag.');
      return;
    }
    addItem({
      productId: product.id,
      slug: product.slug,
      name: productName,
      imageUrl: selectedVariant?.image_url || product.primary_image_url,
      variantId: selectedVariant?.id ?? null,
      variantLabel: selectedVariant?.label ?? '500g',
      dietaryType,
      unitPrice: baseUnitPrice,
      egglessSurcharge: product.eggless_surcharge,
      quantity: 1,
      inscriptionText: inscription.trim() || undefined,
      customPhotoUrl: photoUrl || undefined,
      requiresDesignReview: product.requires_design_review || Boolean(photoUrl),
      allowsCod: product.allows_cod && !photoUrl,
      addons: chosenAddons.map((a) => ({
        id: a.id,
        name: resolveI18n(a.name_i18n, locale),
        price: a.price,
        quantity: 1,
      })),
    });
  }

  return (
    <StorefrontShell outgoingBgColor="var(--bg-cream-soft)">
      <section className="py-10 md:py-16 bg-[var(--bg-cream-primary)]">
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left: 360° Interactive Viewer */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 rounded-3xl bg-[var(--bg-cream-soft)] border border-[var(--border-light-subtle)] p-6 md:p-10">
            <TurntableViewer
              frames={
                selectedVariant?.image_url
                  ? [
                      selectedVariant.image_url,
                      ...product.gallery_urls.filter((u) => u !== selectedVariant.image_url),
                    ]
                  : product.turntable_frames
              }
              fallbackImage={selectedVariant?.image_url || product.primary_image_url}
              productName={productName}
              slugOrFlavor={product.slug}
            />
          </div>

          {/* Right: Customizer Panel */}
          <div className="lg:col-span-6 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow-label text-[var(--text-espresso-muted)]">
                  {product.same_day_eligible ? 'Same-Day Express Available' : `${product.lead_time_hours}h Studio Pre-Order`}
                </p>
                <h1 className="display-h2 mt-1">{productName}</h1>
                {resolveI18n(product.short_tagline_i18n, locale) && (
                  <p className="text-sm font-medium text-[var(--text-espresso-secondary)] mt-1">
                    {resolveI18n(product.short_tagline_i18n, locale)}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={async () => {
                  const list = await storefrontService.toggleWishlist(product.id, user?.id);
                  setWishlisted(list.includes(product.id));
                }}
                aria-label="Toggle wishlist"
                className="h-10 w-10 rounded-full border border-[var(--border-light-subtle)] bg-white flex items-center justify-center shrink-0"
              >
                <Heart
                  className={`h-4 w-4 ${
                    wishlisted ? 'fill-[var(--accent-berry-rose)] text-[var(--accent-berry-rose)]' : ''
                  }`}
                />
              </button>
            </div>

            <p className="text-sm leading-relaxed text-[var(--text-espresso-secondary)]">
              {resolveI18n(product.description_i18n, locale)}
            </p>

            {/* Weight / Size Selector */}
            {product.variants && product.variants.length > 0 && (
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em]">
                  Select Weight / Format
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.map((v) => {
                    const active = selectedVariant?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariant(v)}
                        className={`rounded-2xl border px-3.5 py-2 text-left transition-all flex items-center gap-2.5 ${
                          active
                            ? 'border-[var(--accent-cocoa-cta)] bg-[var(--accent-cocoa-cta)] text-white'
                            : 'border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] hover:border-[var(--accent-gold-warm)]'
                        }`}
                      >
                        {v.image_url && (
                          <img
                            src={v.image_url}
                            alt={v.label}
                            className="h-8 w-8 rounded-lg object-cover shrink-0 border border-black/10"
                          />
                        )}
                        <div>
                          <span className="block text-xs font-semibold">{v.label}</span>
                          <span className={`block text-[10px] ${active ? 'text-[var(--text-cream-secondary)]' : 'text-[var(--text-espresso-muted)]'}`}>
                            ₹{v.price.toLocaleString('en-IN')} {v.servings_text ? `· ${v.servings_text}` : ''}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Egg / 100% Eggless Toggle */}
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold uppercase tracking-[0.12em]">
                Dietary Preference
              </label>
              <div className="inline-flex rounded-full border border-[var(--border-light-subtle)] bg-white p-1">
                {product.is_eggless_available && (
                  <button
                    type="button"
                    onClick={() => setDietaryType('eggless')}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                      dietaryType === 'eggless'
                        ? 'bg-[var(--accent-cocoa-cta)] text-white'
                        : 'text-[var(--text-espresso-secondary)]'
                    }`}
                  >
                    100% Eggless {product.eggless_surcharge > 0 ? `(+₹${product.eggless_surcharge})` : ''}
                  </button>
                )}
                {product.is_egg_available && (
                  <button
                    type="button"
                    onClick={() => setDietaryType('egg')}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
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

            {/* Inscription (max 40 chars) */}
            {product.is_customizable && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-[0.12em]">
                    Cake Inscription (Optional)
                  </label>
                  <span className="text-[11px] text-[var(--text-espresso-muted)]">
                    {inscription.length}/40
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={40}
                  value={inscription}
                  onChange={(e) => setInscription(e.target.value)}
                  placeholder="e.g., Happy Birthday Aarav!"
                  className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-4 py-2.5 text-sm"
                />
              </div>
            )}

            {/* Photo Upload for Photo/Theme Cakes */}
            {(product.requires_photo_upload || product.requires_design_review) && (
              <div className="rounded-2xl border border-dashed border-[var(--accent-gold-warm)] bg-[var(--bg-surface-card-light)] p-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.1em]">
                  Upload Edible Photo / Design Reference (JPG, PNG, WebP ≤ 10MB)
                </p>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--border-light-subtle)] bg-white px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-cream-primary)]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadingPhoto ? 'Uploading…' : 'Choose Image File'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                  />
                </label>
                {photoError && <p className="text-xs text-[var(--accent-berry-rose)]">{photoError}</p>}
                {photoUrl && (
                  <div className="flex items-center gap-3">
                    <img src={photoUrl} alt="Uploaded preview" className="h-16 w-16 rounded-xl object-cover border" />
                    <span className="text-xs text-[var(--text-espresso-secondary)]">
                      Ready for Pastry Studio review (100% online prepayment required).
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Add-ons (Chocolates & Sweets, Candles, Toppers) */}
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold uppercase tracking-[0.12em]">
                Add Chocolates, Candles &amp; Toppers
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {addons.map((addon) => {
                  const selected = selectedAddonIds.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() =>
                        setSelectedAddonIds((prev) =>
                          prev.includes(addon.id) ? prev.filter((id) => id !== addon.id) : [...prev, addon.id],
                        )
                      }
                      className={`text-left rounded-xl border p-3 flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'border-[var(--accent-cocoa-cta)] bg-[var(--bg-cream-soft)]'
                          : 'border-[var(--border-light-subtle)] bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{resolveI18n(addon.name_i18n, locale)}</p>
                        <p className="text-[11px] text-[var(--text-espresso-muted)]">+₹{addon.price}</p>
                      </div>
                      <span
                        className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 ${
                          selected ? 'bg-[var(--accent-cocoa-cta)] border-[var(--accent-cocoa-cta)] text-white' : 'border-[var(--border-light-subtle)]'
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Same-Day Express Countdown / Studio Notice */}
            <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-2 font-semibold text-emerald-800">
                <Clock className="h-4 w-4 text-emerald-600 shrink-0" />
                {product.same_day_eligible ? (
                  <>
                    Order within <strong className="font-mono">{cutoffCountdown}</strong> hrs for today&apos;s delivery in {storeCity}
                  </>
                ) : (
                  <>Handcrafted to order · Minimum {product.lead_time_hours}h studio lead time</>
                )}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-espresso-muted)]">
                <Star className="h-3.5 w-3.5 fill-[var(--accent-gold-warm)] text-[var(--accent-gold-warm)]" />
                {product.rating_avg.toFixed(1)} ({product.review_count || 12} reviews)
              </span>
            </div>

            {/* Price & Primary CTA */}
            <div
              ref={ctaButtonRef}
              className="pt-4 border-t border-[var(--border-light-subtle)] flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="text-xs text-[var(--text-espresso-muted)] uppercase tracking-[0.1em]">
                  Total Configured Price
                </p>
                <p className="font-display text-3xl font-semibold">
                  ₹{totalUnitPrice.toLocaleString('en-IN')}
                </p>
              </div>
              <EditorialButton variant="solid-dark" withArrow onClick={handleAddToCart}>
                {t.featured.addToCart}
              </EditorialButton>
            </div>

            {/* Inline Delivery Pin-Code Checker (pre-synced with Header location) */}
            <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-4 space-y-2.5 text-xs">
              <p className="font-semibold uppercase tracking-[0.1em] flex items-center gap-1.5 text-[var(--text-espresso-primary)]">
                <MapPin className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Check Delivery Availability
              </p>
              <div className="flex gap-2">
                <input
                  value={pdpPin}
                  onChange={(e) => setPdpPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit Pin Code (e.g., 576101)"
                  className="flex-1 rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => void handlePdpPincodeCheck(pdpPin)}
                  className="rounded-xl bg-[var(--accent-cocoa-cta)] text-white px-4 py-2 text-[11px] font-semibold uppercase"
                >
                  Check
                </button>
              </div>
              {pdpPinMsg && (
                <p className={`font-medium ${pdpPinMsg.ok ? 'text-emerald-800' : 'text-[var(--accent-berry-rose)]'}`}>
                  {pdpPinMsg.text}
                </p>
              )}
            </div>

            {/* Ingredients & Allergens */}
            <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 space-y-2 text-xs text-[var(--text-espresso-secondary)]">
              <p className="font-semibold text-[var(--text-espresso-primary)] uppercase tracking-[0.1em]">
                Ingredients &amp; Care
              </p>
              <p>{resolveI18n(product.ingredients_i18n, locale)}</p>
              {product.allergens.length > 0 && (
                <p className="inline-flex items-center gap-1.5 text-[var(--accent-berry-rose)] font-medium">
                  <ShieldAlert className="h-3.5 w-3.5" /> Contains: {product.allergens.join(', ')}
                </p>
              )}
              <p>{resolveI18n(product.storage_instructions_i18n, locale)}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Cake DNA Anatomy Section */}
      {product.dna_layers.length > 0 && (
        <section className="py-16 bg-[var(--bg-cream-soft)] border-t border-[var(--border-light-subtle)]">
          <div className="editorial-container">
            <AnatomySliceMap layers={product.dna_layers} ctaHref="/create-your-cake" />
          </div>
        </section>
      )}

      {/* Verified Customer Reviews */}
      {reviews.length > 0 && (
        <section className="py-14 bg-[var(--bg-cream-soft)] border-t border-[var(--border-light-subtle)]">
          <div className="editorial-container space-y-6">
            <h2 className="font-display text-3xl font-medium uppercase">Verified Tasting Notes</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {reviews.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 space-y-2"
                >
                  <div className="flex items-center gap-1">
                    {Array.from({ length: r.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="h-3.5 w-3.5 fill-[var(--accent-gold-warm)] text-[var(--accent-gold-warm)]"
                      />
                    ))}
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-espresso-secondary)]">
                    &ldquo;{r.comment}&rdquo;
                  </p>
                  <p className="text-[11px] font-semibold">— {r.author_display_name}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Action Bar (DESIGN.md Sec 12) */}
      {showStickyMobileBar && (
        <div className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t border-[var(--border-light-subtle)] bg-[rgba(248,242,236,0.95)] backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3 shadow-2xl">
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate">{productName}</p>
            <p className="text-sm font-bold">₹{totalUnitPrice.toLocaleString('en-IN')}</p>
          </div>
          <EditorialButton variant="solid-dark" onClick={handleAddToCart}>
            Add to Cart
          </EditorialButton>
        </div>
      )}
    </StorefrontShell>
  );
}
