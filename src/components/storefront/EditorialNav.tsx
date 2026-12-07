import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
  ArrowRight,
  MapPin,
  ChevronDown,
  Zap,
  Check,
  Tag,
  LogOut,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { storefrontService } from '@/lib/storefrontService';
import { useAuth } from '@/context/AuthContext';
import { useLocationStore } from '@/store/useLocationStore';
import { useTranslations } from '@/store/useLocaleStore';
import { getCartTotals, useCartStore } from '@/store/useCartStore';
import { resolveI18n } from '@/i18n';
import type { Coupon, DeliveryZone, Product } from '@/types/database';

const CATEGORY_QUICK_LINKS = [
  { label: 'Chocolate Cakes', href: '/our-cakes?category=chocolate-cakes' },
  { label: 'Fresh Cream Cakes', href: '/our-cakes?category=fresh-cream-cakes' },
  { label: 'Cheese Cakes', href: '/our-cakes?category=cheese-cakes' },
  { label: 'Mousse Cakes', href: '/our-cakes?category=mousse-cakes' },
  { label: 'Photo Cakes', href: '/our-cakes?category=photo-cakes' },
  { label: 'Same-Day Express (4h)', href: '/our-cakes?express=true' },
];

export function EditorialNav({ transparentOnTop = false }: { transparentOnTop?: boolean }) {
  const { t, locale } = useTranslations();
  const navigate = useNavigate();
  const { user, profile, userRole, isDemoMode, signOut } = useAuth();
  const isAuthenticatedUser = Boolean(user || (isDemoMode && userRole));
  const items = useCartStore((s) => s.items);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const { itemCount } = getCartTotals(items);

  const { city, pincode, setDeliveryLocation } = useLocationStore();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [locationOpen, setLocationOpen] = useState(false);
  const [cakesMenuOpen, setCakesMenuOpen] = useState(false);

  const [activeZones, setActiveZones] = useState<DeliveryZone[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [pinInput, setPinInput] = useState(pincode);
  const [pinFeedback, setPinFeedback] = useState<string | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 40);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    Promise.all([
      storefrontService.listActiveDeliveryZones(),
      storefrontService.getProducts(),
      storefrontService.listPublicCoupons(),
    ]).then(([zoneRes, prods, couponList]) => {
      setActiveZones(zoneRes.zones);
      setCatalogProducts(prods);
      setCoupons(couponList);
    });
  }, []);

  const liveSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return catalogProducts.slice(0, 4);
    return catalogProducts
      .filter((p) => {
        const hay = `${p.name_en} ${p.slug} ${p.flavor_tags.join(' ')} ${p.occasion_tags.join(' ')}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);
  }, [catalogProducts, searchQuery]);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/our-cakes?q=${encodeURIComponent(q)}` : '/our-cakes');
  }

  async function handleHeaderPinCheck(e: FormEvent) {
    e.preventDefault();
    const clean = pinInput.replace(/\D/g, '').slice(0, 6);
    if (clean.length !== 6) {
      setPinFeedback('Enter a valid 6-digit pin code.');
      return;
    }
    setCheckingPin(true);
    setPinFeedback(null);
    try {
      const res = await storefrontService.checkPincode(clean);
      if (res.serviceable && res.zone) {
        setDeliveryLocation({
          city: res.zone.city,
          pincode: clean,
          state: res.zone.state,
          zone: res.zone,
        });
        setPinFeedback(`Delivering to ${res.zone.city} (${clean})`);
        setTimeout(() => setLocationOpen(false), 650);
      } else {
        setPinFeedback(res.errorMessage || `Pin ${clean} is outside active zones.`);
      }
    } finally {
      setCheckingPin(false);
    }
  }

  function handleCopyPromo(code: string) {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(code);
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  }

  const navLinks = [
    { to: '/', label: t.nav.home, end: true },
    { to: '/our-cakes', label: t.nav.ourCakes, end: false, hasMega: true },
    { to: '/create-your-cake', label: t.nav.createCake, end: false },
    { to: '/about', label: t.nav.about, end: false },
    { to: '/reviews', label: t.nav.reviews, end: false },
  ];

  const headerBg =
    transparentOnTop && !scrolled
      ? 'bg-[rgba(244,236,228,0.82)] backdrop-blur-md border-[var(--border-light-subtle)]'
      : 'bg-[rgba(244,236,228,0.94)] backdrop-blur-md border-[var(--border-light-subtle)]';

  const primaryCoupon = coupons[0];

  return (
    <>
      {/* Top Announcement & Coupon Strip (matching reference quick-order bar) */}
      <div className="bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] text-[11px] py-1.5 border-b border-[var(--border-dark-subtle)]">
        <div className="editorial-container flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Tag className="h-3 w-3 text-[var(--accent-gold-warm)] shrink-0" />
            {primaryCoupon ? (
              <button
                type="button"
                onClick={() => handleCopyPromo(primaryCoupon.code)}
                className="inline-flex items-center gap-1.5 text-left hover:text-[var(--accent-gold-warm)] transition-colors"
              >
                <span>
                  {primaryCoupon.discount_type === 'percent'
                    ? `${primaryCoupon.discount_value}% OFF`
                    : `₹${primaryCoupon.discount_value} OFF`}{' '}
                  above ₹{primaryCoupon.min_order_amount.toLocaleString('en-IN')} · Use Code{' '}
                  <strong className="underline underline-offset-2">{primaryCoupon.code}</strong>
                </span>
                {copiedCode === primaryCoupon.code && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--accent-gold-warm)] text-[var(--bg-espresso-deep)] px-2 py-0.5 text-[10px] font-bold">
                    <Check className="h-2.5 w-2.5" /> Copied
                  </span>
                )}
              </button>
            ) : (
              <span>Same-Day &amp; Midnight Cake Delivery Across Udupi &amp; Karnataka</span>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-4 text-[10px] font-semibold uppercase tracking-[0.12em]">
            <Link
              to="/our-cakes?express=true"
              className="inline-flex items-center gap-1 text-[var(--accent-gold-warm)] hover:underline"
            >
              <Zap className="h-3 w-3" /> Express Same-Day
            </Link>
            <Link to="/track-order" className="text-[var(--text-cream-secondary)] hover:text-white">
              {t.nav.trackOrder}
            </Link>
          </div>
        </div>
      </div>

      <header
        className={`sticky top-0 z-40 h-16 md:h-20 border-b transition-colors duration-300 ease-luxury ${headerBg}`}
      >
        <div className="editorial-container h-full flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link to="/" aria-label="CAKETATTVA Home">
              <BrandLogo tone="dark-ink" showEmblem />
            </Link>

            {/* City / Pin-Code Quick Selector Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setPinInput(pincode);
                  setPinFeedback(null);
                  setLocationOpen((o) => !o);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-light-subtle)] bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-[var(--text-espresso-primary)] hover:border-[var(--accent-gold-warm)] transition-colors"
                aria-label="Select delivery city or pin code"
              >
                <MapPin className="h-3.5 w-3.5 text-[var(--accent-gold-warm)] shrink-0" />
                <span className="max-w-[110px] truncate">{city}</span>
                <span className="hidden md:inline text-[var(--text-espresso-muted)] font-normal">
                  ({pincode})
                </span>
                <ChevronDown className="h-3 w-3 text-[var(--text-espresso-muted)]" />
              </button>

              {locationOpen && (
                <div className="absolute left-0 mt-2 w-72 rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-4 shadow-2xl z-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
                      Delivery Location
                    </p>
                    <button type="button" onClick={() => setLocationOpen(false)}>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <form onSubmit={handleHeaderPinCheck} className="flex gap-1.5">
                    <input
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="6-digit Pin Code"
                      className="flex-1 rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={checkingPin}
                      className="rounded-xl bg-[var(--accent-cocoa-cta)] text-white px-3 text-[11px] font-semibold uppercase"
                    >
                      {checkingPin ? '…' : 'Check'}
                    </button>
                  </form>

                  {pinFeedback && (
                    <p className="text-[11px] font-medium text-[var(--text-espresso-secondary)]">
                      {pinFeedback}
                    </p>
                  )}

                  {activeZones.length > 0 && (
                    <div className="space-y-1.5 pt-1 border-t border-[var(--border-light-subtle)]">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
                        Quick City Hubs
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {activeZones.map((z) => (
                          <button
                            key={z.id}
                            type="button"
                            onClick={() => {
                              setDeliveryLocation({
                                city: z.city,
                                pincode: z.pincode,
                                state: z.state,
                                zone: z,
                              });
                              setLocationOpen(false);
                            }}
                            className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                              pincode === z.pincode
                                ? 'border-[var(--accent-cocoa-cta)] bg-[var(--accent-cocoa-cta)] text-white font-semibold'
                                : 'border-[var(--border-light-subtle)] bg-white hover:border-[var(--accent-gold-warm)]'
                            }`}
                          >
                            {z.city} · {z.pincode}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-6" aria-label="Primary Navigation">
            {navLinks.map((link) =>
              link.hasMega ? (
                <div
                  key={link.to}
                  className="relative"
                  onMouseEnter={() => setCakesMenuOpen(true)}
                  onMouseLeave={() => setCakesMenuOpen(false)}
                >
                  <NavLink
                    to={link.to}
                    end={link.end}
                    className={({ isActive }) =>
                      `nav-micro-label inline-flex items-center gap-1 py-1.5 transition-colors duration-200 ${
                        isActive
                          ? 'text-[var(--text-espresso-primary)]'
                          : 'text-[var(--text-espresso-muted)] hover:text-[var(--text-espresso-primary)]'
                      }`
                    }
                  >
                    <span>{link.label}</span>
                    <ChevronDown className="h-3 w-3" />
                  </NavLink>
                  {cakesMenuOpen && (
                    <div className="absolute left-0 top-full pt-2 w-60 z-50">
                      <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-2 shadow-2xl space-y-1">
                        {CATEGORY_QUICK_LINKS.map((item) => (
                          <Link
                            key={item.href}
                            to={item.href}
                            onClick={() => setCakesMenuOpen(false)}
                            className="block rounded-xl px-3.5 py-2 text-xs font-medium text-[var(--text-espresso-primary)] hover:bg-[var(--bg-cream-primary)]"
                          >
                            {item.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    `nav-micro-label relative py-1.5 transition-colors duration-200 ${
                      isActive
                        ? 'text-[var(--text-espresso-primary)]'
                        : 'text-[var(--text-espresso-muted)] hover:text-[var(--text-espresso-primary)]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span>{link.label}</span>
                      {isActive && (
                        <span className="absolute left-1/2 -bottom-0.5 h-[1.5px] w-4 -translate-x-1/2 bg-[var(--text-espresso-primary)]" />
                      )}
                    </>
                  )}
                </NavLink>
              ),
            )}
          </nav>

          <div className="flex items-center gap-2.5 md:gap-3.5">
            <div className="hidden sm:block">
              <LanguageSwitcher tone="light" />
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search cakes"
              className="p-1.5 text-[var(--text-espresso-primary)] hover:text-[var(--accent-gold-warm)] transition-colors"
            >
              <Search className="h-5 w-5 stroke-[1.5]" />
            </button>

            {isAuthenticatedUser ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/profile"
                  aria-label="Customer Profile"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-light-subtle)] bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-[var(--text-espresso-primary)] hover:border-[var(--accent-gold-warm)] transition-colors"
                >
                  <User className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" />
                  <span className="max-w-[90px] truncate">
                    {profile?.username ? `@${profile.username}` : profile?.full_name?.split(' ')[0] || 'Account'}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  aria-label="Log out"
                  title="Log out"
                  className="p-1.5 text-[var(--text-espresso-muted)] hover:text-[var(--accent-berry-rose)] transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-full border border-[var(--border-light-subtle)] bg-white/90 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-espresso-primary)] hover:border-[var(--accent-gold-warm)] transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="rounded-full bg-[var(--accent-cocoa-cta)] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white hover:opacity-90 transition-opacity"
                >
                  Sign Up
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Open shopping bag (${itemCount} items)`}
              className="relative p-1.5 text-[var(--text-espresso-primary)] hover:text-[var(--accent-gold-warm)] transition-colors"
            >
              <ShoppingBag className="h-5 w-5 stroke-[1.5]" />
              <motion.span
                key={itemCount}
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.25 }}
                className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-[var(--text-espresso-primary)] text-white text-[10px] font-semibold flex items-center justify-center"
              >
                {itemCount}
              </motion.span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open editorial menu"
              className="p-1.5 text-[var(--text-espresso-primary)] hover:text-[var(--accent-gold-warm)] transition-colors"
            >
              <Menu className="h-5 w-5 stroke-[1.5]" />
            </button>
          </div>
        </div>
      </header>

      {/* Search Overlay with Instant Product & Flavour Suggestions */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[var(--bg-espresso-deep)]/85 backdrop-blur-md flex items-center justify-center p-6"
          >
            <div className="w-full max-w-2xl rounded-2xl bg-[var(--bg-cream-soft)] p-6 md:p-8 shadow-2xl space-y-5">
              <div className="flex items-center justify-between">
                <span className="eyebrow-label text-[var(--text-espresso-muted)]">
                  Explore Patisserie in {city}
                </span>
                <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleSearchSubmit} className="flex gap-3">
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Belgian Truffle, Red Velvet, Photo Cake, Brownies..."
                  className="flex-1 rounded-full border border-[var(--border-light-subtle)] bg-white px-5 py-3 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[var(--accent-cocoa-cta)] px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-cream-primary)]"
                >
                  Search
                </button>
              </form>

              {liveSuggestions.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[var(--border-light-subtle)]">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-espresso-muted)]">
                    {searchQuery.trim() ? 'Matching Creations' : 'Popular Creations'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto">
                    {liveSuggestions.map((prod) => {
                      const pName = resolveI18n(prod.name_i18n, locale) || prod.name_en;
                      const firstVar = prod.variants?.[0];
                      return (
                        <Link
                          key={prod.id}
                          to={`/cakes/${prod.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 rounded-xl border border-[var(--border-light-subtle)] bg-white p-2.5 hover:border-[var(--accent-gold-warm)] transition-colors"
                        >
                          {prod.primary_image_url && (
                            <img
                              src={prod.primary_image_url}
                              alt={pName}
                              className="h-12 w-12 rounded-lg object-cover shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold truncate">{pName}</p>
                            <p className="text-[11px] text-[var(--accent-gold-warm)] font-semibold">
                              ₹{(firstVar?.price ?? prod.base_price).toLocaleString('en-IN')} ·{' '}
                              <span className="text-[var(--text-espresso-muted)] font-normal">
                                {firstVar?.label ?? 'Standard'}
                              </span>
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full-Screen Editorial Drawer Navigation */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] flex flex-col justify-between p-6 md:p-12"
          >
            <div className="flex items-center justify-between">
              <BrandLogo tone="light-ink" showEmblem />
              <div className="flex items-center gap-4">
                <LanguageSwitcher tone="dark" />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="h-10 w-10 rounded-full border border-[var(--border-dark-subtle)] flex items-center justify-center hover:bg-white hover:text-[var(--text-espresso-primary)] transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 max-w-4xl my-auto py-8">
              <nav className="flex flex-col gap-4" aria-label="Drawer Navigation">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMenuOpen(false)}
                    className="font-display text-3xl md:text-5xl uppercase tracking-tight hover:text-[var(--accent-gold-warm)] transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>

              <div className="flex flex-col justify-end gap-4 border-t md:border-t-0 md:border-l border-[var(--border-dark-subtle)] pt-6 md:pt-0 md:pl-10">
                <Link
                  to="/our-cakes?express=true"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold-warm)]"
                >
                  Express Same-Day Delivery <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/create-your-cake"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold-warm)]"
                >
                  {t.nav.createCake} <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/track-order"
                  onClick={() => setMenuOpen(false)}
                  className="text-sm text-[var(--text-cream-secondary)] hover:text-white"
                >
                  {t.nav.trackOrder}
                </Link>
                {isAuthenticatedUser ? (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="text-sm text-[var(--text-cream-secondary)] hover:text-white"
                    >
                      My Profile, Addresses &amp; Orders
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        void signOut();
                      }}
                      className="text-left text-sm text-[var(--accent-gold-warm)] hover:underline inline-flex items-center gap-1.5"
                    >
                      <LogOut className="h-4 w-4" /> Log Out
                    </button>
                  </>
                ) : (
                  <div className="flex flex-wrap gap-3 pt-1">
                    <Link
                      to="/login"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-full border border-[var(--border-dark-subtle)] px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.1em] hover:bg-white hover:text-[var(--text-espresso-primary)] transition-colors"
                    >
                      Customer Login
                    </Link>
                    <Link
                      to="/signup"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-full bg-[var(--accent-gold-warm)] text-[var(--bg-espresso-deep)] px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.1em]"
                    >
                      Create Account
                    </Link>
                  </div>
                )}
                <div className="pt-4 flex gap-4 text-xs text-[var(--text-cream-muted)]">
                  <Link to="/admin" onClick={() => setMenuOpen(false)} className="hover:text-white">
                    {t.nav.adminPortal}
                  </Link>
                  <span>·</span>
                  <Link to="/staff" onClick={() => setMenuOpen(false)} className="hover:text-white">
                    {t.nav.staffPortal}
                  </Link>
                </div>
              </div>
            </div>

            <p className="text-xs text-[var(--text-cream-muted)]">{t.footer.rights}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
