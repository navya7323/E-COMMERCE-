import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Check,
  ChevronDown,
  Clock,
  Flame,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Star,
  Tag,
} from 'lucide-react';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { FlavorPillRail, type FlavorPillOption } from '@/components/storefront/FlavorPillRail';
import { MoodArchCard } from '@/components/storefront/MoodArchCard';
import { TurntableViewer } from '@/components/storefront/TurntableViewer';
import { Magic360Image, useMagic360Spin } from '@/components/storefront/Magic360Stage';
import { AnatomySliceMap } from '@/components/storefront/AnatomySliceMap';
import { ProductCard } from '@/components/storefront/ProductCard';
import { QuickCakeModal } from '@/components/storefront/QuickCakeModal';
import { AssemblyStageArt, inferFlavorTheme, SculpturalCakeArt } from '@/components/storefront/PatisserieArt';
import { WaveDivider } from '@/components/ui/WaveDivider';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { storefrontService } from '@/lib/storefrontService';
import { useAuth } from '@/context/AuthContext';
import { useCartStore } from '@/store/useCartStore';
import { useLocationStore } from '@/store/useLocationStore';
import { useTranslations } from '@/store/useLocaleStore';
import { resolveI18n } from '@/i18n';
import type { Category, Coupon, DeliveryZone, Mood, Product } from '@/types/database';
import type { ReviewItem } from '@/types/admin';

gsap.registerPlugin(ScrollTrigger);

const DEFAULT_HERO_FLAVORS: FlavorPillOption[] = [
  { id: 'chocolate', label: 'Truffle', slug: 'truffle', imageUrl: null },
  { id: 'hazelnut', label: 'Hazelnutela', slug: 'hazelnutela', imageUrl: null },
  { id: 'red-velvet', label: 'Red Velvet', slug: 'red-velvet', imageUrl: null },
  { id: 'strawberry', label: 'Fruit of Forest', slug: 'fruit-of-forest', imageUrl: null },
];

const UDUPI_AREAS = [
  'Adi Udupi',
  'Ambalpady',
  'Brahmagiri',
  'Doddanagudde',
  'Indrali',
  'Kadiyali',
  'Kalsanka',
  'Kunjibettu',
  'Malpe',
  'Manipal',
  'Parkala',
];

const DELIVERY_FAQS = [
  {
    q: 'Do you offer same-day and midnight cake delivery in Udupi & Manipal?',
    a: 'Yes. Freshly baked signature cakes, brownies, cupcakes, and chocolate hampers qualify for same-day 4-hour delivery as well as midnight delivery slots (11:00 PM – 12:00 AM) across Udupi, Manipal, Mangaluru, Mysuru, and Bengaluru.',
  },
  {
    q: 'Are 100% eggless cakes available across your menu?',
    a: 'Yes. All signature truffle, vanilla bean, red velvet, hazelnut praline, brownie, cupcake, and custom cakes are crafted 100% eggless by default, with classic egg sponge options selectable on cake pages.',
  },
  {
    q: 'Can I add a custom birthday message or edible photo to my cake?',
    a: 'Every standard cake includes a complimentary 40-character inscription message. Photo Cakes and Sculpted Theme Cakes also support high-resolution image uploads reviewed by our Pastry Studio prior to baking.',
  },
  {
    q: 'When is Cash on Delivery (COD) available?',
    a: 'Cash on Delivery is available across COD-supported pin codes for standard catalog orders strictly under ₹2,000. Custom Photo/Theme cakes and bespoke multi-tier creations require online prepayment.',
  },
];

export function LandingPage() {
  const { t, locale } = useTranslations();
  const { user } = useAuth();
  const addItem = useCartStore((s) => s.addItem);
  const { city, pincode, setDeliveryLocation } = useLocationStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [moods, setMoods] = useState<Mood[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [quickCakeProduct, setQuickCakeProduct] = useState<Product | null>(null);
  const [copiedPromo, setCopiedPromo] = useState<string | null>(null);
  const [activeFlavorId, setActiveFlavorId] = useState<string>('chocolate');
  const [reviewPage, setReviewPage] = useState(0);
  const heroSpin = useMagic360Spin(0);

  const assemblySectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    Promise.all([
      storefrontService.getProducts(),
      storefrontService.getCategories(),
      storefrontService.getMoods(),
      storefrontService.getApprovedReviews(),
      storefrontService.listPublicCoupons(),
      storefrontService.listActiveDeliveryZones(),
      storefrontService.getCustomerProfileData(user?.id),
    ]).then(([prods, cats, moodList, revList, couponList, zoneRes, prof]) => {
      setProducts(prods);
      setCategories(cats.filter((c) => !c.parent_id));
      setMoods(moodList);
      setReviews(revList);
      setCoupons(couponList);
      setZones(zoneRes.zones);
      setWishlistIds(prof.wishlistIds);
    });
  }, [user?.id]);

  async function handleToggleWishlist(productId: string) {
    const updated = await storefrontService.toggleWishlist(productId, user?.id);
    setWishlistIds(updated);
  }

  function handleQuickAddProduct(product: Product) {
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
      addons: [],
    });
  }

  function handleCopyPromo(code: string) {
    if (navigator.clipboard) void navigator.clipboard.writeText(code);
    setCopiedPromo(code);
    setTimeout(() => setCopiedPromo(null), 1800);
  }

  // Band 4 GSAP ScrollTrigger sequential assembly illumination
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !assemblySectionRef.current) return;

    const ctx = gsap.context(() => {
      const steps = gsap.utils.toArray<HTMLElement>('.assembly-step-card');
      const arrows = gsap.utils.toArray<HTMLElement>('.assembly-step-arrow');
      if (steps.length === 0) return;

      gsap.set(steps, { opacity: 0.35, scale: 0.95 });
      gsap.set(arrows, { opacity: 0.25 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: assemblySectionRef.current,
          start: 'top 65%',
          end: 'bottom 70%',
          scrub: 0.6,
        },
      });

      steps.forEach((step, idx) => {
        tl.to(step, { opacity: 1, scale: 1, duration: 0.4, ease: 'power2.out' }, idx * 0.25);
        const arrow = arrows[idx];
        if (arrow) {
          tl.to(arrow, { opacity: 1, x: 4, duration: 0.3 }, idx * 0.25 + 0.1);
        }
      });
    }, assemblySectionRef);

    return () => ctx.revert();
  }, []);

  const heroFlavors: FlavorPillOption[] = DEFAULT_HERO_FLAVORS.map((fallback) => {
    const matched = products.find((p) => p.slug === fallback.slug);
    return {
      ...fallback,
      imageUrl: matched?.primary_image_url ?? null,
    };
  });

  const activeHeroFlavor = heroFlavors.find((f) => f.id === activeFlavorId) ?? heroFlavors[0]!;
  const heroMatchedProduct = products.find((p) => p.slug === activeHeroFlavor.slug);
  const featuredProduct = products.find((p) => p.is_featured) ?? products[0];

  const dnaLayers = featuredProduct?.dna_layers ?? [];
  const visibleReviews =
    reviews.length > 0
      ? reviews.slice(reviewPage * 3, reviewPage * 3 + 3)
      : [];

  function handleAddFeaturedToCart() {
    if (!featuredProduct) return;
    const firstVariant = featuredProduct.variants?.[0];
    addItem({
      productId: featuredProduct.id,
      slug: featuredProduct.slug,
      name: resolveI18n(featuredProduct.name_i18n, locale) || featuredProduct.name_en,
      imageUrl: featuredProduct.primary_image_url,
      variantId: firstVariant?.id ?? null,
      variantLabel: firstVariant?.label ?? '500g',
      dietaryType: 'eggless',
      unitPrice: firstVariant?.price ?? featuredProduct.base_price,
      egglessSurcharge: featuredProduct.eggless_surcharge,
      quantity: 1,
      requiresDesignReview: featuredProduct.requires_design_review,
      allowsCod: featuredProduct.allows_cod,
      addons: [],
    });
  }

  return (
    <StorefrontShell transparentNav hideDefaultFooter>
      {/* ====================================================================
          BAND 1: HERO SHOWCASE (#F4ECE4)
          ==================================================================== */}
      <section className="relative bg-[var(--bg-cream-primary)] pt-10 pb-20 md:pt-14 md:pb-28 overflow-hidden">
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Editorial Copy (5 cols) */}
          <div className="lg:col-span-5 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-light-subtle)] bg-white/80 px-3.5 py-1.5 text-[11px] font-semibold text-[var(--text-espresso-secondary)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" />
              <span>
                Freshly Baked in {city} ({pincode}) · Same-Day &amp; Midnight Delivery
              </span>
            </div>
            <p className="eyebrow-label text-[var(--text-espresso-muted)]">{t.hero.eyebrow}</p>
            <h1 className="display-h1 text-[var(--text-espresso-primary)]">
              {t.hero.headlineLine1}
              <br />
              {t.hero.headlineLine2}
            </h1>
            <p className="max-w-md mx-auto lg:mx-0 text-[14px] leading-[1.6] text-[var(--text-espresso-secondary)]">
              {t.hero.subcopy}
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-5">
              <a
                href="#mood-strip"
                className="group inline-flex items-center gap-3 text-[11px] font-medium tracking-[0.14em] uppercase text-[var(--text-espresso-primary)]"
              >
                <span className="h-9 w-9 rounded-full border border-[var(--border-light-subtle)] flex items-center justify-center group-hover:bg-[var(--accent-cocoa-cta)] group-hover:text-white transition-colors">
                  <ArrowDown className="h-3.5 w-3.5" />
                </span>
                <span>{t.hero.scrollToExplore}</span>
              </a>

              <Link
                to={`/cakes/${activeHeroFlavor.slug}`}
                className="text-[11px] font-semibold tracking-[0.14em] uppercase underline underline-offset-4 text-[var(--text-espresso-secondary)] hover:text-[var(--text-espresso-primary)]"
              >
                View {activeHeroFlavor.label} →
              </Link>
            </div>
          </div>

          {/* Center Hero Cake Pedestal + Right Flavor Rail (7 cols) */}
          <div className="lg:col-span-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 flex justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeHeroFlavor.id}
                  initial={{ opacity: 0, rotate: -12, scale: 0.96 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 8, scale: 0.96 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  onDoubleClick={() => heroSpin.triggerSpin(1050, 360)}
                  title="Double click to see the 360° magic"
                  className="w-full max-w-[380px] cursor-pointer select-none"
                >
                  {heroMatchedProduct?.primary_image_url ? (
                    <Magic360Image
                      frontSrc={heroMatchedProduct.primary_image_url}
                      backSrc={heroMatchedProduct.gallery_urls?.[1] || heroMatchedProduct.primary_image_url}
                      alt={activeHeroFlavor.label}
                      angle={heroSpin.angle}
                      isMagicActive={heroSpin.isSpinning}
                      fetchPriority="high"
                      imgClassName="w-full h-auto max-h-[360px] rounded-3xl object-contain mx-auto drop-shadow-[0_24px_32px_rgba(35,20,14,0.16)]"
                    />
                  ) : (
                    <div
                      style={{ transform: `perspective(1100px) rotateY(${heroSpin.angle}deg)` }}
                    >
                      <SculpturalCakeArt
                        theme={inferFlavorTheme(activeHeroFlavor.id)}
                        showMagicSparkles={heroSpin.isSpinning}
                        className="w-full"
                      />
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="lg:col-span-4 flex flex-col items-center lg:items-end gap-4">
              <div aria-hidden="true" className="hidden lg:flex flex-col items-end pr-4">
                <span className="script-annotation text-[var(--text-espresso-secondary)]">
                  {t.hero.scriptNote}
                </span>
                <svg viewBox="0 0 60 36" className="w-12 h-8 text-[var(--text-espresso-muted)] -mt-1">
                  <path
                    d="M42,4 Q20,16 14,32"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  />
                  <path d="M10,27 L14,33 L20,28" fill="none" stroke="currentColor" strokeWidth="1.2" />
                </svg>
              </div>

              <div className="w-full lg:w-auto">
                <FlavorPillRail
                  flavors={heroFlavors}
                  activeId={activeFlavorId}
                  onSelect={setActiveFlavorId}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          LIVE OFFERS & CURATED CATEGORY SHELVES (Quick Bakery Ordering Flow)
          ==================================================================== */}
      <section className="bg-[var(--bg-cream-primary)] py-14 md:py-20 border-t border-[var(--border-light-subtle)]/50">
        <div className="editorial-container space-y-14">
          {/* Active Offers Strip */}
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <p className="eyebrow-label text-[var(--text-espresso-muted)]">
                Studio Offers · Cake Delivery in {city}
              </p>
              <Link
                to="/our-cakes?express=true"
                className="text-xs font-semibold text-[var(--accent-gold-warm)] hover:underline inline-flex items-center gap-1"
              >
                <Clock className="h-3.5 w-3.5" /> Browse Express Same-Day Cakes →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(coupons.length > 0
                ? coupons
                : [
                    {
                      id: 'promo-1',
                      code: 'FIRSTSLICE',
                      description: '10% off first celebration order',
                      discount_type: 'percent' as const,
                      discount_value: 10,
                      max_discount: 250,
                      min_order_amount: 799,
                      first_order_only: false,
                      usage_limit: null,
                      used_count: 0,
                      valid_from: '',
                      valid_until: null,
                      is_active: true,
                    },
                  ]
              ).map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-[var(--accent-gold-warm)]/35 bg-[var(--bg-surface-card-light)] p-4 flex flex-col justify-between gap-3 shadow-card-subtle"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-2xl font-semibold text-[var(--text-espresso-primary)]">
                        {c.discount_type === 'percent' ? `${c.discount_value}% OFF` : `₹${c.discount_value} OFF`}
                      </p>
                      <p className="text-xs text-[var(--text-espresso-secondary)] mt-0.5">
                        {c.description || `On orders above ₹${c.min_order_amount.toLocaleString('en-IN')}`}
                      </p>
                    </div>
                    <Tag className="h-4 w-4 text-[var(--accent-gold-warm)] shrink-0" />
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-dashed border-[var(--border-light-subtle)]">
                    <button
                      type="button"
                      onClick={() => handleCopyPromo(c.code)}
                      className="rounded-lg border border-dashed border-[var(--accent-cocoa-cta)]/50 bg-[var(--bg-cream-primary)] px-2.5 py-1 text-[11px] font-bold tracking-[0.1em]"
                    >
                      {copiedPromo === c.code ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <Check className="h-3 w-3" /> COPIED
                        </span>
                      ) : (
                        c.code
                      )}
                    </button>
                    <Link
                      to="/our-cakes"
                      className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-cocoa-cta)] hover:underline"
                    >
                      Shop Now →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Curated Category Showcases (4 Cards per Row with View All) */}
          {categories.map((cat) => {
            const catProducts = products.filter((p) => p.category_id === cat.id).slice(0, 4);
            if (catProducts.length === 0) return null;
            const catLabel = resolveI18n(cat.name_i18n, locale) || cat.name_en;
            return (
              <div key={cat.id} className="space-y-5">
                <div className="flex items-end justify-between gap-4 border-b border-[var(--border-light-subtle)] pb-3">
                  <div>
                    <p className="eyebrow-label text-[var(--text-espresso-muted)]">
                      {catLabel} in {city}
                    </p>
                    <h2 className="display-h2 mt-0.5">{catLabel}</h2>
                  </div>
                  <Link
                    to={`/our-cakes?category=${cat.slug}`}
                    className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent-cocoa-cta)] hover:text-[var(--accent-gold-warm)] inline-flex items-center gap-1"
                  >
                    View All <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {catProducts.map((prod) => (
                    <ProductCard
                      key={prod.id}
                      product={prod}
                      isWished={wishlistIds.includes(prod.id)}
                      onToggleWishlist={handleToggleWishlist}
                      onQuickAdd={handleQuickAddProduct}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <WaveDivider fromColor="var(--bg-cream-primary)" toColor="var(--bg-espresso-deep)" direction="left-down" />

      {/* ====================================================================
          BAND 2: MOOD-BASED CURATION STRIP (#24140E)
          ==================================================================== */}
      <section id="mood-strip" className="bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] py-16 md:py-24">
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-3 space-y-3">
            <p className="eyebrow-label text-[var(--accent-gold-warm)]">{t.mood.eyebrow}</p>
            <h2 className="display-h2">{t.mood.title}</h2>
            <p className="text-[14px] leading-[1.6] text-[var(--text-cream-secondary)] max-w-xs">
              {t.mood.subtitle}
            </p>
          </div>

          <div className="lg:col-span-9">
            <div className="flex sm:grid sm:grid-cols-2 xl:grid-cols-4 gap-5 overflow-x-auto sm:overflow-visible pb-4 sm:pb-0 snap-x snap-mandatory">
              {moods.map((mood) => (
                <div key={mood.id} className="snap-start">
                  <MoodArchCard
                    variant={mood.variant}
                    imageUrl={mood.image_url}
                    slug={mood.slug}
                    title={resolveI18n(mood.title_i18n, locale)}
                    href={`/our-cakes?mood=${mood.slug}`}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <WaveDivider fromColor="var(--bg-espresso-deep)" toColor="var(--bg-cream-primary)" direction="right-down" />

      {/* ====================================================================
          BAND 3: FEATURED PRODUCT SPOTLIGHT (#F4ECE4)
          ==================================================================== */}
      <section className="relative bg-[var(--bg-cream-primary)] py-16 md:py-24 overflow-hidden">
        {/* Oversized Atmospheric Watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 bottom-6 text-center font-display text-[72px] md:text-[130px] leading-none tracking-[0.06em] uppercase text-[var(--watermark-ink)]"
        >
          {featuredProduct?.hero_watermark_word || 'CHOCOLATE'}
        </div>

        {/* Faint Botanical Corner Line Art */}
        <svg
          aria-hidden="true"
          viewBox="0 0 180 180"
          className="pointer-events-none absolute right-2 bottom-2 w-40 h-40 opacity-[0.12] text-[var(--text-espresso-primary)]"
        >
          <path d="M160,170 C130,120 90,90 30,70" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <ellipse cx="75" cy="86" rx="22" ry="9" transform="rotate(-24 75 86)" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <ellipse cx="118" cy="120" rx="26" ry="10" transform="rotate(-40 118 120)" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="34" cy="68" r="14" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>

        <div className="editorial-container relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left: Interactive 360° Turntable */}
          <div className="lg:col-span-5">
            {featuredProduct && (
              <TurntableViewer
                frames={featuredProduct.turntable_frames}
                fallbackImage={featuredProduct.primary_image_url}
                productName={resolveI18n(featuredProduct.name_i18n, locale) || featuredProduct.name_en}
                slugOrFlavor={featuredProduct.slug}
              />
            )}
          </div>

          {/* Center: Featured Cake Details */}
          <div className="lg:col-span-4 space-y-4">
            <p className="eyebrow-label text-[var(--text-espresso-muted)]">{t.featured.eyebrow}</p>
            <h2 className="display-h2 text-[var(--text-espresso-primary)]">
              {featuredProduct
                ? resolveI18n(featuredProduct.name_i18n, locale) || featuredProduct.name_en
                : 'CHOCOLATE TRUFFLE'}
            </h2>
            <p className="font-sans text-[14px] font-semibold text-[var(--text-espresso-primary)]">
              {featuredProduct ? resolveI18n(featuredProduct.short_tagline_i18n, locale) : 'Rich. Smooth. Irresistible.'}
            </p>
            <p className="text-[14px] leading-[1.6] text-[var(--text-espresso-secondary)]">
              {featuredProduct ? resolveI18n(featuredProduct.description_i18n, locale) : ''}
            </p>
            <p className="text-[18px] font-semibold text-[var(--text-espresso-primary)] pt-1">
              ₹{(featuredProduct?.base_price ?? 650).toLocaleString('en-IN')}{' '}
              <span className="text-sm font-normal text-[var(--text-espresso-secondary)]">
                {t.featured.onwards}
              </span>
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <EditorialButton variant="solid-dark" withArrow onClick={handleAddFeaturedToCart}>
                {t.featured.addToCart}
              </EditorialButton>
              {featuredProduct && (
                <Link
                  to={`/cakes/${featuredProduct.slug}`}
                  className="text-xs font-semibold uppercase tracking-[0.12em] underline underline-offset-4 text-[var(--text-espresso-secondary)] hover:text-[var(--text-espresso-primary)]"
                >
                  Customize Weight &amp; Message
                </Link>
              )}
            </div>
          </div>

          {/* Right: Trust Badges */}
          <div className="lg:col-span-3 space-y-6">
            {[
              { icon: Award, label: t.featured.badgeIngredients },
              { icon: Flame, label: t.featured.badgeBakedDaily },
              { icon: Sparkles, label: t.featured.badgeCustomisable },
            ].map((badge) => {
              const Icon = badge.icon;
              return (
                <div key={badge.label} className="flex items-center gap-3.5">
                  <span className="h-9 w-9 shrink-0 rounded-full border border-[rgba(35,20,14,0.18)] flex items-center justify-center text-[var(--text-espresso-primary)]">
                    <Icon className="h-4 w-4 stroke-[1.5]" />
                  </span>
                  <span className="text-[12px] font-medium leading-snug text-[var(--text-espresso-secondary)]">
                    {badge.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ====================================================================
          LIVE OFFERS & CURATED CATEGORY SHELVES (Quick Bakery Ordering Flow)
          ==================================================================== */}
      <section className="bg-[var(--bg-cream-primary)] py-14 md:py-20 border-t border-[var(--border-light-subtle)]/50">
        <div className="editorial-container space-y-14">
          {/* Active Offers Strip */}
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <p className="eyebrow-label text-[var(--text-espresso-muted)]">
                Studio Offers · Cake Delivery in {city}
              </p>
              <Link
                to="/our-cakes?express=true"
                className="text-xs font-semibold text-[var(--accent-gold-warm)] hover:underline inline-flex items-center gap-1"
              >
                <Clock className="h-3.5 w-3.5" /> Browse Express Same-Day Cakes →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(coupons.length > 0
                ? coupons
                : [
                    {
                      id: 'promo-1',
                      code: 'FIRSTSLICE',
                      description: '10% off first celebration order',
                      discount_type: 'percent' as const,
                      discount_value: 10,
                      max_discount: 250,
                      min_order_amount: 799,
                      first_order_only: false,
                      usage_limit: null,
                      used_count: 0,
                      valid_from: '',
                      valid_until: null,
                      is_active: true,
                    },
                  ]
              ).map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-[var(--accent-gold-warm)]/35 bg-[var(--bg-surface-card-light)] p-4 flex flex-col justify-between gap-3 shadow-card-subtle"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-2xl font-semibold text-[var(--text-espresso-primary)]">
                        {c.discount_type === 'percent' ? `${c.discount_value}% OFF` : `₹${c.discount_value} OFF`}
                      </p>
                      <p className="text-xs text-[var(--text-espresso-secondary)] mt-0.5">
                        {c.description || `On orders above ₹${c.min_order_amount.toLocaleString('en-IN')}`}
                      </p>
                    </div>
                    <Tag className="h-4 w-4 text-[var(--accent-gold-warm)] shrink-0" />
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-dashed border-[var(--border-light-subtle)]">
                    <button
                      type="button"
                      onClick={() => handleCopyPromo(c.code)}
                      className="rounded-lg border border-dashed border-[var(--accent-cocoa-cta)]/50 bg-[var(--bg-cream-primary)] px-2.5 py-1 text-[11px] font-bold tracking-[0.1em]"
                    >
                      {copiedPromo === c.code ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <Check className="h-3 w-3" /> COPIED
                        </span>
                      ) : (
                        c.code
                      )}
                    </button>
                    <Link
                      to="/our-cakes"
                      className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent-cocoa-cta)] hover:underline"
                    >
                      Shop Now →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Curated Category Showcases (4 Cards per Row with View All) */}
          {categories.map((cat) => {
            const catProducts = products.filter((p) => p.category_id === cat.id).slice(0, 4);
            if (catProducts.length === 0) return null;
            const catLabel = resolveI18n(cat.name_i18n, locale) || cat.name_en;
            return (
              <div key={cat.id} className="space-y-5">
                <div className="flex items-end justify-between gap-4 border-b border-[var(--border-light-subtle)] pb-3">
                  <div>
                    <p className="eyebrow-label text-[var(--text-espresso-muted)]">
                      {catLabel} in {city}
                    </p>
                    <h2 className="display-h2 mt-0.5">{catLabel}</h2>
                  </div>
                  <Link
                    to={`/our-cakes?category=${cat.slug}`}
                    className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent-cocoa-cta)] hover:text-[var(--accent-gold-warm)] inline-flex items-center gap-1"
                  >
                    View All <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {catProducts.map((prod) => (
                    <ProductCard
                      key={prod.id}
                      product={prod}
                      isWished={wishlistIds.includes(prod.id)}
                      onToggleWishlist={handleToggleWishlist}
                      onQuickAdd={handleQuickAddProduct}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <WaveDivider fromColor="var(--bg-cream-primary)" toColor="var(--bg-espresso-deep)" direction="left-down" />

      {/* ====================================================================
          BAND 4: SEQUENTIAL ASSEMBLY STORYTELLING (#24140E)
          ==================================================================== */}
      <section
        ref={assemblySectionRef}
        className="bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] py-16 md:py-24"
      >
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-3 space-y-4">
            <h2 className="display-h2">{t.assembly.title}</h2>
            <p className="text-[14px] leading-[1.6] text-[var(--text-cream-secondary)]">
              {t.assembly.subtitle}
            </p>
            <div className="pt-2 inline-flex items-center gap-2 text-[10px] tracking-[0.18em] uppercase text-[var(--text-cream-muted)]">
              <ArrowDown className="h-3.5 w-3.5" />
              <span>{t.assembly.scrollLabel}</span>
            </div>
          </div>

          <div className="lg:col-span-9">
            <div className="flex md:grid md:grid-cols-2 xl:grid-cols-4 gap-6 overflow-x-auto md:overflow-visible pb-4 md:pb-0 snap-x snap-mandatory">
              {t.assembly.steps.map((step, idx) => (
                <div key={step.number} className="assembly-step-card relative snap-start shrink-0 w-[220px] md:w-auto flex flex-col items-start">
                  <div className="w-full rounded-2xl bg-[var(--bg-espresso-card)]/60 border border-[var(--border-dark-subtle)] p-4 mb-4">
                    <AssemblyStageArt stage={(idx + 1) as 1 | 2 | 3 | 4} />
                  </div>
                  <span className="text-[11px] font-semibold tracking-[0.14em] text-[var(--text-cream-muted)]">
                    {step.number}
                  </span>
                  <h3 className="font-sans text-[15px] font-semibold mt-1 text-[var(--text-cream-primary)]">
                    {step.title}
                  </h3>
                  <p className="text-[13px] leading-relaxed text-[var(--text-cream-secondary)] mt-1">
                    {step.description}
                  </p>
                  {idx < 3 && (
                    <ArrowRight
                      aria-hidden="true"
                      className="assembly-step-arrow hidden xl:block absolute -right-4 top-20 h-4 w-4 text-[var(--text-cream-muted)]"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <WaveDivider fromColor="var(--bg-espresso-deep)" toColor="var(--bg-cream-soft)" direction="right-down" />

      {/* ====================================================================
          BAND 5: EXPLODED INGREDIENT ANATOMY ("THE CAKE DNA", #F8F2EC)
          ==================================================================== */}
      <section className="bg-[var(--bg-cream-soft)] py-16 md:py-24">
        <div className="editorial-container">
          <AnatomySliceMap
            layers={dnaLayers}
            ctaHref={featuredProduct ? `/cakes/${featuredProduct.slug}` : '/our-cakes'}
          />
        </div>
      </section>

      {/* ====================================================================
          BAND 6: TESTIMONIALS CAROUSEL (#F8F2EC)
          ==================================================================== */}
      <section className="bg-[var(--bg-cream-soft)] pb-20 md:pb-28 pt-6 border-t border-[var(--border-light-subtle)]/50">
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-3 space-y-5">
            <h2 className="font-display text-3xl md:text-[34px] font-medium leading-tight uppercase text-[var(--text-espresso-primary)]">
              {t.testimonials.title}
            </h2>
            <div className="flex items-center gap-3">
              <EditorialButton
                variant="circle-light"
                aria-label="Previous testimonials"
                onClick={() => setReviewPage((p) => Math.max(0, p - 1))}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </EditorialButton>
              <EditorialButton
                variant="circle-light"
                aria-label="Next testimonials"
                onClick={() =>
                  setReviewPage((p) => ((p + 1) * 3 < reviews.length ? p + 1 : 0))
                }
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </EditorialButton>
            </div>
          </div>

          <div className="lg:col-span-9 flex md:grid md:grid-cols-3 gap-5 overflow-x-auto md:overflow-visible pb-3 md:pb-0 snap-x snap-mandatory">
            {visibleReviews.map((rev) => (
              <article
                key={rev.id}
                className="snap-start shrink-0 w-[260px] md:w-auto rounded-[14px] bg-[var(--bg-surface-card-light)] border border-[rgba(35,20,14,0.06)] p-[18px] shadow-card-subtle flex items-start gap-3.5"
              >
                <div className="h-8 w-8 shrink-0 rounded-full bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] text-xs font-semibold flex items-center justify-center">
                  {rev.author_display_name.charAt(0)}
                </div>
                <div className="space-y-2">
                  <p className="text-[12px] leading-relaxed text-[var(--text-espresso-secondary)]">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                  <p className="text-[11px] italic text-[var(--text-espresso-muted)]">
                    — {rev.author_display_name}
                  </p>
                  <div className="flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="h-3 w-3 fill-[var(--accent-gold-warm)] text-[var(--accent-gold-warm)]"
                      />
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          LOCAL SERVICE AREAS & DELIVERY FAQs (#F4ECE4)
          ==================================================================== */}
      <section className="bg-[var(--bg-cream-primary)] py-16 md:py-20 border-t border-[var(--border-light-subtle)]">
        <div className="editorial-container space-y-12">
          {/* Personalized Banner */}
          <div className="rounded-3xl bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="eyebrow-label text-[var(--accent-gold-warm)]">
                Your Photo, Your Cake · Make It Personal
              </p>
              <h2 className="display-h2">Create Your Bespoke Celebration Cake</h2>
              <p className="text-xs md:text-sm text-[var(--text-cream-secondary)]">
                Upload your edible photo artwork or pick tiers, sponge, fillings, and palette in our studio builder.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/our-cakes?category=photo-cakes">
                <EditorialButton variant="ghost-light">Browse Photo Cakes</EditorialButton>
              </Link>
              <Link to="/create-your-cake">
                <EditorialButton variant="ghost-light" withArrow>
                  Design Custom Cake
                </EditorialButton>
              </Link>
            </div>
          </div>

          {/* Delivery FAQ Accordion */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 space-y-2">
              <p className="eyebrow-label text-[var(--text-espresso-muted)]">Bakery &amp; Delivery Help</p>
              <h2 className="display-h2">Frequently Asked Questions</h2>
              <p className="text-xs text-[var(--text-espresso-secondary)] leading-relaxed">
                Everything about fresh baking cutoffs, eggless craft, and doorstep delivery in {city}.
              </p>
            </div>

            <div className="lg:col-span-8 space-y-3">
              {DELIVERY_FAQS.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] px-5 py-4"
                >
                  <summary className="cursor-pointer list-none flex items-center justify-between gap-4 text-sm font-semibold text-[var(--text-espresso-primary)]">
                    <span>{item.q}</span>
                    <ChevronDown className="h-4 w-4 text-[var(--text-espresso-muted)] shrink-0 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="text-xs leading-relaxed text-[var(--text-espresso-secondary)] mt-3 pt-3 border-t border-[var(--border-light-subtle)]">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>

          {/* Serviceable Localities & City Hubs Directory */}
          <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
                Cake Delivery in Udupi:
              </span>
              {UDUPI_AREAS.map((area) => (
                <button
                  key={area}
                  type="button"
                  onClick={() => {
                    setDeliveryLocation({ city: area, pincode: area === 'Manipal' ? '576104' : '576101', state: 'Karnataka' });
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-full border border-[var(--border-light-subtle)] bg-white px-3 py-1 hover:border-[var(--accent-gold-warm)]"
                >
                  {area}
                </button>
              ))}
            </div>

            {zones.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border-light-subtle)]">
                <span className="font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
                  Active City Hubs:
                </span>
                {zones.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => {
                      setDeliveryLocation({ city: z.city, pincode: z.pincode, state: z.state, zone: z });
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="rounded-full border border-[var(--border-light-subtle)] bg-white px-3 py-1 hover:border-[var(--accent-gold-warm)]"
                  >
                    {z.city} ({z.pincode})
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <QuickCakeModal product={quickCakeProduct} onClose={() => setQuickCakeProduct(null)} />

      <WaveDivider fromColor="var(--bg-cream-primary)" toColor="var(--bg-espresso-deep)" direction="left-down" />

      {/* ====================================================================
          BAND 7: ATMOSPHERIC CLOSING CTA & FOOTER (#24140E)
          ==================================================================== */}
      <footer
        className="relative bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] pt-20 pb-12 overflow-hidden"
        style={{
          backgroundImage:
            'linear-gradient(180deg, rgba(36, 20, 14, 0.88) 0%, rgba(50, 29, 21, 0.72) 50%, rgba(36, 20, 14, 0.96) 100%)',
        }}
      >
        <div className="editorial-container relative z-10 space-y-16">
          <div className="text-center max-w-2xl mx-auto space-y-5 relative">
            <p className="eyebrow-label text-[var(--text-cream-secondary)]">{t.footer.eyebrow}</p>
            <h2 className="display-h2 text-[var(--text-cream-primary)]">{t.footer.headline}</h2>
            <div className="pt-2">
              <Link to="/create-your-cake">
                <EditorialButton variant="ghost-light" withArrow>
                  {t.footer.createCakeCta}
                </EditorialButton>
              </Link>
            </div>
            <span
              aria-hidden="true"
              className="hidden md:inline-block script-annotation text-[var(--text-cream-secondary)] absolute -right-12 -bottom-6"
            >
              {t.footer.scriptNote} ♡
            </span>
          </div>

          <div className="pt-10 border-t border-[var(--border-dark-subtle)] flex flex-col md:flex-row items-start md:items-end justify-between gap-8">
            <div className="space-y-3">
              <BrandLogo tone="light-ink" size="md" />
              <div className="flex flex-wrap gap-5 text-xs text-[var(--text-cream-secondary)] pt-2">
                <Link to="/our-cakes" className="hover:text-white">
                  {t.nav.ourCakes}
                </Link>
                <Link to="/create-your-cake" className="hover:text-white">
                  {t.nav.createCake}
                </Link>
                <Link to="/track-order" className="hover:text-white">
                  {t.nav.trackOrder}
                </Link>
                <Link to="/profile" className="hover:text-white">
                  Profile
                </Link>
                <Link to="/about" className="hover:text-white">
                  {t.nav.about}
                </Link>
                <Link to="/contact" className="hover:text-white">
                  {t.nav.contact}
                </Link>
              </div>
              <p className="text-[11px] text-[var(--text-cream-muted)]">{t.footer.rights}</p>
            </div>

            <div className="flex items-center gap-3 self-end">
              <a
                href="#instagram"
                aria-label="CAKETATTVA Instagram"
                className="h-9 w-9 rounded-full border border-[var(--border-dark-subtle)] flex items-center justify-center text-[var(--text-cream-secondary)] hover:text-white"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <Link
                to="/contact"
                aria-label="Contact CAKETATTVA"
                className="h-9 w-9 rounded-full border border-[var(--border-dark-subtle)] flex items-center justify-center text-[var(--text-cream-secondary)] hover:text-white"
              >
                <Mail className="h-4 w-4" />
              </Link>
              <Link
                to="/contact"
                aria-label="Call CAKETATTVA"
                className="h-9 w-9 rounded-full border border-[var(--border-dark-subtle)] flex items-center justify-center text-[var(--text-cream-secondary)] hover:text-white"
              >
                <Phone className="h-4 w-4" />
              </Link>
              <EditorialButton
                variant="circle-dark"
                aria-label="Scroll back to top"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </EditorialButton>
            </div>
          </div>
        </div>
      </footer>
    </StorefrontShell>
  );
}
