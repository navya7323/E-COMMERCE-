import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  Image as ImageIcon,
  AlertTriangle,
  Users,
  ArrowRight,
  ScrollText,
} from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import type {
  AdminActivityLogItem,
  AdminOrderSnapshot,
  AdminProductFull,
  AdminStaffUserRow,
} from '@/types/adminV2';

export function AdminDashboardPage() {
  const [orders, setOrders] = useState<AdminOrderSnapshot[]>([]);
  const [products, setProducts] = useState<AdminProductFull[]>([]);
  const [users, setUsers] = useState<AdminStaffUserRow[]>([]);
  const [logs, setLogs] = useState<AdminActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      adminV2Service.listOrders(),
      adminV2Service.listProducts(),
      adminV2Service.listAllUsers(),
      adminV2Service.listActivityLogs(),
    ])
      .then(([o, p, u, l]) => {
        setOrders(o);
        setProducts(p);
        setUsers(u);
        setLogs(l);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="py-12 text-center text-sm text-[var(--text-espresso-secondary)]">Loading executive metrics…</p>;
  }

  const activeOrders = orders.filter((o) => o.order_status !== 'cancelled' && o.order_status !== 'refunded');
  const totalRevenue = activeOrders.reduce((s, o) => s + Number(o.grand_total), 0);
  const pendingDesignReviews = orders.filter((o) => o.order_status === 'pending_design_review').length;
  const activeCustomers = users.filter((u) => u.role === 'customer' && u.is_active).length;

  const lowStockVariants = products.flatMap((p) =>
    p.variants
      .filter((v) => v.stock_quantity <= v.low_stock_threshold)
      .map((v) => ({ productName: p.name, ...v })),
  );

  const statusBreakdown = orders.reduce<Record<string, number>>((acc, o) => {
    acc[o.order_status] = (acc[o.order_status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">Executive Overview</p>
          <h1 className="display-h2 mt-1">Patisserie Performance</h1>
        </div>
        {pendingDesignReviews > 0 && (
          <Link
            to="/admin/orders?status=pending_design_review"
            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-berry-rose)] px-4 py-2 text-xs font-semibold text-white"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>{pendingDesignReviews} Custom Cake Review Pending</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle">
          <div className="flex items-center justify-between text-[var(--text-espresso-muted)]">
            <span className="eyebrow-label">Total Revenue</span>
            <IndianRupee className="h-4 w-4 text-[var(--accent-gold-warm)]" />
          </div>
          <p className="font-display text-3xl font-semibold mt-3">₹{totalRevenue.toLocaleString('en-IN')}</p>
        </div>

        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle">
          <div className="flex items-center justify-between text-[var(--text-espresso-muted)]">
            <span className="eyebrow-label">Total Orders</span>
            <ShoppingBag className="h-4 w-4 text-[var(--accent-gold-warm)]" />
          </div>
          <p className="font-display text-3xl font-semibold mt-3">{orders.length}</p>
        </div>

        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle">
          <div className="flex items-center justify-between text-[var(--text-espresso-muted)]">
            <span className="eyebrow-label">Design Reviews</span>
            <ImageIcon className="h-4 w-4 text-[var(--accent-berry-rose)]" />
          </div>
          <p className="font-display text-3xl font-semibold mt-3">{pendingDesignReviews}</p>
        </div>

        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle">
          <div className="flex items-center justify-between text-[var(--text-espresso-muted)]">
            <span className="eyebrow-label">Low-Stock Alerts</span>
            <AlertTriangle className="h-4 w-4 text-[var(--accent-berry-rose)]" />
          </div>
          <p className="font-display text-3xl font-semibold mt-3">{lowStockVariants.length}</p>
        </div>

        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] p-5 shadow-card-subtle">
          <div className="flex items-center justify-between text-[var(--accent-gold-warm)]">
            <span className="eyebrow-label">Active Customers</span>
            <Users className="h-4 w-4" />
          </div>
          <p className="font-display text-3xl font-semibold mt-3">{activeCustomers}</p>
        </div>
      </div>

      {/* Breakdown & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-4">
          <h2 className="font-display text-2xl font-medium">Order Status Breakdown</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {Object.entries(statusBreakdown).map(([st, count]) => (
              <div key={st} className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
                  {st.replace(/_/g, ' ')}
                </p>
                <p className="font-display text-2xl font-semibold mt-1">{count}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-4">
          <h2 className="font-display text-2xl font-medium">Low-Stock Variant Alerts</h2>
          {lowStockVariants.length === 0 ? (
            <p className="text-xs text-[var(--text-espresso-muted)]">All variant stock levels are healthy.</p>
          ) : (
            <div className="space-y-2.5">
              {lowStockVariants.map((lv) => (
                <div
                  key={lv.id}
                  className="rounded-xl border border-[var(--accent-berry-rose)]/30 bg-[var(--accent-berry-rose)]/5 px-4 py-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold">
                      {lv.productName} ({lv.weight_label})
                    </p>
                    <p className="text-[var(--text-espresso-muted)]">SKU: {lv.sku}</p>
                  </div>
                  <span className="font-bold text-[var(--accent-berry-rose)]">
                    {lv.stock_quantity} left (min {lv.low_stock_threshold})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders + Recent Activity Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-4 overflow-x-auto">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-medium">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-semibold underline">
              View All →
            </Link>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="text-[var(--text-espresso-muted)] uppercase border-b border-[var(--border-light-subtle)]">
              <tr>
                <th className="py-2">Order</th>
                <th className="py-2">Customer</th>
                <th className="py-2">Status</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-light-subtle)]">
              {orders.slice(0, 5).map((o) => (
                <tr key={o.id}>
                  <td className="py-2.5 font-semibold">{o.order_number}</td>
                  <td className="py-2.5">{o.customer_name}</td>
                  <td className="py-2.5 capitalize">{o.order_status.replace(/_/g, ' ')}</td>
                  <td className="py-2.5 text-right font-semibold">₹{o.grand_total.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-medium flex items-center gap-2">
              <ScrollText className="h-4 w-4 text-[var(--accent-gold-warm)]" /> Recent Activity
            </h2>
            <Link to="/admin/logs" className="text-xs font-semibold underline">
              Audit Log →
            </Link>
          </div>
          <div className="space-y-2.5">
            {logs.slice(0, 5).map((log) => (
              <div key={log.id} className="rounded-xl bg-white border border-[var(--border-light-subtle)] p-3 text-xs">
                <p className="font-semibold">
                  {log.action} on <code>{log.entity_type}</code>
                </p>
                <p className="text-[11px] text-[var(--text-espresso-muted)]">
                  Role: {log.actor_role || 'system'} · {log.created_at.slice(0, 16).replace('T', ' ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
