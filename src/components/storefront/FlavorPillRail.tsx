import { ArrowRight } from 'lucide-react';
import { inferFlavorTheme, SculpturalCakeArt } from './PatisserieArt';

export interface FlavorPillOption {
  id: string;
  label: string;
  slug: string;
  imageUrl: string | null;
}

interface FlavorPillRailProps {
  flavors: FlavorPillOption[];
  activeId: string;
  onSelect: (id: string) => void;
}

/**
 * Floating Hero Flavor Selector Pills matching DESIGN.md Sections 7 & 12:
 * Vertical stack on desktop (210px x 52px), horizontal scrollable chip bar on mobile/tablet.
 */
export function FlavorPillRail({ flavors, activeId, onSelect }: FlavorPillRailProps) {
  return (
    <div
      role="tablist"
      aria-label="Hero cake flavor selector"
      className="flex lg:flex-col gap-3 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 snap-x"
    >
      {flavors.map((flavor) => {
        const active = flavor.id === activeId;
        const theme = inferFlavorTheme(flavor.label);

        return (
          <button
            key={flavor.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onSelect(flavor.id)}
            className={`snap-start shrink-0 w-[190px] sm:w-[210px] h-[52px] rounded-full px-2 pr-3 flex items-center justify-between gap-2.5 transition-all duration-300 ease-luxury ${
              active
                ? 'bg-white shadow-pill-float text-[var(--text-espresso-primary)]'
                : 'bg-[rgba(255,255,255,0.65)] hover:bg-[rgba(255,255,255,0.88)] lg:hover:-translate-x-1.5 text-[var(--text-espresso-secondary)]'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <span className="h-[38px] w-[38px] rounded-full overflow-hidden bg-[var(--bg-cream-primary)] border border-[var(--border-light-subtle)] shrink-0 flex items-center justify-center">
                {flavor.imageUrl ? (
                  <img src={flavor.imageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <SculpturalCakeArt theme={theme} className="w-8 scale-125" />
                )}
              </span>
              <span className="text-[12px] font-medium truncate">{flavor.label}</span>
            </span>

            {active && (
              <span className="h-5 w-5 rounded-full bg-[var(--text-espresso-primary)] text-white flex items-center justify-center shrink-0">
                <ArrowRight className="h-3 w-3" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
