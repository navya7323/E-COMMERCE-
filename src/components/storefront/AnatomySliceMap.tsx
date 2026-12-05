import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CakeDnaSliceArt } from './PatisserieArt';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { resolveI18n } from '@/i18n';
import { useTranslations } from '@/store/useLocaleStore';
import type { DnaLayer } from '@/types/database';

interface AnatomySliceMapProps {
  layers: DnaLayer[];
  ctaHref?: string;
}

/**
 * Band 5: "THE CAKE DNA" interactive layer breakdown matching DESIGN.md Sections 5, 10 & 14.
 * Bidirectional highlight between text specification rows 01-04 and the straight-on cake slice.
 */
export function AnatomySliceMap({ layers, ctaHref = '/our-cakes' }: AnatomySliceMapProps) {
  const { t, locale } = useTranslations();
  const [activeLayer, setActiveLayer] = useState<number | null>(0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      {/* Left Intro */}
      <div className="lg:col-span-4 space-y-5">
        <p className="eyebrow-label text-[var(--text-espresso-muted)]">{t.dna.eyebrow}</p>
        <h2 className="display-h2 text-[var(--text-espresso-primary)]">{t.dna.title}</h2>
        <p className="text-[14px] leading-[1.6] text-[var(--text-espresso-secondary)]">
          {t.dna.subtitle}
        </p>
        <div className="pt-1">
          <Link to={ctaHref}>
            <EditorialButton variant="solid-dark" withArrow>
              {t.dna.exploreCta}
            </EditorialButton>
          </Link>
        </div>
      </div>

      {/* Center Macro Cross-Section Slice */}
      <div className="lg:col-span-4 flex justify-center">
        <CakeDnaSliceArt activeLayerIndex={activeLayer} onHoverLayer={setActiveLayer} />
      </div>

      {/* Right Numbered Layer Spec List + Tilted Stamp */}
      <div className="lg:col-span-4 relative flex items-center gap-6">
        <div className="flex-1 space-y-5">
          {layers.map((layer, idx) => {
            const isActive = activeLayer === idx;
            return (
              <button
                key={layer.number}
                type="button"
                onMouseEnter={() => setActiveLayer(idx)}
                onFocus={() => setActiveLayer(idx)}
                onClick={() => setActiveLayer(idx)}
                className={`w-full text-left flex items-start gap-4 rounded-xl px-3 py-2 transition-all duration-300 ease-luxury ${
                  isActive ? 'bg-white shadow-card-subtle' : 'opacity-80 hover:opacity-100'
                }`}
              >
                <span className="relative flex items-center gap-2 pt-0.5 shrink-0">
                  <span
                    className={`hidden sm:inline-block h-[1px] transition-all duration-300 ${
                      isActive ? 'w-7 bg-[var(--accent-gold-warm)]' : 'w-4 bg-[var(--border-light-subtle)]'
                    }`}
                  />
                  <span className="font-sans text-[11px] font-semibold tracking-[0.14em] text-[var(--text-espresso-muted)]">
                    {layer.number}
                  </span>
                </span>
                <div>
                  <p className="font-sans text-[14px] font-semibold text-[var(--text-espresso-primary)]">
                    {resolveI18n(layer.title, locale)}
                  </p>
                  <p className="text-[12px] text-[var(--text-espresso-secondary)]">
                    {resolveI18n(layer.subtitle, locale)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Tilted Stamp */}
        <div
          aria-hidden="true"
          className="hidden xl:flex flex-col items-center justify-center h-28 w-28 shrink-0 rounded-full border border-dashed border-[var(--border-light-subtle)] text-center p-2"
        >
          <span className="script-annotation text-[15px] text-[var(--text-espresso-secondary)]">
            {t.dna.scriptStamp} ♡
          </span>
        </div>
      </div>
    </div>
  );
}
