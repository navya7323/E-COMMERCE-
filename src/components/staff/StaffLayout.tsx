import { useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  Activity,
  CakeSlice,
  ChefHat,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Sparkles,
  Store,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { StaffLoginPage } from '@/pages/staff/StaffLoginPage';
import type { StaffPermissionKey } from '@/lib/staffPermissions';
import type { StaffRole } from '@/types/database';

interface StaffWorkspaceNav {
  to: string;
  label: string;
  icon: typeof CakeSlice;
  requiredAny?: StaffPermissionKey[];
  exact?: boolean;
}

const STAFF_WORKSPACES: StaffWorkspaceNav[] = [
  {
    to: '/staff',
    label: 'Dashboard & Tasks',
    icon: LayoutDashboard,
    exact: true,
  },
  {
    to: '/staff/orders',
    label: 'Orders & Kitchen',
    icon: ChefHat,
    requiredAny: ['orders.view'],
  },
  {
    to: '/staff/inventory',
    label: 'Products & Inventory',
    icon: CakeSlice,
    requiredAny: ['products.view', 'inventory.adjust_stock'],
  },
  {
    to: '/staff/support',
    label: 'Support & Reviews',
    icon: MessageSquare,
    requiredAny: ['customers.view_basic', 'support.manage_reviews_and_inquiries'],
  },
  {
    to: '/staff/deliveries',
    label: 'Delivery Run-Sheet',
    icon: Truck,
    requiredAny: ['deliveries.view_assigned'],
  },
  {
    to: '/staff/ledger',
    label: 'GST & Ledger',
    icon: FileSpreadsheet,
    requiredAny: ['reports.view_financials'],
  },
  {
    to: '/staff/activity',
    label: 'Activity History',
    icon: Activity,
  },
  {
    to: '/staff/profile',
    label: 'My Profile & Role',
    icon: UserCheck,
  },
];

export function StaffLayout() {
  const { staffRole, isLoading, isDemoMode, hasPermission, signOut, enterDemoRole } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg-cream-primary)] flex items-center justify-center">
        <p className="eyebrow-label text-[var(--text-espresso-secondary)]">Verifying Staff Permissions…</p>
      </div>
    );
  }

  if (!staffRole) {
    return <StaffLoginPage />;
  }

  function isNavPermitted(ws: StaffWorkspaceNav): boolean {
    if (!ws.requiredAny || ws.requiredAny.length === 0) return true;
    return ws.requiredAny.some((k) => hasPermission(k));
  }

  const permittedWorkspaces = STAFF_WORKSPACES.filter(isNavPermitted);

  // Route guard supporting both Phase 3 paths & legacy aliases (/staff/kitchen, /staff/catalog)
  const routeCheckPath =
    location.pathname.startsWith('/staff/kitchen')
      ? '/staff/orders'
      : location.pathname.startsWith('/staff/catalog')
        ? '/staff/inventory'
        : location.pathname;

  const matchedNav = STAFF_WORKSPACES.find((w) =>
    w.exact ? routeCheckPath === w.to || routeCheckPath === `${w.to}/` : routeCheckPath.startsWith(w.to),
  );

  if (matchedNav && !isNavPermitted(matchedNav)) {
    return <Navigate to="/staff" replace />;
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-5 bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)]">
      <div className="space-y-7 overflow-y-auto">
        <div className="flex items-center justify-between">
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            <BrandLogo tone="light-ink" size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-full p-1.5"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Staff Workspaces">
          {permittedWorkspaces.map((ws) => {
            const Icon = ws.icon;
            return (
              <NavLink
                key={ws.to}
                to={ws.to}
                end={Boolean(ws.exact)}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--bg-espresso-card)] text-[var(--accent-gold-warm)] border border-[var(--border-dark-subtle)]'
                      : 'text-[var(--text-cream-secondary)] hover:bg-[var(--bg-espresso-card)]/60'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{ws.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {isDemoMode && (
          <div className="rounded-xl border border-[var(--border-dark-subtle)] bg-[var(--bg-espresso-card)]/70 p-3 space-y-2">
            <p className="text-[10px] uppercase tracking-[0.12em] text-[var(--accent-gold-warm)] font-semibold">
              Preview Role Switcher
            </p>
            <select
              value={staffRole}
              onChange={(e) => enterDemoRole(e.target.value as StaffRole)}
              aria-label="Switch preview staff role"
              className="w-full rounded-lg bg-[var(--bg-espresso-deep)] border border-[var(--border-dark-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-cream-primary)]"
            >
              <option value="store_manager">store_manager</option>
              <option value="order_manager">order_manager</option>
              <option value="product_manager">product_manager</option>
              <option value="delivery_staff">delivery_staff</option>
              <option value="accountant">accountant</option>
              <option value="super_admin">super_admin</option>
            </select>
          </div>
        )}
      </div>

      <div className="space-y-2 border-t border-[var(--border-dark-subtle)] pt-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs text-[var(--text-cream-secondary)] hover:bg-[var(--bg-espresso-card)]"
        >
          <Store className="h-4 w-4" /> Storefront
        </Link>
        <button
          type="button"
          onClick={() => signOut()}
          className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs text-[var(--text-cream-muted)] hover:bg-[var(--bg-espresso-card)]"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-cream-primary)] text-[var(--text-espresso-primary)] flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 h-full shadow-2xl">{sidebarContent}</div>
          <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--border-light-subtle)] bg-[rgba(244,236,228,0.92)] backdrop-blur-md px-4 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-[var(--border-light-subtle)] p-2"
              aria-label="Open staff menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <p className="eyebrow-label text-[var(--text-espresso-muted)]">CAKETATTVA STAFF PORTAL</p>
              <p className="text-xs font-semibold">{matchedNav?.label || 'Operations'}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {isDemoMode && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[var(--accent-gold-warm)]/40 bg-white px-3 py-1 text-[11px] font-semibold">
                <Sparkles className="h-3 w-3 text-[var(--accent-gold-warm)]" /> Preview Mode
              </span>
            )}
            <span className="rounded-full bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]">
              {staffRole.replace(/_/g, ' ')}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-[1360px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
