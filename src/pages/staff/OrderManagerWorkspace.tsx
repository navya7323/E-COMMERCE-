import { useEffect, useState } from 'react';
import { ChefHat, Download, Sparkles, CheckCircle2, Clock, X } from 'lucide-react';
import { staffService } from '@/lib/staffService';
import { EditorialButton } from '@/components/ui/EditorialButton';
import type { AdminOrderView } from '@/types/admin';
import type { OrderStatus } from '@/types/database';

const NEXT_KITCHEN_ACTION: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  confirmed: { next: 'baking', label: 'Start Baking' },
  baking: { next: 'decorating', label: 'Move to Decorating' },
  decorating: { next: 'ready', label: 'Mark Ready for Dispatch' },
};

/**
 * Order Manager (Kitchen Lead) Workspace (/staff/kitchen)
 * Displays incoming kitchen queue, dietary tags, inscriptions, downloadable custom photos,
 * and progressive prep status controls.
 */
export function OrderManagerWorkspace() {
  const [orders, setOrders] = useState<AdminOrderView[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function loadQueue(silent = false) {
    if (!silent) setLoading(true);
    const data = await staffService.listKitchenQueue();
    setOrders(data);
    if (!silent) setLoading(false);
  }

  useEffect(() => {
    loadQueue();
    const timer = setInterval(() => {
      void loadQueue(true);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  async function advanceOrder(order: AdminOrderView, nextStatus: OrderStatus) {
    await staffService.updateKitchenStatus(order.id, nextStatus);
    setFeedback(`${order.order_number} moved to ${nextStatus.replace(/_/g, ' ')}.`);
    await loadQueue();
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow-label text-[var(--text-espresso-muted)]">Order Manager · Kitchen Lead</p>
        <h1 className="display-h2 mt-1">Active Baking &amp; Decorating Queue</h1>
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
        <p className="text-sm text-[var(--text-espresso-secondary)]">Loading kitchen queue…</p>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-10 text-center">
          <ChefHat className="h-8 w-8 mx-auto text-[var(--accent-gold-warm)] mb-2" />
          <p className="font-display text-2xl">Kitchen Queue Clear</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {orders.map((order) => {
            const action = NEXT_KITCHEN_ACTION[order.status];
            return (
              <div
                key={order.id}
                className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-[var(--border-light-subtle)] pb-3">
                    <div>
                      <p className="font-semibold text-base">{order.order_number}</p>
                      <p className="text-xs text-[var(--text-espresso-muted)] flex items-center gap-1 mt-0.5">
                        <Clock className="h-3 w-3 text-[var(--accent-gold-warm)]" />
                        {order.delivery_date} · {order.delivery_slot_label || order.fulfillment_type}
                      </p>
                    </div>
                    <span className="rounded-full bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.1em]">
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="rounded-xl bg-white border border-[var(--border-light-subtle)] p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-sm">
                            {item.product_name} × {item.quantity}
                          </p>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                              item.dietary_type === 'eggless'
                                ? 'bg-[var(--accent-gold-warm)]/20 text-[var(--text-espresso-primary)]'
                                : 'bg-[var(--accent-berry-rose)]/15 text-[var(--accent-berry-rose)]'
                            }`}
                          >
                            {item.dietary_type === 'eggless' ? '100% Eggless' : 'Classic Egg'}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-espresso-muted)]">Format: {item.variant_label || 'Standard'}</p>

                        {item.inscription_text && (
                          <div className="rounded-lg bg-[var(--bg-cream-primary)] px-3 py-2 text-xs">
                            <span className="font-semibold">Piped Inscription:</span> &ldquo;{item.inscription_text}&rdquo;
                          </div>
                        )}

                        {item.custom_builder_spec && (
                          <div className="text-xs text-[var(--text-espresso-secondary)] flex items-start gap-1.5">
                            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-gold-warm)] shrink-0 mt-0.5" />
                            <span>
                              {Object.entries(item.custom_builder_spec)
                                .map(([k, v]) => `${k}: ${String(v)}`)
                                .join(' · ')}
                            </span>
                          </div>
                        )}

                        {item.custom_photo_url && (
                          <div className="pt-2 flex items-center justify-between gap-3 border-t border-[var(--border-light-subtle)]">
                            <img
                              src={item.custom_photo_url}
                              alt="Edible print artwork"
                              className="h-14 w-14 rounded-lg object-cover border"
                            />
                            <a
                              href={item.custom_photo_url}
                              download={`${order.order_number}-artwork`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-light-subtle)] px-3.5 py-1.5 text-xs font-semibold hover:bg-[var(--bg-cream-primary)]"
                            >
                              <Download className="h-3.5 w-3.5" /> Download Artwork
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  {order.status === 'pending_design_review' ? (
                    <span className="text-xs font-medium text-[var(--accent-berry-rose)]">
                      Awaiting Store Manager design approval before baking
                    </span>
                  ) : order.status === 'ready' ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-gold-warm)]">
                      <CheckCircle2 className="h-4 w-4" /> Ready for Delivery Dispatch
                    </span>
                  ) : action ? (
                    <EditorialButton variant="solid-dark" onClick={() => advanceOrder(order, action.next)}>
                      {action.label} →
                    </EditorialButton>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
