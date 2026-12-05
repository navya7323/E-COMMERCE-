import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DeliveryZone } from '@/types/database';

interface LocationState {
  city: string;
  pincode: string;
  state: string;
  zone: DeliveryZone | null;
  setDeliveryLocation: (loc: {
    city: string;
    pincode: string;
    state?: string;
    zone?: DeliveryZone | null;
  }) => void;
}

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      city: 'Udupi',
      pincode: '576101',
      state: 'Karnataka',
      zone: null,
      setDeliveryLocation: (loc) =>
        set({
          city: loc.city,
          pincode: loc.pincode,
          state: loc.state ?? 'Karnataka',
          zone: loc.zone ?? null,
        }),
    }),
    { name: 'caketattva-delivery-location-v1' },
  ),
);
