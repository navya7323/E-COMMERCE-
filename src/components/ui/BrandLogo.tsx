import { useTranslations } from '@/store/useLocaleStore';

interface BrandLogoProps {
  tone?: 'dark-ink' | 'light-ink';
  showEmblem?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Official CAKETATTVA editorial wordmark lockup ("CAKETATTVA / THE CAKE EXPERIENCE")
 * paired with a clean artisanal monogram crest (avoiding wide-logo cropping).
 */
export function BrandLogo({ tone = 'dark-ink', showEmblem = false, size = 'md' }: BrandLogoProps) {
  const { t } = useTranslations();

  const textColor =
    tone === 'dark-ink' ? 'text-[var(--text-espresso-primary)]' : 'text-[var(--text-cream-primary)]';
  const subColor =
    tone === 'dark-ink' ? 'text-[var(--text-espresso-muted)]' : 'text-[var(--text-cream-secondary)]';
  const ringBorder =
    tone === 'dark-ink' ? 'border-[var(--border-light-subtle)]' : 'border-[var(--border-dark-subtle)]';

  const wordSize = size === 'sm' ? 'text-[20px]' : size === 'lg' ? 'text-[30px]' : 'text-[24px]';

  return (
    <span className="inline-flex items-center gap-3 select-none">
      {showEmblem && (
        <span
          aria-hidden="true"
          className={`h-9 w-9 rounded-full border ${ringBorder} bg-[var(--bg-espresso-deep)] text-[var(--accent-gold-warm)] flex items-center justify-center font-display text-lg font-semibold leading-none shadow-xs`}
        >
          C
        </span>
      )}
      <span className="inline-flex flex-col leading-none">
        <span
          className={`font-display font-medium tracking-[0.08em] ${wordSize} ${textColor}`}
        >
          {t.brand.name}
        </span>
        <span
          className={`font-sans font-medium text-[8px] tracking-[0.22em] mt-1 uppercase ${subColor}`}
        >
          {t.brand.tagline}
        </span>
      </span>
    </span>
  );
}
