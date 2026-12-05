import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface RecentlyViewedState {
  slugs: string[];
  recordView: (slug: string) => void;
}

export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist(
    (set) => ({
      slugs: [],
      recordView: (slug) =>
        set((state) => ({
          slugs: [slug, ...state.slugs.filter((s) => s !== slug)].slice(0, 6),
        })),
    }),
    { name: 'caketattva-recently-viewed' },
  ),
);
