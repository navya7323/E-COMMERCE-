import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  IndianRupee,
  ReceiptIndianRupee,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import type { AdminOrderSnapshot } from '@/types/adminV2';

type RangePreset = '7d' | '30d' | '90d' | 'all';

export function AdminReportsPage() {
  const [orders, setOrders] = useState<AdminOrderSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<RangePreset>('30d');

  useEffect(() => {
    adminV2Service
      .listOrders()
      .then(setOrders)
      .finally(() => setLoading(false));
  }, []);

  const filteredOrders = useMemo(() => {
    if (range === 'all') return orders;
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
    const cutoff = Date.now() - days * 86400 * 1000;
    return orders.filter((o) => new Date(o.created_at).getTime() >= cutoff);
  }, [orders, range]);

  const metrics = useMemo(() => {
    const validOrders = filteredOrders.filter(
      (o) =>
        o.order_status !== 'cancelled' &&
        o.order_status !== 'refunded' &&
        o.order_status !== 'pending_payment',
    );
    const cancelledOrders = filteredOrders.filter(
      (o) => o.order_status === 'cancelled' || o.order_status === 'refunded',
    );
    const grossRevenue = validOrders.reduce((s, o) => s + Number(o.grand_total || 0), 0);
    const totalTax = validOrders.reduce(
      (s, o) => s + Number(o.cgst_total || 0) + Number(o.sgst_total || 0) + Number(o.igst_total || 0),
      0,
    );
    const totalDiscounts = validOrders.reduce((s, o) => s + Number(o.discount_total || 0), 0);
    const avgOrderValue = validOrders.length > 0 ? grossRevenue / validOrders.length : 0;

    const razorpayOrders = validOrders.filter((o) => o.payment_method === 'razorpay');
    const codOrders = validOrders.filter((o) => o.payment_method === 'cod');

    const productMap = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const o of validOrders) {
      for (const item of o.items) {
        const key = item.product_name_snapshot;
        const curr = productMap.get(key) ?? { name: key, qty: 0, revenue: 0 };
        curr.qty += item.quantity;
        curr.revenue += Number(item.line_total || 0);
        productMap.set(key, curr);
      }
    }
    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);

    const statusCounts = filteredOrders.reduce<Record<string, number>>((acc, o) => {
      acc[o.order_status] = (acc[o.order_status] || 0) + 1;
      return acc;
    }, {});

    return {
      totalCount: filteredOrders.length,
      validCount: validOrders.length,
      cancelledCount: cancelledOrders.length,
      grossRevenue,
      netSales: Math.max(0, grossRevenue - totalTax),
      totalTax,
      totalDiscounts,
      avgOrderValue,
      razorpayCount: razorpayOrders.length,
      razorpayTotal: razorpayOrders.reduce((s, o) => s + Number(o.grand_total || 0), 0),
      codCount: codOrders.length,
      codTotal: codOrders.reduce((s, o) => s + Number(o.grand_total || 0), 0),
      topProducts,
      statusCounts,
    };
  }, [filteredOrders]);

  function exportCsv() {
    const header = [
      'Order Number',
      'Date',
      'Customer',
      'Status',
      'Payment Method',
      'Payment Status',
      'Subtotal',
      'Discount',
      'Tax',
      'Grand Total',
    ];
    const rows = filteredOrders.map((o) => [
      o.order_number,
      o.created_at.slice(0, 10),
      `"${o.customer_name.replace(/"/g, '""')}"`,
      o.order_status,
      o.payment_method,
      o.payment_status,
      o.subtotal,
      o.discount_total,
      (Number(o.cgst_total || 0) + Number(o.sgst_total || 0) + Number(o.igst_total || 0)).toFixed(2),
      o.grand_total,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `caketattva-sales-report-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return <p className="py-12 text-center text-sm text-[var(--text-espresso-secondary)]">Generating sales &amp; order reports…</p>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">Analytics &amp; Compliance</p>
          <h1 className="display-h2 mt-1">Sales &amp; Order Reports</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-[var(--border-light-subtle)] bg-white p-1 text-xs font-semibold">
            {(
              [
                { id: '7d', label: '7 Days' },
                { id: '30d', label: '30 Days' },
                { id: '90d', label: '90 Days' },
                { id: 'all', label: 'All Time' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`rounded-full px-3.5 py-1 transition-colors ${
                  range === opt.id
                    ? 'bg-[var(--bg-espresso-deep)] text-white'
                    : 'text-[var(--text-espresso-secondary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-cocoa-cta)] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em]"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle">
          <div className="flex items-center justify-between text-[var(--text-espresso-muted)]">
            <span className="eyebrow-label">Gross Revenue</span>
            <IndianRupee className="h-4 w-4 text-[var(--accent-gold-warm)]" />
          </div>
          <p className="font-display text-3xl font-semibold mt-2">
            ₹{Math.round(metrics.grossRevenue).toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-[var(--text-espresso-muted)] mt-1">
            Net (ex-tax): ₹{Math.round(metrics.netSales).toLocaleString('en-IN')}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle">
          <div className="flex items-center justify-between text-[var(--text-espresso-muted)]">
            <span className="eyebrow-label">Orders Completed / Active</span>
            <ShoppingBag className="h-4 w-4 text-[var(--accent-gold-warm)]" />
          </div>
          <p className="font-display text-3xl font-semibold mt-2">{metrics.validCount}</p>
          <p className="text-[11px] text-[var(--text-espresso-muted)] mt-1">
            {metrics.cancelledCount} cancelled / refunded ({metrics.totalCount} total)
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle">
          <div className="flex items-center justify-between text-[var(--text-espresso-muted)]">
            <span className="eyebrow-label">Average Order Value</span>
            <TrendingUp className="h-4 w-4 text-[var(--accent-gold-warm)]" />
          </div>
          <p className="font-display text-3xl font-semibold mt-2">
            ₹{Math.round(metrics.avgOrderValue).toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-[var(--text-espresso-muted)] mt-1">
            Discounts given: ₹{Math.round(metrics.totalDiscounts).toLocaleString('en-IN')}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] p-5 shadow-card-subtle">
          <div className="flex items-center justify-between text-[var(--accent-gold-warm)]">
            <span className="eyebrow-label">Total GST Collected</span>
            <ReceiptIndianRupee className="h-4 w-4" />
          </div>
          <p className="font-display text-3xl font-semibold mt-2">
            ₹{metrics.totalTax.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-[var(--text-cream-secondary)] mt-1">
            CGST + SGST + IGST combined
          </p>
        </div>
      </div>

      {/* Payment Split & Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-4">
          <h2 className="font-display text-2xl font-medium flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Payment Method Split
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-4 space-y-1">
              <p className="uppercase tracking-[0.1em] text-[var(--text-espresso-muted)] font-semibold">
                Razorpay / Online
              </p>
              <p className="font-display text-2xl font-semibold">
                ₹{Math.round(metrics.razorpayTotal).toLocaleString('en-IN')}
              </p>
              <p className="text-[var(--text-espresso-secondary)]">{metrics.razorpayCount} orders</p>
            </div>
            <div className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-4 space-y-1">
              <p className="uppercase tracking-[0.1em] text-[var(--text-espresso-muted)] font-semibold">
                Cash on Delivery (COD)
              </p>
              <p className="font-display text-2xl font-semibold">
                ₹{Math.round(metrics.codTotal).toLocaleString('en-IN')}
              </p>
              <p className="text-[var(--text-espresso-secondary)]">{metrics.codCount} orders</p>
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
              Orders by Status
            </p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(metrics.statusCounts).map(([status, count]) => (
                <span
                  key={status}
                  className="rounded-full border border-[var(--border-light-subtle)] bg-white px-3 py-1 text-xs capitalize"
                >
                  {status.replace(/_/g, ' ')}: <strong>{count}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Top Products */}
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-4">
          <h2 className="font-display text-2xl font-medium">Top Selling Cakes &amp; Items</h2>
          {metrics.topProducts.length === 0 ? (
            <p className="text-xs text-[var(--text-espresso-muted)]">No sales recorded in this period.</p>
          ) : (
            <div className="divide-y divide-[var(--border-light-subtle)] text-xs">
              {metrics.topProducts.map((p) => (
                <div key={p.name} className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-sm">{p.name}</p>
                    <p className="text-[var(--text-espresso-muted)]">{p.qty} units sold</p>
                  </div>
                  <p className="font-semibold text-sm">
                    ₹{Math.round(p.revenue).toLocaleString('en-IN')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
