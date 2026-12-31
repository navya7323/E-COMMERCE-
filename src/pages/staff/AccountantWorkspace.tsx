import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Lock, IndianRupee } from 'lucide-react';
import { staffService, type FinancialLedgerRow } from '@/lib/staffService';
import { EditorialButton } from '@/components/ui/EditorialButton';

/**
 * Accountant Workspace (/staff/ledger)
 * Strictly READ-ONLY access to payments, refunds, sales summaries, and GST tax exports.
 */
export function AccountantWorkspace() {
  const [rows, setRows] = useState<FinancialLedgerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterMethod, setFilterMethod] = useState<'all' | 'razorpay' | 'cod'>('all');

  useEffect(() => {
    staffService
      .listFinancialLedger()
      .then(setRows)
      .finally(() => setLoading(false));
  }, []);

  const filtered = rows.filter((r) => (filterMethod === 'all' ? true : r.paymentMethod === filterMethod));

  const grossCaptured = filtered
    .filter((r) => r.paymentStatus === 'captured' || r.paymentStatus === 'cod_collected')
    .reduce((s, r) => s + r.totalAmount, 0);

  const codPending = filtered
    .filter(
      (r) =>
        r.paymentStatus === 'cod_pending' ||
        (r.paymentMethod === 'cod' && r.paymentStatus === 'pending' && r.orderStatus !== 'cancelled'),
    )
    .reduce((s, r) => s + r.totalAmount, 0);

  const totalRefunded = filtered
    .filter((r) => r.paymentStatus === 'refunded' || r.paymentStatus === 'partially_refunded')
    .reduce((s, r) => s + r.totalAmount, 0);

  const totalTax = filtered.reduce((s, r) => s + r.taxCgst + r.taxSgst + r.taxIgst, 0);

  function exportCsv() {
    const headers = [
      'Order Number',
      'Invoice Number',
      'Date',
      'Customer',
      'Payment Method',
      'Payment Status',
      'Order Status',
      'Subtotal',
      'Discount',
      'Delivery & Slot',
      'CGST',
      'SGST',
      'IGST',
      'Total INR',
    ];
    const lines = [
      headers.join(','),
      ...filtered.map((r) =>
        [
          r.orderNumber,
          r.invoiceNumber || 'Pending',
          r.date,
          `"${r.customerName.replace(/"/g, '""')}"`,
          r.paymentMethod,
          r.paymentStatus,
          r.orderStatus,
          r.subtotal,
          r.discount,
          r.deliveryAndSlotFee,
          r.taxCgst,
          r.taxSgst,
          r.taxIgst,
          r.totalAmount,
        ].join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `caketattva-gst-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 eyebrow-label text-[var(--text-espresso-muted)]">
            <Lock className="h-3 w-3 text-[var(--accent-gold-warm)]" /> Read-Only Financial &amp; GST Scope
          </span>
          <h1 className="display-h2 mt-1">Financial &amp; Tax Ledger</h1>
        </div>

        <EditorialButton variant="solid-dark" onClick={exportCsv}>
          <span className="inline-flex items-center gap-2">
            <Download className="h-3.5 w-3.5" /> Export GST CSV
          </span>
        </EditorialButton>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5">
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">Settled Receipts</p>
          <p className="font-display text-3xl font-semibold mt-2">
            ₹{grossCaptured.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5">
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">COD Pending Collection</p>
          <p className="font-display text-3xl font-semibold mt-2">
            ₹{codPending.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5">
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">Refunded Volume</p>
          <p className="font-display text-3xl font-semibold mt-2 text-[var(--accent-berry-rose)]">
            ₹{totalRefunded.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5">
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">Recorded Tax (GST)</p>
          <p className="font-display text-3xl font-semibold mt-2 flex items-center gap-1">
            <IndianRupee className="h-5 w-5 text-[var(--accent-gold-warm)]" />
            {totalTax.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {(['all', 'razorpay', 'cod'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setFilterMethod(m)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold uppercase ${
              filterMethod === m
                ? 'bg-[var(--bg-espresso-deep)] text-white'
                : 'bg-white border border-[var(--border-light-subtle)]'
            }`}
          >
            {m === 'all' ? 'All Payments' : m}
          </button>
        ))}
      </div>

      {/* Ledger Table */}
      {loading ? (
        <p className="text-sm text-[var(--text-espresso-secondary)]">Loading ledger…</p>
      ) : (
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] overflow-x-auto shadow-card-subtle">
          <div className="px-5 py-3.5 border-b border-[var(--border-light-subtle)] flex items-center gap-2 text-xs font-semibold">
            <FileSpreadsheet className="h-4 w-4 text-[var(--accent-gold-warm)]" />
            <span>{filtered.length} Transactions (Read-Only View)</span>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-cream-soft)] uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
              <tr>
                <th className="px-4 py-3">Order / Invoice</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Method / Status</th>
                <th className="px-4 py-3">Subtotal</th>
                <th className="px-4 py-3">Tax (C+S / I)</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-light-subtle)]">
              {filtered.map((row) => (
                <tr key={row.orderId}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-sm">{row.orderNumber}</p>
                    <p className="text-[11px] text-[var(--text-espresso-muted)]">
                      {row.invoiceNumber || 'Invoice generated on completion'}
                    </p>
                  </td>
                  <td className="px-4 py-3">{row.date}</td>
                  <td className="px-4 py-3 font-medium">{row.customerName}</td>
                  <td className="px-4 py-3 uppercase">
                    {row.paymentMethod} · {row.paymentStatus}
                  </td>
                  <td className="px-4 py-3">₹{row.subtotal.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3">
                    ₹{(row.taxCgst + row.taxSgst + row.taxIgst).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-sm">
                    ₹{row.totalAmount.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
