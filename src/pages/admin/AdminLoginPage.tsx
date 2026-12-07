import { useRef, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { isAdminConsoleRole, useAuth } from '@/context/AuthContext';
import { isValidEmail } from '@/lib/validation';

export function AdminLoginPage() {
  const {
    user,
    userRole,
    profileError,
    isLoading,
    isDemoMode,
    signInWithEmail,
    verifyServerAdminAccess,
    sendPasswordReset,
    signOut,
    refreshProfile,
    enterDemoRole,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  // Forgot password state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [sendingReset, setSendingReset] = useState(false);

  if (!isLoading && userRole && isAdminConsoleRole(userRole) && (user || isDemoMode)) {
    return <Navigate to="/admin" replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setError(null);

    const nextFieldErrors: { email?: string; password?: string } = {};
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      nextFieldErrors.email = 'Admin email is required.';
    } else if (!isValidEmail(cleanEmail)) {
      nextFieldErrors.email = 'Please enter a valid admin email address.';
    }
    if (!password) {
      nextFieldErrors.password = 'Password cannot be empty.';
    }

    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0) return;

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const { error: err } = await signInWithEmail(cleanEmail, password);
      if (err) {
        setError('Invalid admin credentials. Please verify your email and password.');
        return;
      }

      // Server-side RBAC check: never allow customer accounts into /admin
      const serverCheck = await verifyServerAdminAccess();
      if (!serverCheck.authorized) {
        await signOut();
        setError(
          serverCheck.role === 'customer'
            ? 'Access denied: Customer accounts cannot log in to the Admin Panel.'
            : 'Access denied: This account is not authorized for administrator access.',
        );
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  async function handleForgotSubmit(e: FormEvent) {
    e.preventDefault();
    setForgotError(null);
    setForgotSuccess(null);
    const clean = forgotEmail.trim().toLowerCase();
    if (!clean || !isValidEmail(clean)) {
      setForgotError('Please enter a valid administrator email address.');
      return;
    }

    setSendingReset(true);
    try {
      const { error: resetErr } = await sendPasswordReset(clean, '/reset-password');
      if (resetErr) {
        setForgotError(resetErr);
      } else {
        setForgotSuccess(`Reset instructions sent to ${clean} if an admin account exists.`);
      }
    } finally {
      setSendingReset(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-cream-primary)] text-[var(--text-espresso-primary)] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-8 shadow-card-subtle space-y-6">
        <div className="flex flex-col items-center text-center gap-3">
          <BrandLogo tone="dark-ink" showEmblem />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-cream-primary)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-espresso-secondary)]">
            <Lock className="h-3 w-3 text-[var(--accent-gold-warm)]" /> Admin Studio Sign In
          </span>
          <p className="text-[11px] text-[var(--text-espresso-muted)]">
            Authorized CAKETATTVA administrators only. No public signup.
          </p>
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
          <div className="space-y-4">
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-[var(--accent-berry-rose)]/10 p-3 text-xs text-[var(--accent-berry-rose)] flex items-start gap-2"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-secondary)] mb-1.5"
                >
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="admin@caketattva.in"
                  className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm outline-none ${
                    fieldErrors.email
                      ? 'border-[var(--accent-berry-rose)]'
                      : 'border-[var(--border-light-subtle)] focus:border-[var(--accent-gold-warm)]'
                  }`}
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-[var(--accent-berry-rose)]">
                    {fieldErrors.email}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-secondary)] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                    }}
                    className={`w-full rounded-xl border bg-white px-3.5 py-2.5 pr-10 text-sm outline-none ${
                      fieldErrors.password
                        ? 'border-[var(--accent-berry-rose)]'
                        : 'border-[var(--border-light-subtle)] focus:border-[var(--accent-gold-warm)]'
                    }`}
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
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-[var(--accent-berry-rose)]">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setForgotOpen((o) => !o);
                    setForgotError(null);
                    setForgotSuccess(null);
                    if (email.includes('@')) setForgotEmail(email.trim());
                  }}
                  className="text-xs font-semibold text-[var(--accent-cocoa-cta)] hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              <EditorialButton type="submit" variant="solid-dark" className="w-full" disabled={submitting}>
                {submitting ? 'Verifying Admin Credentials…' : 'Sign In to Admin Panel'}
              </EditorialButton>
            </form>

            {forgotOpen && (
              <form
                onSubmit={handleForgotSubmit}
                noValidate
                className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-4 space-y-2.5 text-xs"
              >
                <p className="font-semibold uppercase tracking-[0.08em] flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Admin Password Reset
                </p>
                {forgotError && <p className="text-[var(--accent-berry-rose)]">{forgotError}</p>}
                {forgotSuccess && <p className="text-emerald-800 font-medium">{forgotSuccess}</p>}
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="Admin email"
                    className="flex-1 rounded-xl border border-[var(--border-light-subtle)] px-3 py-2"
                  />
                  <button
                    type="submit"
                    disabled={sendingReset}
                    className="rounded-xl bg-[var(--accent-cocoa-cta)] text-white px-3.5 py-2 font-semibold uppercase"
                  >
                    {sendingReset ? '…' : 'Send'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        <div className="text-center pt-2 border-t border-[var(--border-light-subtle)]">
          <Link to="/" className="text-xs text-[var(--text-espresso-muted)] hover:text-[var(--text-espresso-primary)]">
            ← Return to Customer Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
