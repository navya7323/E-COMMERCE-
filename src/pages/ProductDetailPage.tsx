import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Upload, Star, ShieldAlert, Check, Heart, Clock, MapPin, ZoomIn, X, ChevronDown } from 'lucide-react';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { TurntableViewer } from '@/components/storefront/TurntableViewer';
import { AnatomySliceMap } from '@/components/storefront/AnatomySliceMap';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { storefrontService } from '@/lib/storefrontService';
import { calculateGstBreakdown } from '@/lib/commerceEngine';
import { useAuth } from '@/context/AuthContext';
import { useCartStore } from '@/store/useCartStore';
import { useLocationStore } from '@/store/useLocationStore';
import { useRecentlyViewedStore } from '@/store/useRecentlyViewedStore';
import { useTranslations } from '@/store/useLocaleStore';
import { resolveI18n } from '@/i18n';
import type { BusinessSettings, DeliveryZone, DietaryType, Product, ProductAddon, ProductVariant } from '@/types/database';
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
  const { user, profile } = useAuth();
  const addItem = useCartStore((s) => s.addItem);
  const { city: storeCity, state: storeState, pincode: storePin, setDeliveryLocation } = useLocationStore();
  const recordView = useRecentlyViewedStore((s) => s.recordView);

  const [product, setProduct] = useState<Product | null>(null);
  const [addons, setAddons] = useState<ProductAddon[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [bizSettings, setBizSettings] = useState<BusinessSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [gstAccordionOpen, setGstAccordionOpen] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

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
      storefrontService.getBusinessSettings(),
    ]).then(async ([prod, addonList, biz]) => {
      setProduct(prod);
      setAddons(addonList);
      setBizSettings(biz);
      setActiveGalleryIdx(0);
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
  const compareUnitMrp = selectedVariant?.compare_at_price ?? product.compare_at_price;
  const discountPct =
    compareUnitMrp && compareUnitMrp > baseUnitPrice
      ? Math.round(((compareUnitMrp - baseUnitPrice) / compareUnitMrp) * 100)
      : 0;
  const dietExtra = dietaryType === 'eggless' ? product.eggless_surcharge : 0;
  const chosenAddons = addons.filter((a) => selectedAddonIds.includes(a.id));
  const addonsSum = chosenAddons.reduce((s, a) => s + a.price, 0);
  const totalUnitPrice = baseUnitPrice + dietExtra + addonsSum;
  const gstInfo = bizSettings
    ? calculateGstBreakdown({
        settings: bizSettings,
        taxableBaseAmount: totalUnitPrice,
        deliveryState: storeState,
      })
    : null;
  const isOutOfStock = product.stock_remaining !== null && product.stock_remaining <= 0;

  const galleryList = Array.from(
    new Set(
      [
        selectedVariant?.image_url,
        ...(product.gallery_urls ?? []),
        product.primary_image_url,
      ].filter((u): u is string => Boolean(u && u.trim().length > 0)),
    ),
  );
  const orderedFrames =
    galleryList.length > 0
      ? [
          galleryList[activeGalleryIdx % galleryList.length]!,
          ...galleryList.filter((_, i) => i !== activeGalleryIdx % galleryList.length),
        ]
      : product.turntable_frames;

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!product || !reviewComment.trim()) return;
    setSubmittingReview(true);
    setReviewFeedback(null);
    try {
      const res = await storefrontService.submitProductReview({
        productId: product.id,
        userId: user?.id,
        authorName: reviewAuthor.trim() || profile?.full_name || 'Verified Connoisseur',
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviewFeedback(res.message);
      setReviewComment('');
    } catch (err) {
      setReviewFeedback(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  }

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
      hsnCode: product.hsn_code,
      gstRatePct: product.gst_rate_override,
      isTaxInclusive: product.is_tax_inclusive,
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
          {/* Left: 360° Interactive Viewer + Gallery Strip + Lightbox */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 rounded-3xl bg-[var(--bg-cream-soft)] border border-[var(--border-light-subtle)] p-6 md:p-10 space-y-5">
            <div className="flex justify-end">
              {orderedFrames[0] && (
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-light-subtle)] bg-white px-3 py-1 text-[11px] font-semibold text-[var(--text-espresso-secondary)] hover:border-[var(--accent-gold-warm)]"
                >
                  <ZoomIn className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Zoom Photo
                </button>
              )}
            </div>

            <TurntableViewer
              frames={orderedFrames}
              fallbackImage={orderedFrames[0] || product.primary_image_url}
              productName={productName}
              slugOrFlavor={product.slug}
            />

            {galleryList.length > 1 && (
              <div className="flex items-center justify-center gap-2.5 flex-wrap pt-2 border-t border-[var(--border-light-subtle)]">
                {galleryList.map((imgUrl, idx) => (
                  <button
                    key={imgUrl}
                    type="button"
                    onClick={() => setActiveGalleryIdx(idx)}
                    aria-label={`View gallery photo ${idx + 1}`}
                    className={`h-14 w-14 rounded-xl overflow-hidden border-2 transition-all ${
                      activeGalleryIdx % galleryList.length === idx
                        ? 'border-[var(--accent-cocoa-cta)] scale-105 shadow-sm'
                        : 'border-[var(--border-light-subtle)] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={imgUrl} alt={`${productName} angle ${idx + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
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

            {/* Price, MRP Discount, Stock Status & GST Breakdown */}
            <div
              ref={ctaButtonRef}
              className="pt-4 border-t border-[var(--border-light-subtle)] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs text-[var(--text-espresso-muted)] uppercase tracking-[0.1em]">
                      Total Configured Price
                    </p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                        isOutOfStock
                          ? 'bg-[var(--accent-berry-rose)]/15 text-[var(--accent-berry-rose)]'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {isOutOfStock
                        ? 'Out of Stock'
                        : product.stock_remaining && product.stock_remaining <= 5
                          ? `Only ${product.stock_remaining} slots left today`
                          : 'In Stock · Freshly Baked'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <p className="font-display text-3xl font-semibold">
                      ₹{totalUnitPrice.toLocaleString('en-IN')}
                    </p>
                    {compareUnitMrp && compareUnitMrp > baseUnitPrice && (
                      <>
                        <span className="text-sm line-through text-[var(--text-espresso-muted)]">
                          ₹{compareUnitMrp.toLocaleString('en-IN')}
                        </span>
                        <span className="rounded-full bg-[var(--accent-gold-warm)]/20 px-2 py-0.5 text-[11px] font-bold text-[var(--accent-cocoa-cta)]">
                          {discountPct}% OFF
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <EditorialButton
                  variant="solid-dark"
                  withArrow
                  disabled={isOutOfStock}
                  onClick={handleAddToCart}
                >
                  {isOutOfStock ? 'Unavailable Today' : t.featured.addToCart}
                </EditorialButton>
              </div>

              {gstInfo && (
                <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-white/80 px-4 py-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setGstAccordionOpen((o) => !o)}
                    className="w-full flex items-center justify-between font-medium text-[var(--text-espresso-secondary)]"
                  >
                    <span>
                      {gstInfo.isGstApplied
                        ? `Incl. GST Breakdown (${bizSettings?.default_gst_rate_pct ?? 5}% · HSN ${product.hsn_code || '1905'})`
                        : `Tax Breakdown (GST Exempt / Non-Registered Mode · HSN ${product.hsn_code || '1905'})`}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${gstAccordionOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {gstAccordionOpen && (
                    <div className="mt-2 pt-2 border-t border-dashed border-[var(--border-light-subtle)] space-y-1 text-[11px] text-[var(--text-espresso-secondary)]">
                      <div className="flex justify-between">
                        <span>Taxable Base Value</span>
                        <span>₹{gstInfo.taxableValue.toLocaleString('en-IN')}</span>
                      </div>
                      {gstInfo.isGstApplied ? (
                        gstInfo.isInterstate ? (
                          <div className="flex justify-between">
                            <span>IGST ({bizSettings?.default_gst_rate_pct ?? 5}%)</span>
                            <span>₹{gstInfo.igstAmount.toLocaleString('en-IN')}</span>
                          </div>
                        ) : (
                          <>
                            <div className="flex justify-between">
                              <span>CGST ({(bizSettings?.default_gst_rate_pct ?? 5) / 2}%)</span>
                              <span>₹{gstInfo.cgstAmount.toLocaleString('en-IN')}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>SGST ({(bizSettings?.default_gst_rate_pct ?? 5) / 2}%)</span>
                              <span>₹{gstInfo.sgstAmount.toLocaleString('en-IN')}</span>
                            </div>
                          </>
                        )
                      ) : (
                        <p className="text-[var(--text-espresso-muted)]">
                          Business GST is disabled in Admin Business Settings (₹0.00 tax).
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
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

      {/* Verified Customer Reviews & Submission */}
      <section className="py-14 bg-[var(--bg-cream-soft)] border-t border-[var(--border-light-subtle)]">
        <div className="editorial-container space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-medium uppercase">Verified Tasting Notes</h2>
            <p className="text-xs text-[var(--text-espresso-muted)]">
              Reviews are curated by our Pastry Studio before publishing.
            </p>
          </div>

          {reviews.length > 0 && (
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
          )}

          <form
            onSubmit={handleSubmitReview}
            className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4 max-w-2xl"
          >
            <h3 className="font-display text-xl font-medium">Share Your Tasting Review</h3>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => setReviewRating(starVal)}
                    aria-label={`Rate ${starVal} stars`}
                    className="p-0.5"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        starVal <= reviewRating
                          ? 'fill-[var(--accent-gold-warm)] text-[var(--accent-gold-warm)]'
                          : 'text-[var(--text-espresso-muted)]'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <input
                value={reviewAuthor}
                onChange={(e) => setReviewAuthor(e.target.value)}
                placeholder={profile?.full_name || 'Your Name'}
                className="flex-1 min-w-[180px] rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-xs"
              />
            </div>
            <textarea
              required
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder={`How was ${productName}? Describe texture, sweetness, and celebration moment...`}
              className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 text-xs"
            />
            {reviewFeedback && (
              <p className="text-xs font-medium text-emerald-800">{reviewFeedback}</p>
            )}
            <EditorialButton type="submit" variant="solid-dark" disabled={submittingReview}>
              {submittingReview ? 'Submitting…' : 'Submit Review for Approval'}
            </EditorialButton>
          </form>
        </div>
      </section>

      {/* Photo Lightbox Modal */}
      {zoomOpen && orderedFrames[0] && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="relative max-w-2xl w-full rounded-3xl bg-[var(--bg-cream-soft)] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close zoom photo"
              className="absolute top-4 right-4 h-9 w-9 rounded-full bg-white border border-[var(--border-light-subtle)] flex items-center justify-center"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={orderedFrames[0]}
              alt={productName}
              className="w-full max-h-[75vh] object-contain rounded-2xl"
            />
          </div>
        </div>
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
