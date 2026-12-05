import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CakeSlice,
  CheckCircle2,
  ChefHat,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  Truck,
} from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import { useAuth } from '@/context/AuthContext';
import type { StaffTaskItem } from '@/lib/staffPermissions';
import type {
  AdminNotificationItem,
  AdminOrderSnapshot,
  AdminProductFull,
} from '@/types/adminV2';

export function StaffDashboardPage() {
  const { user, profile, staffRole, hasPermission } = useAuth();
  const [orders, setOrders] = useState<AdminOrderSnapshot[]>([]);
  const [products, setProducts] = useState<AdminProductFull[]>([]);
  const [tasks, setTasks] = useState<StaffTaskItem[]>([]);
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);

  async function loadAll() {
    const [ords, prods, tsks, notifs] = await Promise.all([
      hasPermission('orders.view') ||
      hasPermission('deliveries.view_assigned') ||
      hasPermission('reports.view_financials')
        ? adminV2Service.listOrders()
        : Promise.resolve([]),
      hasPermission('products.view') || hasPermission('inventory.adjust_stock')
        ? adminV2Service.listProducts()
        : Promise.resolve([]),
      adminV2Service.listStaffTasks(),
      adminV2Service.listNotifications(),
    ]);
    setOrders(ords);
    setProducts(prods);
    setTasks(tsks);
    setNotifications(notifs);
  }

  useEffect(() => {
    void loadAll();
  }, [staffRole]);

  const myTasks = tasks.filter(
    (t) =>
      staffRole === 'super_admin' ||
      staffRole === 'store_manager' ||
      t.assigned_to === user?.id ||
      (staffRole === 'order_manager' && t.assigned_to === 'u-om') ||
      (staffRole === 'product_manager' && t.assigned_to === 'u-pm') ||
      (staffRole === 'delivery_staff' && t.assigned_to === 'u-del'),
  );

  const pendingReviews = orders.filter((o) => o.order_status === 'pending_design_review').length;
  const activeKitchen = orders.filter((o) =>
    ['confirmed', 'baking', 'decorating'].includes(o.order_status),
  ).length;
  const readyDispatch = orders.filter((o) => o.order_status === 'ready_for_dispatch').length;
  const outDelivery = orders.filter((o) => o.order_status === 'out_for_delivery').length;
  const deliveredCount = orders.filter((o) => o.order_status === 'delivered').length;
  const lowStockCount = products.reduce(
    (sum, p) => sum + p.variants.filter((v) => v.stock_quantity <= v.low_stock_threshold).length,
    0,
  );
  const paidOrders = orders.filter((o) => o.payment_status === 'paid').length;

  async function cycleTaskStatus(task: StaffTaskItem) {
    const next: StaffTaskItem['status'] =
      task.status === 'pending'
        ? 'in_progress'
        : task.status === 'in_progress'
          ? 'completed'
          : 'pending';
    await adminV2Service.updateStaffTaskStatus(task.id, next);
    await loadAll();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">
            {staffRole?.replace(/_/g, ' ')} Workspace
          </p>
          <h1 className="display-h2 mt-1">
            Welcome back, {profile?.full_name || user?.email?.split('@')[0] || 'Team Member'}
          </h1>
        </div>
        <Link
          to="/staff/activity"
          className="rounded-full border border-[var(--border-light-subtle)] bg-white px-4 py-2 text-xs font-semibold hover:border-[var(--accent-gold-warm)]"
        >
          View My Activity &amp; Stats →
        </Link>
      </div>

      {/* Role-Adaptive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {hasPermission('orders.view') && (
          <>
            <Link
              to="/staff/orders?status=pending_design_review"
              className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle hover:border-[var(--accent-gold-warm)] transition-colors"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-muted)] flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[var(--accent-berry-rose)]" /> Pending Design Review
              </p>
              <p className="font-display text-3xl font-semibold mt-2">{pendingReviews}</p>
            </Link>

            <Link
              to="/staff/orders"
              className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle hover:border-[var(--accent-gold-warm)] transition-colors"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-muted)] flex items-center gap-1.5">
                <ChefHat className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Baking &amp; Decorating
              </p>
              <p className="font-display text-3xl font-semibold mt-2">{activeKitchen}</p>
            </Link>
          </>
        )}

        {(hasPermission('products.view') || hasPermission('inventory.adjust_stock')) && (
          <Link
            to="/staff/inventory"
            className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle hover:border-[var(--accent-gold-warm)] transition-colors"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-muted)] flex items-center gap-1.5">
              <CakeSlice className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Low Stock Alerts
            </p>
            <p className="font-display text-3xl font-semibold mt-2">{lowStockCount}</p>
            <p className="text-[11px] text-[var(--text-espresso-muted)] mt-1">
              {products.length} active catalog items
            </p>
          </Link>
        )}

        {hasPermission('deliveries.view_assigned') && (
          <Link
            to="/staff/deliveries"
            className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle hover:border-[var(--accent-gold-warm)] transition-colors"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-muted)] flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Ready / Out for Delivery
            </p>
            <p className="font-display text-3xl font-semibold mt-2">{readyDispatch + outDelivery}</p>
            <p className="text-[11px] text-[var(--text-espresso-muted)] mt-1">
              {deliveredCount} completed drops
            </p>
          </Link>
        )}

        {hasPermission('reports.view_financials') && (
          <Link
            to="/staff/ledger"
            className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle hover:border-[var(--accent-gold-warm)] transition-colors"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-muted)] flex items-center gap-1.5">
              <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Paid vs. Pending Orders
            </p>
            <p className="font-display text-3xl font-semibold mt-2">
              {paidOrders} / {orders.length}
            </p>
          </Link>
        )}
      </div>

      {/* Tasks & Notifications Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4 shadow-card-subtle">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-medium flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Assigned Tasks Queue
            </h2>
            <span className="text-xs text-[var(--text-espresso-muted)]">
              {myTasks.filter((t) => t.status !== 'completed').length} open
            </span>
          </div>

          {myTasks.length === 0 ? (
            <p className="text-xs text-[var(--text-espresso-muted)] py-6 text-center">
              All assigned tasks are cleared!
            </p>
          ) : (
            <div className="space-y-3">
              {myTasks.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm">{t.title}</p>
                      <span className="rounded-full bg-[var(--bg-cream-primary)] px-2 py-0.5 text-[10px] font-semibold uppercase">
                        {t.priority}
                      </span>
                    </div>
                    {t.description && (
                      <p className="text-xs text-[var(--text-espresso-secondary)]">{t.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => cycleTaskStatus(t)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      t.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-900'
                        : t.status === 'in_progress'
                          ? 'bg-[var(--accent-gold-warm)]/25 text-[var(--text-espresso-primary)]'
                          : 'bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)]'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t.status.replace(/_/g, ' ')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4 shadow-card-subtle">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-medium flex items-center gap-2">
              <Bell className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Studio Alerts
            </h2>
            <span className="text-xs text-[var(--text-espresso-muted)]">
              {notifications.filter((n) => !n.is_read).length} unread
            </span>
          </div>

          <div className="space-y-2.5">
            {notifications.slice(0, 6).map((n) => (
              <div
                key={n.id}
                onClick={async () => {
                  await adminV2Service.markNotificationRead(n.id);
                  await loadAll();
                }}
                className={`rounded-xl border p-3.5 text-xs cursor-pointer transition-colors ${
                  n.is_read
                    ? 'border-[var(--border-light-subtle)] bg-white/60 text-[var(--text-espresso-muted)]'
                    : 'border-[var(--accent-gold-warm)]/40 bg-white font-medium'
                }`}
              >
                <p className="font-semibold text-[var(--text-espresso-primary)]">{n.title}</p>
                <p className="mt-0.5 text-[var(--text-espresso-secondary)]">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
