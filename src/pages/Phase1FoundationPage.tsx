import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, ShieldCheck, Layers, Sparkles, Database } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { WaveDivider } from '@/components/ui/WaveDivider';
import { useTranslations } from '@/store/useLocaleStore';
import { isSupabaseConfigured } from '@/lib/supabase';

const SEEDED_CATEGORIES = [
  { slug: 'cakes', title: 'Cakes', subs: 'Chocolate · Vanilla · Red Velvet' },
  { slug: 'occasion-cakes', title: 'Occasion Cakes', subs: 'Birthday · Wedding · Anniversary' },
  { slug: 'desserts', title: 'Desserts', subs: 'Brownies · Cupcakes · Pastries' },
  { slug: 'custom-cakes', title: 'Custom Cakes', subs: 'Photo Cakes · Theme Cakes' },
];

const RBAC_ROLES = [
  'super_admin',
  'store_manager',
  'product_manager',
  'order_manager',
  'delivery_staff',
  'accountant',
];

export function Phase1FoundationPage() {
  const { t, locale } = useTranslations();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-cream-primary)] text-[var(--text-espresso-primary)]">
      {/* Sticky Editorial Header Preview */}
      <header className="sticky top-0 z-40 h-16 md:h-20 border-b border-[var(--border-light-subtle)] bg-[rgba(244,236,228,0.88)] backdrop-blur-md">
        <div className="editorial-container h-full flex items-center justify-between gap-4">
          <Link to="/" aria-label="CAKETATTVA Home">
            <BrandLogo tone="dark-ink" showEmblem />
          </Link>

          <nav className="hidden md:flex items-center gap-8" aria-label="Primary Navigation">
            <Link to="/" className="nav-micro-label relative py-1 text-[var(--text-espresso-primary)]">
              {t.nav.home}
              <span className="absolute left-1/2 -bottom-0.5 h-[1.5px] w-4 -translate-x-1/2 bg-[var(--text-espresso-primary)]" />
            </Link>
            <Link to="/our-cakes" className="nav-micro-label text-[var(--text-espresso-muted)] hover:text-[var(--text-espresso-primary)] transition-colors">
              {t.nav.ourCakes}
            </Link>
            <Link to="/admin" className="nav-micro-label text-[var(--text-espresso-muted)] hover:text-[var(--text-espresso-primary)] transition-colors">
              {t.nav.adminPortal}
            </Link>
            <Link to="/staff" className="nav-micro-label text-[var(--text-espresso-muted)] hover:text-[var(--text-espresso-primary)] transition-colors">
              {t.nav.staffPortal}
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <LanguageSwitcher tone="light" />
          </div>
        </div>
      </header>

      {/* Band 1: Warm Cream Hero Foundation (#F4ECE4) */}
      <section className="py-16 md:py-24 bg-[var(--bg-cream-primary)]">
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="eyebrow-label text-[var(--text-espresso-muted)]">{t.hero.eyebrow}</p>
            <h1 className="display-h1 text-[var(--text-espresso-primary)]">
              {t.hero.headlineLine1}
              <br />
              {t.hero.headlineLine2}
            </h1>
            <p className="max-w-lg text-[14px] leading-[1.6] text-[var(--text-espresso-secondary)]">
              {t.hero.subcopy}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/our-cakes">
                <EditorialButton variant="solid-dark" withArrow>
                  {t.nav.ourCakes}
                </EditorialButton>
              </Link>
              <span className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.12em] uppercase text-[var(--text-espresso-muted)]">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-light-subtle)]">
                  <ArrowDown className="h-3.5 w-3.5" />
                </span>
                {t.hero.scrollToExplore}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-start lg:items-end gap-4">
            <span
              aria-hidden="true"
              className="script-annotation text-[var(--text-espresso-secondary)]"
            >
              {t.hero.scriptNote}
            </span>
            <div className="w-full max-w-sm rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-3">
              <div className="flex items-center justify-between">
                <span className="eyebrow-label text-[var(--accent-gold-warm)]">Phase 1 Foundation</span>
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-espresso-muted)]">
                  Locale: {locale.toUpperCase()}
                </span>
              </div>
              <p className="text-sm text-[var(--text-espresso-secondary)]">
                {t.common.phase1Banner}
              </p>
              <div className="flex items-center gap-2 text-xs text-[var(--text-espresso-muted)] pt-1">
                <Database className="h-4 w-4 text-[var(--accent-gold-warm)]" />
                <span>
                  Supabase Env:{' '}
                  <strong className="text-[var(--text-espresso-primary)]">
                    {isSupabaseConfigured ? 'Configured' : 'Template Ready (.env.example)'}
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <WaveDivider fromColor="var(--bg-cream-primary)" toColor="var(--bg-espresso-deep)" direction="left-down" />

      {/* Band 2: Deep Espresso Architecture & Catalog Matrix (#24140E) */}
      <section className="py-16 md:py-24 bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)]">
        <div className="editorial-container space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="eyebrow-label text-[var(--accent-gold-warm)]">{t.mood.eyebrow}</p>
              <h2 className="display-h2 mt-2">{t.mood.title}</h2>
              <p className="mt-2 text-sm text-[var(--text-cream-secondary)]">{t.mood.subtitle}</p>
            </div>
            <p className="text-xs text-[var(--text-cream-muted)] max-w-sm">
              4 Primary Categories + Chocolates & Sweets Add-Ons seeded in <code>supabase/seed.sql</code>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {SEEDED_CATEGORIES.map((cat, idx) => {
              const isDark = idx === 0;
              return (
                <div
                  key={cat.slug}
                  className={`arch-card p-6 pt-10 flex flex-col items-center text-center justify-between min-h-[250px] border transition-transform duration-300 ease-luxury hover:-translate-y-1.5 ${
                    isDark
                      ? 'bg-[var(--bg-espresso-card)] border-[var(--border-dark-subtle)] text-[var(--text-cream-primary)]'
                      : 'bg-[var(--bg-cream-soft)] border-transparent text-[var(--text-espresso-primary)]'
                  }`}
                >
                  <div
                    className={`h-16 w-16 rounded-full flex items-center justify-center border ${
                      isDark
                        ? 'bg-[var(--bg-espresso-elevated)] border-[var(--border-dark-subtle)]'
                        : 'bg-[var(--bg-surface-card-light)] border-[var(--border-light-subtle)]'
                    }`}
                  >
                    <Sparkles className="h-5 w-5 text-[var(--accent-gold-warm)]" />
                  </div>
                  <div className="space-y-1.5 my-4">
                    <h3 className="font-sans text-[12px] font-semibold tracking-[0.1em] uppercase">
                      {cat.title}
                    </h3>
                    <p
                      className={`text-xs ${
                        isDark ? 'text-[var(--text-cream-secondary)]' : 'text-[var(--text-espresso-secondary)]'
                      }`}
                    >
                      {cat.subs}
                    </p>
                  </div>
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full border ${
                      isDark ? 'border-[var(--border-dark-subtle)]' : 'border-[var(--border-light-subtle)]'
                    }`}
                  >
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <WaveDivider fromColor="var(--bg-espresso-deep)" toColor="var(--bg-cream-soft)" direction="right-down" />

      {/* Band 3: Soft Cream Security & Schema Overview (#F8F2EC) */}
      <section className="py-16 md:py-24 bg-[var(--bg-cream-soft)]">
        <div className="editorial-container grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-7 shadow-card-subtle space-y-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[var(--accent-gold-warm)]" />
              <h2 className="font-display text-2xl font-medium uppercase">6-Tier Supabase RBAC</h2>
            </div>
            <p className="text-sm text-[var(--text-espresso-secondary)]">
              Enforced at the PostgreSQL Row-Level Security layer using non-recursive{' '}
              <code>SECURITY DEFINER</code> helpers in <code>supabase/migrations/002_rls.sql</code>.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {RBAC_ROLES.map((role) => (
                <span
                  key={role}
                  className="rounded-full border border-[var(--border-light-subtle)] bg-[var(--bg-cream-primary)] px-3 py-1 text-xs font-medium text-[var(--text-espresso-primary)]"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-7 shadow-card-subtle space-y-4">
            <div className="flex items-center gap-2.5">
              <Layers className="h-5 w-5 text-[var(--accent-gold-warm)]" />
              <h2 className="font-display text-2xl font-medium uppercase">Configurable Settings</h2>
            </div>
            <p className="text-sm text-[var(--text-espresso-secondary)]">
              Zero hardcoded GSTINs, FSSAI numbers, tax slabs, or static pin codes. All legal, tax,
              COD, slot, and delivery zone rules live in <code>business_settings</code> and{' '}
              <code>delivery_zones</code> for Admin Panel control in Phases 2 &amp; 5.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link to="/admin">
                <EditorialButton variant="solid-dark" withArrow>
                  Admin Portal (Phase 2)
                </EditorialButton>
              </Link>
              <Link to="/staff">
                <EditorialButton variant="solid-dark" withArrow>
                  Staff Portal (Phase 4)
                </EditorialButton>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <WaveDivider fromColor="var(--bg-cream-soft)" toColor="var(--bg-espresso-deep)" direction="left-down" />

      {/* Footer Band */}
      <footer className="py-12 bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] mt-auto">
        <div className="editorial-container flex flex-col sm:flex-row items-center justify-between gap-6">
          <BrandLogo tone="light-ink" size="sm" />
          <p className="text-xs text-[var(--text-cream-muted)]">{t.footer.rights}</p>
        </div>
      </footer>
    </div>
  );
}
