import { useEffect, useState } from 'react';
import { Phone, MapPin, Clock, Truck, CheckCircle2, Banknote, Gift, X } from 'lucide-react';
import { staffService, type DeliveryRunItem } from '@/lib/staffService';
import { EditorialButton } from '@/components/ui/EditorialButton';

/**
 * Delivery Staff Mobile Run-Sheet (/staff/deliveries)
 * Mobile-friendly view of assigned deliveries, customer address/phone, time slot,
 * COD collection badge, and one-tap Delivered confirmation.
 */
export function DeliveryStaffWorkspace() {
  const [runs, setRuns] = useState<DeliveryRunItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  async function loadRuns(silent = false) {
    if (!silent) setLoading(true);
    const data = await staffService.listAssignedDeliveries();
    setRuns(data);
    if (!silent) setLoading(false);
  }

  useEffect(() => {
    loadRuns();
    const timer = setInterval(() => {
      void loadRuns(true);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <p className="eyebrow-label text-[var(--text-espresso-muted)]">Delivery Fleet Run-Sheet</p>
        <h1 className="display-h2 mt-1">Assigned Deliveries</h1>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[var(--accent-gold-warm)]/40 bg-white px-4 py-2.5 text-xs font-medium flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[var(--text-espresso-secondary)]">Loading delivery run-sheet…</p>
      ) : runs.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-10 text-center">
          <Truck className="h-8 w-8 mx-auto text-[var(--accent-gold-warm)] mb-2" />
          <p className="font-display text-2xl">No Assigned Runs Yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {runs.map((run) => {
            const isCodPending =
              run.payment_method === 'cod' && run.payment_status === 'cod_pending';
            return (
              <div
                key={run.id}
                className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-base">{run.order_number}</p>
                    <p className="text-xs text-[var(--text-espresso-muted)] flex items-center gap-1 mt-0.5">
                      <Clock className="h-3 w-3 text-[var(--accent-gold-warm)]" />
                      {run.delivery_date} · {run.delivery_slot_label || run.fulfillment_type}
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.1em]">
                    {run.status.replace(/_/g, ' ')}
                  </span>
                </div>

                {/* COD / Prepaid Badge */}
                <div className="flex flex-wrap gap-2">
                  {isCodPending ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-berry-rose)] text-white px-3.5 py-1 text-xs font-semibold">
                      <Banknote className="h-3.5 w-3.5" /> Collect COD: ₹{run.total_amount.toLocaleString('en-IN')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-cream-primary)] px-3.5 py-1 text-xs font-semibold text-[var(--text-espresso-primary)]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Prepaid / Settled
                    </span>
                  )}
                  {run.hidePriceOnSlip && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-gold-warm)] px-3 py-1 text-[11px] font-semibold">
                      <Gift className="h-3 w-3" /> Gift Mode (Hide Price)
                    </span>
                  )}
                </div>

                {/* Customer Contact & Address */}
                <div className="rounded-xl bg-white border border-[var(--border-light-subtle)] p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{run.customer_name}</span>
                    {run.customer_phone && (
                      <a
                        href={`tel:${run.customer_phone}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-light-subtle)] px-3 py-1 font-semibold hover:bg-[var(--bg-cream-primary)]"
                      >
                        <Phone className="h-3 w-3 text-[var(--accent-gold-warm)]" /> {run.customer_phone}
                      </a>
                    )}
                  </div>
                  <p className="text-[var(--text-espresso-secondary)] flex items-start gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[var(--accent-gold-warm)]" />
                    <span>{run.addressText}</span>
                  </p>
                </div>

                {/* Action Buttons & Optional Delivery Note */}
                {run.status !== 'delivered' && (
                  <div className="space-y-3 pt-1">
                    <input
                      type="text"
                      value={notesById[run.id] || ''}
                      onChange={(e) =>
                        setNotesById((prev) => ({ ...prev, [run.id]: e.target.value }))
                      }
                      placeholder="Optional delivery note (e.g., Handed to recipient / Guard)…"
                      className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                    />
                    <div className="flex flex-wrap gap-3 justify-end">
                      {run.status !== 'out_for_delivery' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await staffService.updateDeliveryStatus(
                              run.id,
                              'out_for_delivery',
                              false,
                              notesById[run.id],
                            );
                            setFeedback(`${run.order_number} marked Out for Delivery.`);
                            await loadRuns();
                          }}
                          className="rounded-full border border-[var(--border-light-subtle)] bg-white px-4 py-2.5 text-xs font-semibold"
                        >
                          Start Delivery
                        </button>
                      )}
                      <EditorialButton
                        variant="solid-dark"
                        onClick={async () => {
                          await staffService.updateDeliveryStatus(
                            run.id,
                            'delivered',
                            isCodPending,
                            notesById[run.id],
                          );
                          setFeedback(
                            isCodPending
                              ? `${run.order_number} delivered & COD ₹${run.total_amount} collected.`
                              : `${run.order_number} marked Delivered.`,
                          );
                          await loadRuns();
                        }}
                      >
                        {isCodPending ? 'Mark Delivered & COD Collected' : 'Mark Delivered'}
                      </EditorialButton>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
