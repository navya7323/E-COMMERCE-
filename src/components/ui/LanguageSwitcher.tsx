import type { Locale } from '@/types/database';
import { useTranslations } from '@/store/useLocaleStore';

const LOCALE_OPTIONS: { code: Locale; label: string; nativeName: string }[] = [
  { code: 'en', label: 'EN', nativeName: 'English' },
  { code: 'kn', label: 'ಕ', nativeName: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'हि', nativeName: 'हिन्दी' },
];

interface LanguageSwitcherProps {
  tone?: 'light' | 'dark';
}

export function LanguageSwitcher({ tone = 'light' }: LanguageSwitcherProps) {
  const { locale, setLocale } = useTranslations();

  const containerBorder =
    tone === 'light' ? 'border-[var(--border-light-subtle)]' : 'border-[var(--border-dark-subtle)]';

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={`inline-flex items-center rounded-full border p-0.5 ${containerBorder}`}
    >
      {LOCALE_OPTIONS.map((opt) => {
        const active = locale === opt.code;
        const activeStyle =
          tone === 'light'
            ? 'bg-[var(--accent-cocoa-cta)] text-[var(--text-cream-primary)]'
            : 'bg-[var(--text-cream-primary)] text-[var(--text-espresso-primary)]';
        const inactiveStyle =
          tone === 'light'
            ? 'text-[var(--text-espresso-secondary)] hover:text-[var(--text-espresso-primary)]'
            : 'text-[var(--text-cream-secondary)] hover:text-[var(--text-cream-primary)]';

        return (
          <button
            key={opt.code}
            type="button"
            title={opt.nativeName}
            aria-pressed={active}
            onClick={() => setLocale(opt.code)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors duration-200 ${
              active ? activeStyle : inactiveStyle
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
