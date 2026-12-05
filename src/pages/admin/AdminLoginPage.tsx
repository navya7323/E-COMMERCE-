import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Lock, ShieldAlert, RefreshCw, Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { useAuth } from '@/context/AuthContext';

const ADMIN_ALLOWED_ROLES = [
  'super_admin',
  'store_manager',
  'product_manager',
  'order_manager',
  'accountant',
];

export function AdminLoginPage() {
  const {
    user,
    userRole,
    profileError,
    isLoading,
    isDemoMode,
    signInWithEmail,
    signOut,
    refreshProfile,
    enterDemoRole,
  } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isLoading && userRole && ADMIN_ALLOWED_ROLES.includes(userRole)) {
    return <Navigate to="/admin" replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error: err } = await signInWithEmail(email, password);
    if (err) setError(err);
    setSubmitting(false);
  }

  return (
    <div className="min-h-screen bg-[var(--bg-cream-primary)] text-[var(--text-espresso-primary)] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-8 shadow-card-subtle space-y-6">
        <div className="flex flex-col items-center text-center gap-3">
          <BrandLogo tone="dark-ink" showEmblem />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-cream-primary)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-espresso-secondary)]">
            <Lock className="h-3 w-3 text-[var(--accent-gold-warm)]" /> Admin Studio Sign In
          </span>
        </div>

        {/* Surface any profile lookup error explicitly */}
        {user && profileError && (
          <div className="rounded-xl border border-[var(--accent-berry-rose)]/40 bg-[var(--accent-berry-rose)]/10 p-4 text-xs text-[var(--accent-berry-rose)] space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Profile / Role Check Notice</span>
            </div>
            <p>{profileError}</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => refreshProfile()}
                className="inline-flex items-center gap-1 underline font-semibold"
              >
                <RefreshCw className="h-3 w-3" /> Re-check role
              </button>
              <button type="button" onClick={() => signOut()} className="underline font-semibold">
                Sign out
              </button>
            </div>
          </div>
        )}

        {/* Explicitly block customer role with clear access-denied notice */}
        {userRole === 'customer' && !profileError && (
          <div className="rounded-xl border border-[var(--accent-berry-rose)]/40 bg-[var(--accent-berry-rose)]/10 p-4 text-xs text-[var(--accent-berry-rose)] space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Access Denied — Customer Account</span>
            </div>
            <p>
              {user?.email ? `Signed in as ${user.email}, which` : 'This account'} holds the{' '}
              <code>customer</code> role and cannot access the CAKETATTVA Admin Panel.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => refreshProfile()}
                className="inline-flex items-center gap-1 underline font-semibold"
              >
                <RefreshCw className="h-3 w-3" /> Re-check role
              </button>
              <button
                type="button"
                onClick={() => signOut()}
                className="underline font-semibold"
              >
                Sign out &amp; switch account
              </button>
            </div>
          </div>
        )}

        {isDemoMode ? (
          <div className="space-y-3">
            <p className="text-xs text-center text-[var(--text-espresso-secondary)]">
              Supabase environment variables are not configured. Choose an Admin/Staff role to preview the dashboard:
            </p>
            <div className="grid grid-cols-1 gap-2">
              {(
                [
                  { role: 'super_admin', label: 'Super Admin (Full Unrestricted Access)' },
                  { role: 'store_manager', label: 'Store Manager' },
                  { role: 'product_manager', label: 'Product Manager' },
                  { role: 'order_manager', label: 'Order Manager' },
                  { role: 'accountant', label: 'Accountant (Read-Only)' },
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
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl bg-[var(--accent-berry-rose)]/10 p-3 text-xs text-[var(--accent-berry-rose)]">
                {error}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-secondary)] mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@caketattva.in"
                className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-secondary)] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)] hover:text-[var(--text-espresso-primary)]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <EditorialButton type="submit" variant="solid-dark" className="w-full" disabled={submitting}>
              {submitting ? 'Authenticating…' : 'Sign In to /admin'}
            </EditorialButton>
          </form>
        )}

        <div className="text-center pt-2 border-t border-[var(--border-light-subtle)]">
          <Link to="/" className="text-xs text-[var(--text-espresso-muted)] hover:text-[var(--text-espresso-primary)]">
            ← Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
