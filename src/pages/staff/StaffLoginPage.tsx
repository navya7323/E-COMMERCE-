import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { useAuth } from '@/context/AuthContext';

export function StaffLoginPage() {
  const {
    staffRole,
    isLoading,
    isDemoMode,
    user,
    profileError,
    signInWithEmail,
    signInWithGoogle,
    enterDemoRole,
  } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isLoading && staffRole) {
    return <Navigate to="/staff" replace />;
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    const { error } = await signInWithEmail(email, password);
    if (error) setAuthError(error);
    setSubmitting(false);
  }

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
              Select a staff role to enter its permission-gated workspace:
            </p>
            <div className="grid grid-cols-1 gap-2">
              {(
                [
                  { role: 'store_manager', label: 'Store Manager (All Staff Operations)' },
                  { role: 'order_manager', label: 'Order Manager (Kitchen & Dispatch)' },
                  { role: 'product_manager', label: 'Product Manager (Catalog & Stock)' },
                  { role: 'delivery_staff', label: 'Delivery Staff (Assigned Run-Sheet)' },
                  { role: 'accountant', label: 'Accountant (Read-Only GST Ledger)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => enterDemoRole(item.role)}
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-4 py-2.5 text-xs font-semibold hover:bg-[var(--bg-cream-primary)] transition-colors text-left"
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
                {profileError ||
                  `Signed in as ${user.email}, which is not an active CAKETATTVA staff account.`}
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
          <Link
            to="/"
            className="text-xs text-[var(--text-espresso-muted)] hover:text-[var(--text-espresso-primary)]"
          >
            ← Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
