import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, ChefHat, Clock, Download, Eye, Truck, X, XCircle } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import { useAuth } from '@/context/AuthContext';
import { EditorialButton } from '@/components/ui/EditorialButton';
import type { AdminOrderSnapshot, AdminStaffUserRow } from '@/types/adminV2';

const KITCHEN_FLOW: { status: AdminOrderSnapshot['order_status']; label: string }[] = [
  { status: 'pending_design_review', label: 'Pending Review' },
  { status: 'confirmed', label: 'Confirmed' },
  { status: 'baking', label: 'Baking' },
  { status: 'decorating', label: 'Decorating' },
  { status: 'ready_for_dispatch', label: 'Ready to Dispatch' },
  { status: 'out_for_delivery', label: 'Out for Delivery' },
  { status: 'delivered', label: 'Delivered' },
];

export function StaffOrdersPage() {
  const [searchParams] = useSearchParams();
  const { hasPermission } = useAuth();
  const [orders, setOrders] = useState<AdminOrderSnapshot[]>([]);
  const [riders, setRiders] = useState<AdminStaffUserRow[]>([]);
  const [filter, setFilter] = useState<string>(searchParams.get('status') || 'active');
  const [selected, setSelected] = useState<AdminOrderSnapshot | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const canUpdateStatus = hasPermission('orders.update_status');
  const canApproveDesign = hasPermission('orders.approve_custom_design');
  const canAssignDelivery = hasPermission('orders.assign_delivery');

  async function load() {
    const [ordList, users] = await Promise.all([
      adminV2Service.listOrders(),
      adminV2Service.listAllUsers().catch(() => []),
    ]);
    setOrders(ordList);
    setRiders(
      users.filter((u) => u.is_active && ['delivery_staff', 'store_manager'].includes(u.role)),
    );
  }

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 30000);
    return () => clearInterval(timer);
  }, []);

  const filtered = orders.filter((o) => {
    if (filter === 'active') {
      return [
        'pending_design_review',
        'confirmed',
        'baking',
        'decorating',
        'ready_for_dispatch',
      ].includes(o.order_status);
    }
    if (filter === 'all') return true;
    return o.order_status === filter;
  });

  async function handleStatusChange(
    order: AdminOrderSnapshot,
    nextStatus: AdminOrderSnapshot['order_status'],
    notes?: string,
  ) {
    await adminV2Service.updateOrder(order.id, {
      order_status: nextStatus,
      ...(notes !== undefined ? { admin_notes: notes } : {}),
    });
    setFeedback(`${order.order_number} updated to ${nextStatus.replace(/_/g, ' ')}.`);
    await load();
    if (selected?.id === order.id) {
      setSelected({ ...order, order_status: nextStatus, admin_notes: notes ?? order.admin_notes });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">Order &amp; Kitchen Board</p>
          <h1 className="display-h2 mt-1">Kitchen Queue &amp; Dispatch</h1>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-xs font-semibold"
        >
          <option value="active">Active Kitchen Queue</option>
          <option value="all">All Orders</option>
          {KITCHEN_FLOW.map((s) => (
            <option key={s.status} value={s.status}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[var(--accent-gold-warm)]/40 bg-white px-4 py-2.5 text-xs font-medium flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-10 text-center">
          <ChefHat className="h-8 w-8 mx-auto text-[var(--accent-gold-warm)] mb-2" />
          <p className="font-display text-2xl">No orders in this filter</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((ord) => (
            <div
              key={ord.id}
              className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle space-y-4"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[var(--border-light-subtle)] pb-3">
                <div>
                  <p className="font-semibold text-base">{ord.order_number}</p>
                  <p className="text-xs text-[var(--text-espresso-muted)] flex items-center gap-1 mt-0.5">
                    <Clock className="h-3 w-3 text-[var(--accent-gold-warm)]" />
                    {ord.delivery_date} · {ord.delivery_slot_snapshot || ord.fulfillment_type}
                  </p>
                </div>
                <span className="rounded-full bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.1em]">
                  {ord.order_status.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="space-y-2.5">
                {ord.items.map((item) => {
                  const isEggless =
                    !String(item.variant_label_snapshot || '').toLowerCase().includes('contains egg') &&
                    !String(item.variant_label_snapshot || '').toLowerCase().includes('classic egg');
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-3 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm">
                          {item.product_name_snapshot} × {item.quantity}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            isEggless
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-[var(--accent-berry-rose)]/15 text-[var(--accent-berry-rose)]'
                          }`}
                        >
                          {isEggless ? '100% Eggless' : 'Contains Egg'}
                        </span>
                      </div>
                      <p className="text-[var(--text-espresso-muted)]">
                        {item.variant_label_snapshot || 'Standard'}
                      </p>
                      {item.cake_inscription && (
                        <p className="rounded-lg bg-[var(--bg-cream-primary)] px-2.5 py-1.5 italic">
                          Inscription: &ldquo;{item.cake_inscription}&rdquo;
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-light-subtle)]">
                <button
                  type="button"
                  onClick={() => {
                    setSelected(ord);
                    setNotesDraft(ord.admin_notes || '');
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-light-subtle)] bg-white px-3.5 py-1.5 text-xs font-semibold hover:border-[var(--accent-gold-warm)]"
                >
                  <Eye className="h-3.5 w-3.5" /> Inspect &amp; Actions
                </button>

                {canUpdateStatus && ord.order_status !== 'delivered' && (
                  <select
                    value={ord.order_status}
                    onChange={(e) =>
                      handleStatusChange(ord, e.target.value as AdminOrderSnapshot['order_status'])
                    }
                    className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-1.5 text-xs font-semibold"
                  >
                    {KITCHEN_FLOW.map((s) => (
                      <option key={s.status} value={s.status}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Order Detail & Custom Photo Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-xl h-full bg-[var(--bg-cream-soft)] p-6 shadow-2xl overflow-y-auto space-y-5">
            <div className="flex items-start justify-between border-b border-[var(--border-light-subtle)] pb-4">
              <div>
                <p className="eyebrow-label text-[var(--accent-gold-warm)]">{selected.order_number}</p>
                <h2 className="font-display text-2xl font-medium">{selected.customer_name}</h2>
                <p className="text-xs text-[var(--text-espresso-secondary)]">
                  {selected.customer_phone} · {selected.delivery_date} ({selected.delivery_slot_snapshot || selected.fulfillment_type})
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            {selected.items.some((i) => i.custom_photo_url) && (
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.1em]">
                  Uploaded Custom Artwork
                </p>
                {selected.items.map(
                  (i) =>
                    i.custom_photo_url && (
                      <div
                        key={i.id}
                        className="rounded-2xl border border-[var(--border-light-subtle)] bg-white p-3 space-y-2"
                      >
                        <img
                          src={i.custom_photo_url}
                          alt={i.product_name_snapshot}
                          className="max-h-48 w-full object-contain rounded-xl"
                        />
                        <a
                          href={i.custom_photo_url}
                          download
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-cocoa-cta)] underline"
                        >
                          <Download className="h-3.5 w-3.5" /> Download Artwork
                        </a>
                      </div>
                    ),
                )}
              </div>
            )}

            {canApproveDesign && selected.order_status === 'pending_design_review' && (
              <div className="rounded-2xl border border-[var(--accent-gold-warm)]/40 bg-white p-4 space-y-3">
                <p className="text-xs font-semibold uppercase">Custom Design Approval</p>
                <input
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Studio approval or revision notes…"
                  className="w-full rounded-xl border border-[var(--border-light-subtle)] px-3 py-2 text-xs"
                />
                <div className="flex gap-2">
                  <EditorialButton
                    variant="solid-dark"
                    onClick={() =>
                      handleStatusChange(
                        selected,
                        'confirmed',
                        notesDraft || 'Design approved by studio team',
                      )
                    }
                  >
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Start Kitchen
                    </span>
                  </EditorialButton>
                  <button
                    type="button"
                    onClick={() =>
                      handleStatusChange(
                        selected,
                        'cancelled',
                        notesDraft || 'Revision needed on uploaded artwork',
                      )
                    }
                    className="rounded-full border border-[var(--accent-berry-rose)] px-4 py-2 text-xs font-semibold text-[var(--accent-berry-rose)] inline-flex items-center gap-1"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </div>
            )}

            {canAssignDelivery && (
              <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-white p-4 space-y-2.5">
                <p className="text-xs font-semibold uppercase flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Assign Delivery Rider
                </p>
                <select
                  defaultValue=""
                  onChange={async (e) => {
                    if (!e.target.value) return;
                    await adminV2Service.assignOrderToStaff(selected.id, {
                      assigned_delivery_staff_id: e.target.value,
                    });
                    setFeedback(`Assigned delivery rider for ${selected.order_number}.`);
                  }}
                  className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="">Choose rider from fleet…</option>
                  {riders.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.full_name || r.email} ({r.phone || r.role})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
