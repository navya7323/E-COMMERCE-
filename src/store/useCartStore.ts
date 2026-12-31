import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DietaryType } from '@/types/database';

export interface CartAddonItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  variantId: string | null;
  variantLabel: string;
  dietaryType: DietaryType;
  unitPrice: number;
  egglessSurcharge: number;
  quantity: number;
  inscriptionText?: string;
  customPhotoUrl?: string;
  requiresDesignReview: boolean;
  allowsCod: boolean;
  addons: CartAddonItem[];
  hsnCode?: string | null;
  gstRatePct?: number | null;
  isTaxInclusive?: boolean;
  customBuilderSpec?: Record<string, unknown>;
}

interface CartState {
  items: CartItem[];
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<CartItem, 'cartItemId'>) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
}

function buildCartKey(item: Omit<CartItem, 'cartItemId'>): string {
  const addonIds = item.addons.map((a) => `${a.id}:${a.quantity}`).sort().join(',');
  return [
    item.productId,
    item.variantId ?? 'base',
    item.dietaryType,
    item.inscriptionText ?? '',
    item.customPhotoUrl ?? '',
    addonIds,
  ].join('|');
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isDrawerOpen: false,
      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      addItem: (incoming) =>
        set((state) => {
          const cartItemId = buildCartKey(incoming);
          const existing = state.items.find((i) => i.cartItemId === cartItemId);
          if (existing) {
            return {
              isDrawerOpen: true,
              items: state.items.map((i) =>
                i.cartItemId === cartItemId
                  ? { ...i, quantity: i.quantity + incoming.quantity }
                  : i,
              ),
            };
          }
          return {
            isDrawerOpen: true,
            items: [...state.items, { ...incoming, cartItemId }],
          };
        }),
      updateQuantity: (cartItemId, quantity) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((i) => i.cartItemId !== cartItemId)
              : state.items.map((i) => (i.cartItemId === cartItemId ? { ...i, quantity } : i)),
        })),
      removeItem: (cartItemId) =>
        set((state) => ({
          items: state.items.filter((i) => i.cartItemId !== cartItemId),
        })),
      clearCart: () => set({ items: [] }),
    }),
    {
      name: 'caketattva-cart',
      partialize: (state) => ({ items: state.items }),
    },
  ),
);

export function getCartTotals(items: CartItem[]) {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => {
    const addonsSum = item.addons.reduce((aSum, addon) => aSum + addon.price * addon.quantity, 0);
    const unitWithDiet = item.unitPrice + (item.dietaryType === 'eggless' ? item.egglessSurcharge : 0);
    return sum + (unitWithDiet + addonsSum) * item.quantity;
  }, 0);
  const hasCustomDesignReview = items.some((i) => i.requiresDesignReview);
  const codAllowedByItems = items.every((i) => i.allowsCod);
  return { itemCount, subtotal, hasCustomDesignReview, codAllowedByItems };
}
