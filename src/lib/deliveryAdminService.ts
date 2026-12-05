import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { DeliverySlot, DeliveryZone } from '@/types/database';

const ZONES_DEMO_KEY = 'caketattva-delivery-zones-v1';
const SLOTS_DEMO_KEY = 'caketattva-delivery-slots-v1';

const DEFAULT_SLOTS: DeliverySlot[] = [
  { id: 'slot-1', label: '10:00 AM – 1:00 PM', start_time: '10:00', end_time: '13:00', is_midnight_slot: false, surcharge: 0, max_orders: 15, cutoff_hours_before: 2, is_active: true },
  { id: 'slot-2', label: '1:00 PM – 4:00 PM', start_time: '13:00', end_time: '16:00', is_midnight_slot: false, surcharge: 0, max_orders: 15, cutoff_hours_before: 2, is_active: true },
  { id: 'slot-3', label: '4:00 PM – 7:00 PM', start_time: '16:00', end_time: '19:00', is_midnight_slot: false, surcharge: 0, max_orders: 20, cutoff_hours_before: 2, is_active: true },
  { id: 'slot-4', label: '7:00 PM – 10:00 PM', start_time: '19:00', end_time: '22:00', is_midnight_slot: false, surcharge: 0, max_orders: 18, cutoff_hours_before: 2, is_active: true },
  { id: 'slot-5', label: 'Midnight 11:00 PM – 12:00 AM', start_time: '23:00', end_time: '23:59', is_midnight_slot: true, surcharge: 199, max_orders: 8, cutoff_hours_before: 4, is_active: true },
];

function readDemoZones(): DeliveryZone[] {
  try {
    const raw = localStorage.getItem(ZONES_DEMO_KEY);
    if (raw) return JSON.parse(raw) as DeliveryZone[];
  } catch {
    // ignore
  }
  return [];
}

function writeDemoZones(zones: DeliveryZone[]) {
  localStorage.setItem(ZONES_DEMO_KEY, JSON.stringify(zones));
}

function readDemoSlots(): DeliverySlot[] {
  try {
    const raw = localStorage.getItem(SLOTS_DEMO_KEY);
    if (raw) return JSON.parse(raw) as DeliverySlot[];
  } catch {
    // ignore
  }
  localStorage.setItem(SLOTS_DEMO_KEY, JSON.stringify(DEFAULT_SLOTS));
  return DEFAULT_SLOTS;
}

function writeDemoSlots(slots: DeliverySlot[]) {
  localStorage.setItem(SLOTS_DEMO_KEY, JSON.stringify(slots));
}

export const deliveryAdminService = {
  async listZones(): Promise<DeliveryZone[]> {
    if (!isSupabaseConfigured) return readDemoZones();
    const { data, error } = await supabase.from('delivery_zones').select('*').order('pincode');
    if (error) throw new Error(error.message);
    return (data ?? []) as DeliveryZone[];
  },

  async upsertZone(zone: Omit<DeliveryZone, 'id'> & { id?: string }): Promise<void> {
    if (!isSupabaseConfigured) {
      const list = readDemoZones();
      if (zone.id) {
        writeDemoZones(list.map((z) => (z.id === zone.id ? { ...z, ...zone, id: zone.id } : z)));
      } else {
        writeDemoZones([...list, { ...zone, id: `zone-${Date.now()}` }]);
      }
      return;
    }
    const { error } = zone.id
      ? await supabase.from('delivery_zones').update(zone).eq('id', zone.id)
      : await supabase.from('delivery_zones').insert(zone);
    if (error) throw new Error(error.message);
  },

  async deleteZone(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      writeDemoZones(readDemoZones().filter((z) => z.id !== id));
      return;
    }
    const { error } = await supabase.from('delivery_zones').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async listSlots(): Promise<DeliverySlot[]> {
    if (!isSupabaseConfigured) return readDemoSlots();
    const { data, error } = await supabase.from('delivery_slots').select('*').order('start_time');
    if (error) throw new Error(error.message);
    return (data ?? []) as DeliverySlot[];
  },

  async updateSlot(id: string, patch: Partial<DeliverySlot>): Promise<void> {
    if (!isSupabaseConfigured) {
      writeDemoSlots(readDemoSlots().map((s) => (s.id === id ? { ...s, ...patch } : s)));
      return;
    }
    const { error } = await supabase.from('delivery_slots').update(patch).eq('id', id);
    if (error) throw new Error(error.message);
  },
};
