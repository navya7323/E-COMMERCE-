import { useEffect, useState, type FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, ChefHat, Sparkles, Box, Truck, PackageCheck, Search, Clock, FileDown } from 'lucide-react';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { storefrontService } from '@/lib/storefrontService';
import { computeAutoAdvancedStage, formatCountdown } from '@/lib/orderLifecycle';
import { downloadOrderInvoicePdf } from '@/lib/invoiceGenerator';
import type { AdminOrderView } from '@/types/admin';
import type { OrderStatus } from '@/types/database';

const TRACKER_STAGES: { key: OrderStatus; label: string; icon: typeof CheckCircle2 }[] = [
  { key: 'confirmed', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'baking', label: 'Baking', icon: ChefHat },
  { key: 'decorating', label: 'Decorating', icon: Sparkles },
  { key: 'ready', label: 'Ready to Dispatch', icon: Box },
  { key: 'out_for_delivery', label: 'Out for Delivery', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: PackageCheck },
];

function getStageIndex(status: OrderStatus): number {
  if (status === 'pending_payment' || status === 'pending_design_review') return -1;
  return TRACKER_STAGES.findIndex((s) => s.key === status);
}

export function TrackOrderPage() {
  const { orderNumber } = useParams();
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState(orderNumber || 'CT-2026-01002');
  const [order, setOrder] = useState<AdminOrderView | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  async function fetchOrder(num: string, silent = false) {
    if (!silent) setLoading(true);
    if (!silent) setNotFound(false);
    const res = await storefrontService.getOrderByNumber(num);
    setOrder(res);
    setNotFound(!res);
    if (!silent) setLoading(false);
  }

  useEffect(() => {
    if (orderNumber) {
      setSearchInput(orderNumber);
      fetchOrder(orderNumber);
    }
  }, [orderNumber]);

  const isTerminal =
    !order || ['delivered', 'cancelled', 'rejected'].includes(order.status);

  useEffect(() => {
    if (!order || isTerminal) return;
    const tickTimer = setInterval(() => setNowMs(Date.now()), 1000);
    const syncTimer = setInterval(() => {
      void fetchOrder(order.order_number, true);
    }, 15000);
    return () => {
      clearInterval(tickTimer);
      clearInterval(syncTimer);
    };
  }, [order?.order_number, order?.status, isTerminal]);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    if (!searchInput.trim()) return;
    navigate(`/orders/${encodeURIComponent(searchInput.trim())}`);
    fetchOrder(searchInput.trim());
  }

  const stageIdx = order ? getStageIndex(order.status) : -1;
  const progression =
    order && !isTerminal
      ? computeAutoAdvancedStage(order.status, order.updated_at || order.created_at, nowMs)
      : null;
  const canSelfCancel =
    order && ['pending_payment', 'pending_design_review', 'confirmed'].includes(order.status);

  return (
    <StorefrontShell>
      <section className="py-12 md:py-20 bg-[var(--bg-cream-primary)]">
        <div className="editorial-container max-w-3xl space-y-8">
          <div className="text-center space-y-3">
            <p className="eyebrow-label text-[var(--text-espresso-muted)]">Live Studio Progress</p>
            <h1 className="display-h1">Track Your Celebration</h1>
          </div>

          <form onSubmit={handleSearch} className="flex gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Enter Order Number (e.g., CT-2026-01002)"
                className="w-full rounded-full border border-[var(--border-light-subtle)] bg-white pl-11 pr-4 py-3 text-sm"
              />
            </div>
            <EditorialButton type="submit" variant="solid-dark">
              Track
            </EditorialButton>
          </form>

          {loading && <p className="text-center text-sm">Looking up order…</p>}
          {notFound && !loading && (
            <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-8 text-center">
              <p className="text-sm font-medium">No order found with number &ldquo;{searchInput}&rdquo;.</p>
            </div>
          )}

          {order && !loading && (
            <div className="rounded-3xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 md:p-8 shadow-card-subtle space-y-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-light-subtle)] pb-5">
                <div>
                  <p className="eyebrow-label text-[var(--accent-gold-warm)]">Order {order.order_number}</p>
                  <h2 className="font-display text-3xl font-medium mt-1 capitalize">
                    {order.status.replace(/_/g, ' ')}
                  </h2>
                  <p className="text-xs text-[var(--text-espresso-secondary)] mt-1">
                    Scheduled for {order.delivery_date} · {order.delivery_slot_label || order.fulfillment_type}
                  </p>
                </div>
                <div className="text-right space-y-2">
                  <p className="font-display text-2xl font-semibold">
                    ₹{order.total_amount.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] uppercase text-[var(--text-espresso-muted)]">
                    {order.payment_method} · {order.payment_status}
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      const biz = await storefrontService.getBusinessSettings();
                      downloadOrderInvoicePdf({ order, settings: biz });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-light-subtle)] bg-white px-3.5 py-1.5 text-[11px] font-semibold hover:bg-[var(--bg-cream-primary)]"
                  >
                    <FileDown className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Download Invoice PDF
                  </button>
                </div>
              </div>

              {order.status === 'pending_design_review' && (
                <div className="rounded-2xl bg-[var(--accent-berry-rose)]/10 border border-[var(--accent-berry-rose)]/30 p-4 flex items-center gap-3 text-xs text-[var(--accent-berry-rose)]">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>
                    Your custom photo/design is currently under Pastry Studio review. Once approved (typically within 2 hours), baking begins automatically.
                  </span>
                </div>
              )}

              {progression && progression.nextStageLabel && (
                <div className="rounded-2xl bg-[var(--bg-cream-primary)] border border-[var(--accent-gold-warm)]/30 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 text-[var(--accent-gold-warm)] shrink-0" />
                    <span>
                      Auto-progressing studio workflow: next status{' '}
                      <strong className="text-[var(--text-espresso-primary)]">{progression.nextStageLabel}</strong>{' '}
                      in <strong>{formatCountdown(progression.remainingMs)}</strong>
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--text-espresso-muted)] font-medium">
                    Est. full completion in ~{Math.max(1, Math.ceil(progression.estimatedCompletionMs / 60000))} min
                  </span>
                </div>
              )}

              {/* 6-Stage Live Stepper */}
              {order.status !== 'cancelled' && order.status !== 'rejected' && (
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                  {TRACKER_STAGES.map((stage, idx) => {
                    const Icon = stage.icon;
                    const completed = stageIdx >= idx;
                    return (
                      <div
                        key={stage.key}
                        className={`rounded-2xl border p-4 text-center space-y-2 transition-colors ${
                          completed
                            ? 'bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] border-[var(--bg-espresso-deep)]'
                            : 'bg-white border-[var(--border-light-subtle)] text-[var(--text-espresso-muted)]'
                        }`}
                      >
                        <Icon
                          className={`h-5 w-5 mx-auto ${
                            completed ? 'text-[var(--accent-gold-warm)]' : 'text-[var(--text-espresso-muted)]'
                          }`}
                        />
                        <p className="text-xs font-semibold">{stage.label}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              {canSelfCancel && (
                <div className="pt-4 border-t border-[var(--border-light-subtle)] flex items-center justify-between gap-4">
                  <p className="text-xs text-[var(--text-espresso-secondary)]">
                    Need to change plans? Self-serve cancellation is open before baking starts.
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      await storefrontService.cancelOrder(order.id, 'Customer cancelled before baking');
                      await fetchOrder(order.order_number);
                    }}
                    className="rounded-full border border-[var(--accent-berry-rose)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-berry-rose)]"
                  >
                    Cancel Order
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </StorefrontShell>
  );
}
