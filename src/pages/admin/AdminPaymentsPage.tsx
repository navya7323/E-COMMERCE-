import { useEffect, useMemo, useState } from 'react';
import { CreditCard, RefreshCw, RotateCcw, Search, ShieldCheck, Webhook } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import { processServerRazorpayRefund } from '@/lib/razorpay';
import type {
  AdminPaymentTransaction,
  AdminRefundRow,
  AdminWebhookEventRow,
} from '@/types/adminV2';

type TabView = 'transactions' | 'refunds' | 'webhooks';

export function AdminPaymentsPage() {
  const [tab, setTab] = useState<TabView>('transactions');
  const [payments, setPayments] = useState<AdminPaymentTransaction[]>([]);
  const [refunds, setRefunds] = useState<AdminRefundRow[]>([]);
  const [webhooks, setWebhooks] = useState<AdminWebhookEventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [refundTarget, setRefundTarget] = useState<AdminPaymentTransaction | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundBusy, setRefundBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function loadAll() {
    setLoading(true);
    try {
      const [payRows, refRows, whRows] = await Promise.all([
        adminV2Service.listPayments(),
        adminV2Service.listRefunds(),
        adminV2Service.listWebhookEvents(),
      ]);
      setPayments(payRows);
      setRefunds(refRows);
      setWebhooks(whRows);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (p.order_number || '').toLowerCase().includes(q) ||
        (p.customer_name || '').toLowerCase().includes(q) ||
        (p.razorpay_order_id || '').toLowerCase().includes(q) ||
        (p.razorpay_payment_id || '').toLowerCase().includes(q)
      );
    });
  }, [payments, search, statusFilter]);

  const metrics = useMemo(() => {
    const paidSum = payments
      .filter((p) => p.status === 'paid' || p.status === 'partially_refunded')
      .reduce((s, p) => s + Number(p.amount || 0), 0);
    const refundedSum = payments.reduce((s, p) => s + Number(p.refunded_amount || 0), 0);
    const failedCount = payments.filter((p) => p.status === 'failed').length;
    return { paidSum, refundedSum, failedCount, totalCount: payments.length };
  }, [payments]);

  async function submitRefund() {
    if (!refundTarget) return;
    setRefundBusy(true);
    setFeedback(null);
    try {
      const amt = Number(refundAmount) > 0 ? Number(refundAmount) : undefined;
      const res = await processServerRazorpayRefund({
        orderId: refundTarget.order_id,
        amountInr: amt,
        reason: refundReason || 'Admin dashboard refund',
      });
      setFeedback(`Refund ${res.refundId} processed (₹${res.refundedAmount.toLocaleString('en-IN')}).`);
      setRefundTarget(null);
      setRefundAmount('');
      setRefundReason('');
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Refund failed.');
    } finally {
      setRefundBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">Razorpay Reconciliation &amp; Audit</p>
          <h1 className="display-h2 mt-1">Payments &amp; Transactions</h1>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-light-subtle)] bg-white px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-cream-soft)]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Ledger
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-4">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-espresso-muted)]">Attempts Logged</p>
          <p className="font-display text-2xl font-medium mt-1">{metrics.totalCount}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-4">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-espresso-muted)]">Captured Volume</p>
          <p className="font-display text-2xl font-medium mt-1 text-emerald-700">
            ₹{metrics.paidSum.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-4">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-espresso-muted)]">Total Refunded</p>
          <p className="font-display text-2xl font-medium mt-1 text-[var(--accent-berry-rose)]">
            ₹{metrics.refundedSum.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-4">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-espresso-muted)]">Failed Attempts</p>
          <p className="font-display text-2xl font-medium mt-1">{metrics.failedCount}</p>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[var(--accent-gold-warm)]/40 bg-white px-4 py-2.5 text-xs font-medium">
          {feedback}
        </div>
      )}

      {/* Tabs & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-[var(--border-light-subtle)] bg-white p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('transactions')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 ${
              tab === 'transactions' ? 'bg-[var(--bg-espresso-deep)] text-white' : ''
            }`}
          >
            <CreditCard className="h-3.5 w-3.5" /> Payments ({payments.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('refunds')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 ${
              tab === 'refunds' ? 'bg-[var(--bg-espresso-deep)] text-white' : ''
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Refunds ({refunds.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('webhooks')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 ${
              tab === 'webhooks' ? 'bg-[var(--bg-espresso-deep)] text-white' : ''
            }`}
          >
            <Webhook className="h-3.5 w-3.5" /> Webhook Log ({webhooks.length})
          </button>
        </div>

        {tab === 'transactions' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order, customer, pay_..."
                className="rounded-full border border-[var(--border-light-subtle)] bg-white pl-8 pr-3 py-1.5"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-full border border-[var(--border-light-subtle)] bg-white px-3 py-1.5"
            >
              <option value="all">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="created">Created / Pending</option>
              <option value="authorized">Authorized</option>
              <option value="failed">Failed</option>
              <option value="partially_refunded">Partially Refunded</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {tab === 'transactions' && (
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] overflow-x-auto shadow-card-subtle">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-cream-soft)] uppercase tracking-[0.08em] text-[var(--text-espresso-muted)]">
              <tr>
                <th className="px-4 py-3">Order / Customer</th>
                <th className="px-4 py-3">Razorpay Order ID</th>
                <th className="px-4 py-3">Payment ID</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-light-subtle)]">
              {filteredPayments.map((p) => {
                const canRefund =
                  p.provider === 'razorpay' &&
                  Boolean(p.razorpay_payment_id) &&
                  (p.status === 'paid' || p.status === 'partially_refunded') &&
                  Number(p.refunded_amount || 0) < Number(p.amount);
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{p.order_number || p.order_id.slice(0, 8)}</p>
                      <p className="text-[11px] text-[var(--text-espresso-muted)]">{p.customer_name || 'Customer'}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">{p.razorpay_order_id || '—'}</td>
                    <td className="px-4 py-3 font-mono text-[11px]">{p.razorpay_payment_id || '—'}</td>
                    <td className="px-4 py-3 uppercase">{p.method || p.provider}</td>
                    <td className="px-4 py-3 text-right font-semibold">
                      ₹{Number(p.amount).toLocaleString('en-IN')}
                      {Number(p.refunded_amount || 0) > 0 && (
                        <span className="block text-[10px] text-[var(--accent-berry-rose)]">
                          Refunded ₹{Number(p.refunded_amount).toLocaleString('en-IN')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          p.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : p.status === 'failed'
                              ? 'bg-red-100 text-red-800'
                              : p.status === 'refunded' || p.status === 'partially_refunded'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        {p.verified_at && <ShieldCheck className="h-3 w-3" />}
                        {p.status}
                      </span>
                      {p.error_description && (
                        <p className="text-[10px] text-red-700 mt-0.5 max-w-[180px] truncate">{p.error_description}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-[var(--text-espresso-muted)]">
                      {new Date(p.created_at).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canRefund ? (
                        <button
                          type="button"
                          onClick={() => {
                            setRefundTarget(p);
                            setRefundAmount('');
                            setRefundReason('');
                          }}
                          className="rounded-full border border-[var(--border-light-subtle)] bg-white px-3 py-1 text-[11px] font-semibold hover:bg-[var(--bg-cream-soft)]"
                        >
                          Refund
                        </button>
                      ) : (
                        <span className="text-[11px] text-[var(--text-espresso-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredPayments.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-[var(--text-espresso-muted)]">
                    No payment records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'refunds' && (
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] overflow-x-auto shadow-card-subtle">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-cream-soft)] uppercase tracking-[0.08em] text-[var(--text-espresso-muted)]">
              <tr>
                <th className="px-4 py-3">Razorpay Refund ID</th>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-light-subtle)]">
              {refunds.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-[11px]">{r.razorpay_refund_id || '—'}</td>
                  <td className="px-4 py-3 font-mono text-[11px]">{r.order_id.slice(0, 8)}…</td>
                  <td className="px-4 py-3 text-right font-semibold">₹{Number(r.amount).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3">{r.reason || '—'}</td>
                  <td className="px-4 py-3 uppercase font-semibold">{r.status}</td>
                  <td className="px-4 py-3 text-[11px] text-[var(--text-espresso-muted)]">
                    {new Date(r.created_at).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
              {refunds.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--text-espresso-muted)]">
                    No refund entries recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'webhooks' && (
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] overflow-x-auto shadow-card-subtle">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-cream-soft)] uppercase tracking-[0.08em] text-[var(--text-espresso-muted)]">
              <tr>
                <th className="px-4 py-3">Event ID</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Order / Payment</th>
                <th className="px-4 py-3">Processed</th>
                <th className="px-4 py-3">Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-light-subtle)]">
              {webhooks.map((w) => (
                <tr key={w.id}>
                  <td className="px-4 py-3 font-mono text-[11px]">{w.event_id}</td>
                  <td className="px-4 py-3 font-semibold">{w.event_type}</td>
                  <td className="px-4 py-3 font-mono text-[11px]">
                    {w.razorpay_order_id || '—'} / {w.razorpay_payment_id || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={w.processed ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                      {w.processed ? 'Processed' : w.processing_error || 'Pending/Error'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[11px] text-[var(--text-espresso-muted)]">
                    {new Date(w.received_at).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
              {webhooks.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[var(--text-espresso-muted)]">
                    No Razorpay webhook events logged yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Refund Modal */}
      {refundTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4 text-xs">
            <h2 className="font-display text-xl font-medium">
              Issue Refund — {refundTarget.order_number || refundTarget.order_id.slice(0, 8)}
            </h2>
            <p className="text-[var(--text-espresso-secondary)]">
              Captured: ₹{Number(refundTarget.amount).toLocaleString('en-IN')} · Already refunded: ₹
              {Number(refundTarget.refunded_amount || 0).toLocaleString('en-IN')}
            </p>
            <div>
              <label className="block font-semibold mb-1">Refund Amount (₹, blank for full remaining)</label>
              <input
                type="number"
                min={1}
                step="0.01"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                placeholder="Leave blank for full refund"
                className="w-full rounded-xl border border-[var(--border-light-subtle)] px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Reason</label>
              <input
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Customer cancellation / quality adjustment"
                className="w-full rounded-xl border border-[var(--border-light-subtle)] px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="rounded-full border px-4 py-1.5 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={refundBusy}
                onClick={() => void submitRefund()}
                className="rounded-full bg-[var(--accent-berry-rose)] text-white px-4 py-1.5 font-semibold disabled:opacity-50"
              >
                {refundBusy ? 'Processing…' : 'Confirm Razorpay Refund'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
