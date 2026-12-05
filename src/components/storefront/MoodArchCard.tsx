import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { inferFlavorTheme, SculpturalCakeArt } from './PatisserieArt';

interface MoodArchCardProps {
  variant: 'dark' | 'light';
  imageUrl?: string | null;
  slug: string;
  title: string;
  href: string;
}

/**
 * Tombstone Arch Mood Card matching DESIGN.md Sections 7 & 14:
 * border-radius: 105px 105px 20px 20px, hover lift -6px, -> arrow rotates -45deg.
 */
export function MoodArchCard({ variant, imageUrl, slug, title, href }: MoodArchCardProps) {
  const isDark = variant === 'dark';
  const theme = inferFlavorTheme(slug);

  return (
    <Link
      to={href}
      className={`group arch-card relative flex flex-col items-center justify-between text-center w-[210px] shrink-0 sm:w-full min-h-[265px] px-5 py-6 pt-9 border transition-all duration-300 ease-luxury hover:-translate-y-1.5 ${
        isDark
          ? 'bg-[var(--bg-espresso-card)] border-[var(--border-dark-subtle)] text-[var(--text-cream-primary)]'
          : 'bg-[var(--bg-cream-soft)] border-transparent text-[var(--text-espresso-primary)]'
      }`}
    >
      {/* Top 64px Circular Image Medallion */}
      <div
        className={`h-16 w-16 rounded-full overflow-hidden flex items-center justify-center border shadow-sm ${
          isDark
            ? 'bg-[var(--bg-espresso-elevated)] border-[var(--border-dark-subtle)]'
            : 'bg-[var(--bg-surface-card-light)] border-[var(--border-light-subtle)]'
        }`}
      >
        {imageUrl ? (
          <img src={imageUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <SculpturalCakeArt theme={theme} className="w-14 scale-110" />
        )}
      </div>

      {/* Centered Uppercase 2-line Title */}
      <h3 className="font-sans text-[12px] font-semibold tracking-[0.08em] uppercase leading-snug max-w-[14ch] my-4">
        {title}
      </h3>

      {/* Bottom 24px Circular Arrow Button */}
      <span
        className={`inline-flex h-6 w-6 items-center justify-center rounded-full border transition-transform duration-300 ease-luxury group-hover:-rotate-45 ${
          isDark
            ? 'border-[var(--border-dark-subtle)] text-[var(--text-cream-primary)]'
            : 'border-[var(--border-light-subtle)] text-[var(--text-espresso-primary)]'
        }`}
      >
        <ArrowRight className="h-3 w-3" />
      </span>
    </Link>
  );
}
