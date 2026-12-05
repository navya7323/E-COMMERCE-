import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Locale } from '@/types/database';
import { dictionaries, type TranslationDictionary } from '@/i18n';

interface LocaleState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

function syncDocumentLocale(locale: Locale) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
    document.documentElement.setAttribute('data-locale', locale);
  }
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: 'en',
      setLocale: (locale) => {
        syncDocumentLocale(locale);
        set({ locale });
      },
    }),
    {
      name: 'caketattva-locale',
      onRehydrateStorage: () => (state) => {
        if (state?.locale) {
          syncDocumentLocale(state.locale);
        }
      },
    },
  ),
);

export function useTranslations(): { t: TranslationDictionary; locale: Locale; setLocale: (l: Locale) => void } {
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);
  return { t: dictionaries[locale], locale, setLocale };
}
