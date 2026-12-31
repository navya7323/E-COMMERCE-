import { useEffect, useState, type FormEvent } from 'react';
import { Truck, Clock, Plus, Trash2 } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import { EditorialButton } from '@/components/ui/EditorialButton';
import type { AdminDeliverySlot, AdminShippingZone } from '@/types/adminV2';

export function AdminShippingPage() {
  const [zones, setZones] = useState<AdminShippingZone[]>([]);
  const [slots, setSlots] = useState<AdminDeliverySlot[]>([]);

  const [city, setCity] = useState('');
  const [zoneState, setZoneState] = useState('Karnataka');
  const [pincode, setPincode] = useState('');
  const [fee, setFee] = useState(49);
  const [freeAbove, setFreeAbove] = useState(1499);
  const [leadHours, setLeadHours] = useState(4);
  const [codAllowed, setCodAllowed] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [slotLabel, setSlotLabel] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('12:00');
  const [extraCharge, setExtraCharge] = useState(0);
  const [maxOrders, setMaxOrders] = useState(15);

  async function load() {
    setErrorMsg(null);
    try {
      const [z, s] = await Promise.all([
        adminV2Service.listShippingZones(),
        adminV2Service.listDeliverySlots(),
      ]);
      setZones(z);
      setSlots(s);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load shipping zones & slots.');
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addZone(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const cleanPin = pincode.replace(/\D/g, '').slice(0, 6);
    if (cleanPin.length !== 6) {
      setErrorMsg('Please enter a valid 6-digit pin code.');
      return;
    }
    try {
      await adminV2Service.upsertShippingZone({
        city: city.trim(),
        state: zoneState.trim() || 'Karnataka',
        pincode: cleanPin,
        delivery_fee: fee,
        free_delivery_above: freeAbove,
        min_lead_time_hours: leadHours,
        cod_allowed: codAllowed,
        is_active: true,
      });
      setCity('');
      setPincode('');
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save pin code.');
    }
  }

  async function addSlot(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    try {
      await adminV2Service.upsertDeliverySlot({
        slot_label: slotLabel.trim(),
        start_time: startTime,
        end_time: endTime,
        extra_charge: extraCharge,
        max_orders_per_slot: maxOrders,
        is_active: true,
      });
      setSlotLabel('');
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save delivery slot.');
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow-label text-[var(--text-espresso-muted)]">Fulfillment Logistics</p>
        <h1 className="display-h2 mt-1">Shipping Zones &amp; Time Slots</h1>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-700 font-medium">
          {errorMsg}
        </div>
      )}

      {/* Shipping Zones */}
      <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-5">
        <h2 className="font-display text-2xl font-medium flex items-center gap-2">
          <Truck className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Serviceable Pin Codes (`shipping_zones`)
        </h2>

        <form onSubmit={addZone} className="grid grid-cols-1 sm:grid-cols-7 gap-3 items-end text-xs">
          <input
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City (e.g., Udupi)"
            className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
          <input
            required
            value={zoneState}
            onChange={(e) => setZoneState(e.target.value)}
            placeholder="State (e.g., Karnataka)"
            className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
          <input
            required
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            maxLength={6}
            placeholder="6-digit Pin Code"
            className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
          <input
            type="number"
            value={fee}
            onChange={(e) => setFee(Number(e.target.value))}
            placeholder="Fee ₹"
            className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
          <input
            type="number"
            value={freeAbove}
            onChange={(e) => setFreeAbove(Number(e.target.value))}
            placeholder="Free Above ₹"
            className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
          <input
            type="number"
            value={leadHours}
            onChange={(e) => setLeadHours(Number(e.target.value))}
            placeholder="Lead Hours"
            className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
          <EditorialButton type="submit" variant="solid-dark">
            <span className="inline-flex items-center gap-1">
              <Plus className="h-3.5 w-3.5" /> Add Pin
            </span>
          </EditorialButton>
          <label className="sm:col-span-7 flex items-center gap-2">
            <input type="checkbox" checked={codAllowed} onChange={(e) => setCodAllowed(e.target.checked)} />
            COD Allowed in this Pin Code
          </label>
        </form>

        <div className="divide-y divide-[var(--border-light-subtle)] text-xs">
          {zones.map((z) => (
            <div key={z.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-semibold text-sm">{z.pincode}</span> · {z.city} ({z.state || 'Karnataka'})
                <span className="ml-2 text-[var(--text-espresso-muted)]">
                  Fee: ₹{z.delivery_fee} · Free ≥ ₹{z.free_delivery_above ?? '—'} · Lead: {z.min_lead_time_hours}h ·{' '}
                  {z.cod_allowed ? 'COD Enabled' : 'Prepaid Only'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await adminV2Service.upsertShippingZone({ ...z, is_active: !z.is_active });
                    await load();
                  }}
                  className="rounded-full border px-3 py-1 font-semibold"
                >
                  {z.is_active ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await adminV2Service.deleteShippingZone(z.id);
                    await load();
                  }}
                  className="text-[var(--accent-berry-rose)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Delivery Slots */}
      <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-5">
        <h2 className="font-display text-2xl font-medium flex items-center gap-2">
          <Clock className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Delivery Time Slots (`delivery_slots`)
        </h2>

        <form onSubmit={addSlot} className="grid grid-cols-1 sm:grid-cols-6 gap-3 items-end text-xs">
          <input
            required
            value={slotLabel}
            onChange={(e) => setSlotLabel(e.target.value)}
            placeholder="Slot Label (e.g., 09:00 AM - 12:00 PM)"
            className="sm:col-span-2 rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
          <input
            type="number"
            value={extraCharge}
            onChange={(e) => setExtraCharge(Number(e.target.value))}
            placeholder="Extra ₹"
            className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
          <input
            type="number"
            value={maxOrders}
            onChange={(e) => setMaxOrders(Number(e.target.value))}
            placeholder="Max Orders"
            className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
          <div className="sm:col-span-6 flex justify-end">
            <EditorialButton type="submit" variant="solid-dark">
              Add Time Slot
            </EditorialButton>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {slots.map((s) => (
            <div
              key={s.id}
              className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-4 flex items-center justify-between"
            >
              <div>
                <p className="font-semibold">{s.slot_label}</p>
                <p className="text-[var(--text-espresso-muted)]">
                  Cap: {s.max_orders_per_slot}/slot · Surcharge: ₹{s.extra_charge}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminV2Service.upsertDeliverySlot({ ...s, is_active: !s.is_active });
                  await load();
                }}
                className="rounded-full border px-3 py-1 font-semibold"
              >
                {s.is_active ? 'Active' : 'Disabled'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
