import { useState, type FormEvent } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  CakeSlice,
  ChefHat,
  Truck,
  FileSpreadsheet,
  Store,
  LogOut,
  Lock,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { useAuth } from '@/context/AuthContext';
import type { StaffRole } from '@/types/database';

interface StaffWorkspaceNav {
  to: string;
  label: string;
  icon: typeof CakeSlice;
  allowedRoles: StaffRole[];
}

const STAFF_WORKSPACES: StaffWorkspaceNav[] = [
  {
    to: '/staff/catalog',
    label: 'Product Manager',
    icon: CakeSlice,
    allowedRoles: ['super_admin', 'store_manager', 'product_manager'],
  },
  {
    to: '/staff/kitchen',
    label: 'Kitchen Queue',
    icon: ChefHat,
    allowedRoles: ['super_admin', 'store_manager', 'order_manager'],
  },
  {
    to: '/staff/deliveries',
    label: 'Delivery Run-Sheet',
    icon: Truck,
    allowedRoles: ['super_admin', 'store_manager', 'delivery_staff'],
  },
  {
    to: '/staff/ledger',
    label: 'Financial & GST Ledger',
    icon: FileSpreadsheet,
    allowedRoles: ['super_admin', 'store_manager', 'accountant'],
  },
];

export function getDefaultRouteForStaffRole(role: StaffRole | null): string {
  switch (role) {
    case 'product_manager':
      return '/staff/catalog';
    case 'order_manager':
      return '/staff/kitchen';
    case 'delivery_staff':
      return '/staff/deliveries';
    case 'accountant':
      return '/staff/ledger';
    case 'super_admin':
    case 'store_manager':
    default:
      return '/staff/kitchen';
  }
}

export function StaffLayout() {
  const { staffRole, isLoading, isDemoMode, user, signInWithEmail, signInWithGoogle, signOut, enterDemoRole } =
    useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    const { error } = await signInWithEmail(email, password);
    if (error) setAuthError(error);
    setSubmitting(false);
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg-cream-primary)] flex items-center justify-center">
        <p className="eyebrow-label text-[var(--text-espresso-secondary)]">Verifying Staff Permissions…</p>
      </div>
    );
  }

  if (!staffRole) {
    return (
      <div className="min-h-screen bg-[var(--bg-cream-primary)] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-8 shadow-card-subtle space-y-6">
          <div className="flex flex-col items-center text-center gap-3">
            <BrandLogo tone="dark-ink" showEmblem />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-cream-primary)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em]">
              <Lock className="h-3 w-3 text-[var(--accent-gold-warm)]" /> Staff Operations Portal
            </span>
          </div>

          {isDemoMode ? (
            <div className="space-y-3">
              <p className="text-xs text-center text-[var(--text-espresso-secondary)]">
                Select a staff role to preview its strictly isolated workspace:
              </p>
              <div className="grid grid-cols-1 gap-2">
                {(
                  [
                    { role: 'product_manager', label: 'Product Manager (Catalog & Stock)' },
                    { role: 'order_manager', label: 'Order Manager (Kitchen Lead)' },
                    { role: 'delivery_staff', label: 'Delivery Staff (Mobile Run-Sheet)' },
                    { role: 'accountant', label: 'Accountant (Read-Only GST Ledger)' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => enterDemoRole(item.role)}
                    className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-4 py-2.5 text-xs font-semibold hover:bg-[var(--bg-cream-primary)] transition-colors"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              {user && !staffRole && (
                <div className="rounded-xl bg-[var(--accent-berry-rose)]/10 p-3 text-xs text-[var(--accent-berry-rose)]">
                  Signed in as {user.email}, which is not assigned to an active staff role.
                </div>
              )}
              {authError && (
                <div className="rounded-xl bg-[var(--accent-berry-rose)]/10 p-3 text-xs text-[var(--accent-berry-rose)]">
                  {authError}
                </div>
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Staff Email"
                className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 text-sm"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 text-sm"
              />
              <EditorialButton type="submit" variant="solid-dark" className="w-full" disabled={submitting}>
                {submitting ? 'Signing In…' : 'Sign In to Staff Portal'}
              </EditorialButton>
              <button
                type="button"
                onClick={() => signInWithGoogle()}
                className="w-full rounded-full border border-[var(--border-light-subtle)] py-2.5 text-xs font-semibold uppercase"
              >
                Continue with Google
              </button>
            </form>
          )}

          <div className="text-center pt-2 border-t border-[var(--border-light-subtle)]">
            <Link to="/" className="text-xs text-[var(--text-espresso-muted)] hover:text-[var(--text-espresso-primary)]">
              ← Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const permittedWorkspaces = STAFF_WORKSPACES.filter((w) => w.allowedRoles.includes(staffRole));
  const currentWorkspace = STAFF_WORKSPACES.find((w) => location.pathname.startsWith(w.to));

  // Enforce strict role isolation on subroutes
  if (location.pathname === '/staff' || location.pathname === '/staff/') {
    return <Navigate to={getDefaultRouteForStaffRole(staffRole)} replace />;
  }
  if (currentWorkspace && !currentWorkspace.allowedRoles.includes(staffRole)) {
    return <Navigate to={getDefaultRouteForStaffRole(staffRole)} replace />;
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-5 bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)]">
      <div className="space-y-8">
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

        <nav className="space-y-1.5" aria-label="Staff Workspaces">
          {permittedWorkspaces.map((ws) => {
            const Icon = ws.icon;
            return (
              <NavLink
                key={ws.to}
                to={ws.to}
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
              <option value="product_manager">product_manager</option>
              <option value="order_manager">order_manager</option>
              <option value="delivery_staff">delivery_staff</option>
              <option value="accountant">accountant</option>
              <option value="store_manager">store_manager</option>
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
              <p className="eyebrow-label text-[var(--text-espresso-muted)]">CAKETATTVA OPERATIONS</p>
              <p className="text-xs font-semibold">{currentWorkspace?.label || 'Staff Portal'}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {isDemoMode && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[var(--accent-gold-warm)]/40 bg-white px-3 py-1 text-[11px] font-semibold">
                <Sparkles className="h-3 w-3 text-[var(--accent-gold-warm)]" /> Preview Mode
              </span>
            )}
            <span className="rounded-full bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]">
              {staffRole.replace('_', ' ')}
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
