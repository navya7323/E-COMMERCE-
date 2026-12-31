import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  CakeSlice,
  Factory,
  ClipboardList,
  ReceiptIndianRupee,
  Truck,
  TicketPercent,
  Users,
  ShieldCheck,
  Settings,
  ScrollText,
  Bell,
  Menu,
  X,
  LogOut,
  Sparkles,
  BarChart3,
  CreditCard,
  MessageSquare,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { adminV2Service } from '@/lib/adminV2Service';
import type { AdminNotificationItem } from '@/types/adminV2';
import type { StaffRole } from '@/types/database';

interface AdminNavEntry {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  roles: StaffRole[];
}

const ADMIN_NAV: AdminNavEntry[] = [
  {
    to: '/admin',
    label: 'Dashboard',
    icon: LayoutDashboard,
    end: true,
    roles: ['super_admin', 'store_manager', 'product_manager', 'order_manager', 'accountant'],
  },
  {
    to: '/admin/catalog',
    label: 'Catalog & Variants',
    icon: CakeSlice,
    roles: ['super_admin', 'store_manager', 'product_manager'],
  },
  {
    to: '/admin/suppliers',
    label: 'Suppliers & Restocks',
    icon: Factory,
    roles: ['super_admin', 'store_manager', 'product_manager'],
  },
  {
    to: '/admin/orders',
    label: 'Orders & Invoices',
    icon: ClipboardList,
    roles: ['super_admin', 'store_manager', 'order_manager', 'accountant'],
  },
  {
    to: '/admin/payments',
    label: 'Payments & Refunds',
    icon: CreditCard,
    roles: ['super_admin', 'store_manager', 'accountant'],
  },
  {
    to: '/admin/reports',
    label: 'Sales & Order Reports',
    icon: BarChart3,
    roles: ['super_admin', 'store_manager', 'accountant'],
  },
  {
    to: '/admin/enquiries',
    label: 'Customer Enquiries',
    icon: MessageSquare,
    roles: ['super_admin', 'store_manager', 'order_manager'],
  },
  {
    to: '/admin/marketing',
    label: 'Coupons & CMS Banners',
    icon: TicketPercent,
    roles: ['super_admin', 'store_manager'],
  },
  {
    to: '/admin/customers',
    label: 'Customers & Reviews',
    icon: Users,
    roles: ['super_admin', 'store_manager'],
  },
  {
    to: '/admin/tax-settings',
    label: 'GST Rates & HSN',
    icon: ReceiptIndianRupee,
    roles: ['super_admin', 'store_manager', 'accountant'],
  },
  {
    to: '/admin/shipping',
    label: 'Shipping & Slots',
    icon: Truck,
    roles: ['super_admin', 'store_manager'],
  },
  {
    to: '/admin/staff',
    label: 'Staff & RBAC',
    icon: ShieldCheck,
    roles: ['super_admin', 'store_manager'],
  },
  {
    to: '/admin/logs',
    label: 'Activity Logs',
    icon: ScrollText,
    roles: ['super_admin', 'store_manager', 'accountant'],
  },
  {
    to: '/admin/settings',
    label: 'Business Settings',
    icon: Settings,
    roles: ['super_admin', 'store_manager'],
  },
];

export function AdminLayout() {
  const { user, userRole, staffRole, isLoading, isDemoMode, signOut, enterDemoRole, verifyServerAdminAccess } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);
  const [serverCheckDone, setServerCheckDone] = useState(false);
  const [serverAuthorized, setServerAuthorized] = useState(false);

  useEffect(() => {
    let active = true;
    if (isLoading) return;
    if (!user && !isDemoMode) {
      setServerAuthorized(false);
      setServerCheckDone(true);
      return;
    }
    verifyServerAdminAccess()
      .then((res) => {
        if (!active) return;
        setServerAuthorized(res.authorized);
        setServerCheckDone(true);
      })
      .catch(() => {
        if (!active) return;
        setServerAuthorized(false);
        setServerCheckDone(true);
      });
    return () => {
      active = false;
    };
  }, [user?.id, userRole, isLoading, isDemoMode]);

  useEffect(() => {
    if (!staffRole || staffRole === 'delivery_staff' || !serverAuthorized) return;
    adminV2Service.listNotifications().then(setNotifications).catch(() => {});
  }, [staffRole, serverAuthorized]);

  if (isLoading || !serverCheckDone) {
    return (
      <div className="min-h-screen bg-[var(--bg-cream-primary)] flex items-center justify-center">
        <p className="eyebrow-label text-[var(--text-espresso-secondary)]">Verifying Admin Session…</p>
      </div>
    );
  }

  const isAllowedAdminRole =
    staffRole &&
    ['super_admin', 'store_manager', 'product_manager', 'order_manager', 'accountant'].includes(
      staffRole,
    );

  if (!serverAuthorized || !isAllowedAdminRole || userRole === 'customer' || (!user && !isDemoMode)) {
    return <Navigate to="/admin/login" replace />;
  }

  const visibleNav = ADMIN_NAV.filter((item) => item.roles.includes(staffRole));
  const currentEntry = ADMIN_NAV.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
  );
  if (currentEntry && !currentEntry.roles.includes(staffRole)) {
    return <Navigate to="/admin" replace />;
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4 bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] overflow-y-auto">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-1">
          <Link to="/admin" onClick={() => setSidebarOpen(false)}>
            <BrandLogo tone="light-ink" size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-full p-1.5 text-[var(--text-cream-secondary)]"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Admin Navigation">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--bg-espresso-card)] text-[var(--accent-gold-warm)] border border-[var(--border-dark-subtle)]'
                      : 'text-[var(--text-cream-secondary)] hover:bg-[var(--bg-espresso-card)]/60 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {isDemoMode && (
          <div className="rounded-xl border border-[var(--border-dark-subtle)] bg-[var(--bg-espresso-card)]/70 p-3 space-y-1.5">
            <span className="block text-[10px] uppercase tracking-[0.1em] text-[var(--accent-gold-warm)] font-semibold">
              Preview RBAC Role
            </span>
            <select
              value={staffRole}
              onChange={(e) => enterDemoRole(e.target.value as StaffRole)}
              className="w-full rounded-lg bg-[var(--bg-espresso-deep)] border border-[var(--border-dark-subtle)] px-2 py-1 text-xs text-white"
            >
              <option value="super_admin">super_admin</option>
              <option value="store_manager">store_manager</option>
              <option value="product_manager">product_manager</option>
              <option value="order_manager">order_manager</option>
              <option value="accountant">accountant</option>
            </select>
          </div>
        )}
      </div>

      <div className="border-t border-[var(--border-dark-subtle)] pt-3 mt-4">
        <button
          type="button"
          onClick={() => signOut()}
          className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs text-[var(--text-cream-muted)] hover:bg-[var(--bg-espresso-card)] hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out ({staffRole})</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-cream-soft)] text-[var(--text-espresso-primary)] flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 h-full shadow-2xl">{sidebarContent}</div>
          <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--border-light-subtle)] bg-[rgba(248,242,236,0.92)] backdrop-blur-md px-4 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-[var(--border-light-subtle)] p-2"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <p className="eyebrow-label text-[var(--text-espresso-muted)]">CAKETATTVA ADMIN</p>
              <p className="text-xs font-semibold">{currentEntry?.label || 'Executive Studio'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 relative">
            {isDemoMode && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[var(--accent-gold-warm)]/40 bg-white px-3 py-1 text-[11px] font-semibold">
                <Sparkles className="h-3 w-3 text-[var(--accent-gold-warm)]" /> Preview Mode
              </span>
            )}

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Admin notifications"
                className="relative h-9 w-9 rounded-full border border-[var(--border-light-subtle)] bg-white flex items-center justify-center"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[var(--accent-berry-rose)] text-white text-[10px] font-semibold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] shadow-2xl p-4 z-50 space-y-3">
                  <div className="flex items-center justify-between border-b border-[var(--border-light-subtle)] pb-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.1em]">Notifications</span>
                    <button type="button" onClick={() => setNotifOpen(false)}>
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[var(--text-espresso-muted)]">All caught up.</p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={async () => {
                            await adminV2Service.markNotificationRead(n.id);
                            setNotifications((prev) =>
                              prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)),
                            );
                          }}
                          className={`w-full text-left rounded-xl p-2.5 text-xs border ${
                            n.is_read
                              ? 'bg-white border-transparent opacity-70'
                              : 'bg-[var(--bg-cream-primary)] border-[var(--accent-gold-warm)]/30'
                          }`}
                        >
                          <p className="font-semibold">{n.title}</p>
                          <p className="text-[11px] text-[var(--text-espresso-secondary)] mt-0.5">{n.message}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <span className="rounded-full bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]">
              {staffRole.replace('_', ' ')}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
