import type { I18nString, Locale } from '@/types/database';

export interface TranslationDictionary {
  nav: {
    home: string;
    ourCakes: string;
    about: string;
    reviews: string;
    contact: string;
    createCake: string;
    adminPortal: string;
    staffPortal: string;
    trackOrder: string;
    cart: string;
  };
  brand: {
    name: string;
    tagline: string;
  };
  hero: {
    eyebrow: string;
    headlineLine1: string;
    headlineLine2: string;
    subcopy: string;
    scrollToExplore: string;
    scriptNote: string;
  };
  mood: {
    eyebrow: string;
    title: string;
    subtitle: string;
  };
  featured: {
    eyebrow: string;
    onwards: string;
    addToCart: string;
    doubleClickHint: string;
    swipeHint: string;
    badgeIngredients: string;
    badgeBakedDaily: string;
    badgeCustomisable: string;
  };
  assembly: {
    title: string;
    subtitle: string;
    scrollLabel: string;
    steps: {
      number: string;
      title: string;
      description: string;
    }[];
  };
  dna: {
    eyebrow: string;
    title: string;
    subtitle: string;
    exploreCta: string;
    scriptStamp: string;
  };
  testimonials: {
    title: string;
  };
  footer: {
    eyebrow: string;
    headline: string;
    createCakeCta: string;
    scriptNote: string;
    rights: string;
  };
  common: {
    eggless: string;
    withEgg: string;
    loading: string;
    phase1Banner: string;
  };
}

export function resolveI18n(value: I18nString | string | null | undefined, locale: Locale): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[locale] || value.en || '';
}
