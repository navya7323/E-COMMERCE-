import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Phone, Truck, X } from 'lucide-react';
import { EditorialNav } from './EditorialNav';
import { CartDrawer } from './CartDrawer';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { WaveDivider } from '@/components/ui/WaveDivider';
import { storefrontService } from '@/lib/storefrontService';
import { useTranslations } from '@/store/useLocaleStore';
import type { BusinessSettings } from '@/types/database';

interface StorefrontShellProps {
  children: ReactNode;
  transparentNav?: boolean;
  /** Landing page renders its own full atmospheric Band 7 footer */
  hideDefaultFooter?: boolean;
  outgoingBgColor?: string;
}

export function StorefrontShell({
  children,
  transparentNav = false,
  hideDefaultFooter = false,
  outgoingBgColor = 'var(--bg-cream-primary)',
}: StorefrontShellProps) {
  const { t } = useTranslations();
  const [careOpen, setCareOpen] = useState(false);
  const [biz, setBiz] = useState<BusinessSettings | null>(null);

  useEffect(() => {
    storefrontService.getBusinessSettings().then(setBiz).catch(() => undefined);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-cream-primary)] text-[var(--text-espresso-primary)]">
      <EditorialNav transparentOnTop={transparentNav} />
      <main className="flex-1">{children}</main>
      <CartDrawer />

      {/* Floating Customer Care Concierge Pill (bottom-right) */}
      <div className="fixed bottom-5 right-5 z-40">
        {careOpen && (
          <div className="mb-3 w-64 rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-4 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--border-light-subtle)] pb-2">
              <p className="font-semibold text-[var(--text-espresso-primary)]">
                Studio Concierge
              </p>
              <button type="button" onClick={() => setCareOpen(false)} aria-label="Close help">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="text-[11px] text-[var(--text-espresso-secondary)]">
              Need help with same-day delivery, custom photo cakes, or order status?
            </p>
            <div className="space-y-1.5">
              <Link
                to="/track-order"
                onClick={() => setCareOpen(false)}
                className="flex items-center gap-2 rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 font-semibold hover:bg-[var(--bg-cream-primary)]"
              >
                <Truck className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Track Live Order
              </Link>
              {biz?.whatsapp_number && (
                <a
                  href={`https://wa.me/${biz.whatsapp_number.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 rounded-xl bg-emerald-700 text-white px-3 py-2 font-semibold"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Studio
                </a>
              )}
              {biz?.support_phone && (
                <a
                  href={`tel:${biz.support_phone}`}
                  className="flex items-center gap-2 rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 font-semibold"
                >
                  <Phone className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Call {biz.support_phone}
                </a>
              )}
              <Link
                to="/contact"
                onClick={() => setCareOpen(false)}
                className="flex items-center gap-2 rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 font-semibold hover:bg-[var(--bg-cream-primary)]"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Send Inquiry
              </Link>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => setCareOpen((o) => !o)}
          aria-label="Customer Care Concierge"
          className="h-12 px-4 rounded-full bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] border border-[var(--accent-gold-warm)]/40 shadow-xl inline-flex items-center gap-2 text-xs font-semibold hover:opacity-95 transition"
        >
          <MessageCircle className="h-4 w-4 text-[var(--accent-gold-warm)]" />
          <span className="hidden sm:inline">Help</span>
        </button>
      </div>

      {!hideDefaultFooter && (
        <>
          <WaveDivider fromColor={outgoingBgColor} toColor="var(--bg-espresso-deep)" direction="left-down" />
          <footer className="bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] py-12">
            <div className="editorial-container flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <BrandLogo tone="light-ink" size="sm" />
              <div className="flex flex-wrap gap-6 text-xs text-[var(--text-cream-secondary)]">
                <Link to="/our-cakes" className="hover:text-white">
                  {t.nav.ourCakes}
                </Link>
                <Link to="/create-your-cake" className="hover:text-white">
                  {t.nav.createCake}
                </Link>
                <Link to="/track-order" className="hover:text-white">
                  {t.nav.trackOrder}
                </Link>
                <Link to="/about" className="hover:text-white">
                  {t.nav.about}
                </Link>
                <Link to="/contact" className="hover:text-white">
                  {t.nav.contact}
                </Link>
              </div>
              <p className="text-xs text-[var(--text-cream-muted)]">{t.footer.rights}</p>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}
