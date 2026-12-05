import { en } from './en';
import { kn } from './kn';
import { hi } from './hi';
import type { Locale } from '@/types/database';
import type { TranslationDictionary } from './types';

export const dictionaries: Record<Locale, TranslationDictionary> = {
  en,
  kn,
  hi,
};

export * from './types';
