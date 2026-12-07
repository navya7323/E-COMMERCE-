import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { REMEMBER_IDENTIFIER_KEY, useAuth } from '@/context/AuthContext';
import { isValidEmail, isValidUsername, sanitizeRedirectPath } from '@/lib/validation';
import { useCartStore } from '@/store/useCartStore';

export function CustomerLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const {
    user,
    userRole,
    isLoading,
    isDemoMode,
    signInWithIdentifier,
    signInWithGoogle,
    sendPasswordReset,
  } = useAuth();
  const cartItems = useCartStore((s) => s.items);

  const locationState = (location.state as {
    from?: string;
    message?: string;
    successMessage?: string;
  } | null) ?? null;

  const intendedPath = sanitizeRedirectPath(
    searchParams.get('redirect') || locationState?.from,
    '/profile',
  );

  const [identifier, setIdentifier] = useState(
    () => localStorage.getItem(REMEMBER_IDENTIFIER_KEY) || '',
  );
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() =>
    Boolean(localStorage.getItem(REMEMBER_IDENTIFIER_KEY)),
  );

  const [fieldErrors, setFieldErrors] = useState<{
    identifier?: string;
    password?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(
    locationState?.successMessage || locationState?.message || null,
  );
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  // Forgot password inline panel
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [sendingReset, setSendingReset] = useState(false);

  useEffect(() => {
    if (locationState?.successMessage) {
      setInfoMessage(locationState.successMessage);
    } else if (locationState?.message) {
      setInfoMessage(locationState.message);
    }
  }, [locationState?.message, locationState?.successMessage]);

  const isAuthenticatedCustomer = Boolean(user || (isDemoMode && userRole === 'customer'));

  if (!isLoading && isAuthenticatedCustomer) {
    return <Navigate to={intendedPath} replace />;
  }

  function validateForm(): boolean {
    const errs: { identifier?: string; password?: string } = {};
    const trimmedId = identifier.trim();

    if (!trimmedId) {
      errs.identifier = 'Email address or username is required.';
    } else if (trimmedId.includes('@')) {
      if (!isValidEmail(trimmedId)) {
        errs.identifier = 'Please enter a valid email address.';
      }
    } else if (!isValidUsername(trimmedId)) {
      errs.identifier = 'Enter a valid username (3–24 letters, numbers, or underscores) or email.';
    }

    if (!password) {
      errs.password = 'Password cannot be empty.';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setFormError(null);

    if (!validateForm()) return;

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const res = await signInWithIdentifier(identifier, password, rememberMe);
      if (res.error) {
        setFormError(res.error);
        return;
      }
      navigate(intendedPath, { replace: true });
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
    if (!clean) {
      setForgotError('Please enter your registered email address.');
      return;
    }
    if (!isValidEmail(clean)) {
      setForgotError('Please enter a valid email address.');
      return;
    }

    setSendingReset(true);
    try {
      const { error } = await sendPasswordReset(clean, '/reset-password');
      if (error) {
        setForgotError(error);
      } else {
        setForgotSuccess(
          `Password reset link sent to ${clean}. Please check your inbox and spam folder.`,
        );
      }
    } finally {
      setSendingReset(false);
    }
  }

  const signupUrl =
    intendedPath && intendedPath !== '/profile'
      ? `/signup?redirect=${encodeURIComponent(intendedPath)}`
      : '/signup';

  return (
    <StorefrontShell>
      <section className="py-12 md:py-20 bg-[var(--bg-cream-primary)]">
        <div className="editorial-container max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Editorial Brand Story Column */}
          <div className="lg:col-span-5 rounded-3xl bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] p-8 md:p-10 flex flex-col justify-between gap-8 shadow-card-subtle">
            <div className="space-y-5">
              <BrandLogo tone="light-ink" showEmblem />
              <div className="space-y-2">
                <p className="eyebrow-label text-[var(--accent-gold-warm)] inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" /> Tattva Member Atelier
                </p>
                <h1 className="display-h2 leading-tight">
                  Welcome Back to Artisanal Celebrations
                </h1>
                <p className="text-xs leading-relaxed text-[var(--text-cream-secondary)]">
                  Sign in to complete your cake order, manage saved addresses, track live kitchen
                  baking stages, and earn Tattva Rewards points on every slice.
                </p>
              </div>
            </div>

            {cartItems.length > 0 && (
              <div className="rounded-2xl border border-[var(--border-dark-subtle)] bg-[var(--bg-espresso-card)] p-4 flex items-center gap-3 text-xs">
                <div className="h-9 w-9 rounded-full bg-[var(--accent-gold-warm)]/20 text-[var(--accent-gold-warm)] flex items-center justify-center shrink-0">
                  <ShoppingBag className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-semibold text-white">
                    Your bag ({cartItems.reduce((s, i) => s + i.quantity, 0)} item
                    {cartItems.reduce((s, i) => s + i.quantity, 0) === 1 ? '' : 's'}) is safely
                    preserved
                  </p>
                  <p className="text-[11px] text-[var(--text-cream-secondary)]">
                    Log in to continue straight to checkout.
                  </p>
                </div>
              </div>
            )}

            <div className="border-t border-[var(--border-dark-subtle)] pt-5 text-[11px] text-[var(--text-cream-muted)]">
              Protected by Supabase Auth &amp; Row-Level Security. Customers can view only their own
              orders and saved preferences.
            </div>
          </div>

          {/* Login Form Card */}
          <div className="lg:col-span-7 rounded-3xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-7 md:p-10 shadow-card-subtle flex flex-col justify-center space-y-6">
            <div>
              <p className="eyebrow-label text-[var(--text-espresso-muted)]">Customer Sign In</p>
              <h2 className="font-display text-3xl font-medium mt-1">Sign In to Your Account</h2>
            </div>

            {infoMessage && (
              <div
                role="status"
                className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-start gap-2.5"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
                <span>{infoMessage}</span>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-[var(--accent-berry-rose)]/40 bg-[var(--accent-berry-rose)]/10 px-4 py-3 text-xs text-[var(--accent-berry-rose)] flex items-start gap-2.5"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-secondary)] mb-1.5"
                >
                  Email Address or Username *
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
                  <input
                    id="login-identifier"
                    type="text"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (fieldErrors.identifier) {
                        setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                      }
                    }}
                    placeholder="you@example.com or username"
                    aria-invalid={Boolean(fieldErrors.identifier)}
                    className={`w-full rounded-xl border bg-white pl-10 pr-4 py-2.5 text-sm outline-none transition-colors ${
                      fieldErrors.identifier
                        ? 'border-[var(--accent-berry-rose)]'
                        : 'border-[var(--border-light-subtle)] focus:border-[var(--accent-gold-warm)]'
                    }`}
                  />
                </div>
                {fieldErrors.identifier && (
                  <p className="mt-1 text-xs text-[var(--accent-berry-rose)]">
                    {fieldErrors.identifier}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-secondary)] mb-1.5"
                >
                  Password *
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    placeholder="Enter your password"
                    aria-invalid={Boolean(fieldErrors.password)}
                    className={`w-full rounded-xl border bg-white pl-10 pr-11 py-2.5 text-sm outline-none transition-colors ${
                      fieldErrors.password
                        ? 'border-[var(--accent-berry-rose)]'
                        : 'border-[var(--border-light-subtle)] focus:border-[var(--accent-gold-warm)]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)] hover:text-[var(--text-espresso-primary)]"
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

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer text-[var(--text-espresso-secondary)]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-[var(--border-light-subtle)] accent-[var(--accent-cocoa-cta)]"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotOpen((o) => !o);
                    setForgotError(null);
                    setForgotSuccess(null);
                    if (identifier.includes('@')) setForgotEmail(identifier.trim());
                  }}
                  className="font-semibold text-[var(--accent-cocoa-cta)] hover:text-[var(--accent-gold-warm)] underline underline-offset-4"
                >
                  Forgot password?
                </button>
              </div>

              <EditorialButton
                type="submit"
                variant="solid-dark"
                withArrow
                disabled={submitting}
                className="w-full"
              >
                {submitting ? 'Signing In…' : 'Login to CAKETATTVA'}
              </EditorialButton>
            </form>

            {forgotOpen && (
              <form
                onSubmit={handleForgotSubmit}
                noValidate
                className="rounded-2xl border border-[var(--border-light-subtle)] bg-white p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] flex items-center gap-1.5">
                    <KeyRound className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Reset
                    Password
                  </p>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(false)}
                    className="text-[11px] text-[var(--text-espresso-muted)] hover:underline"
                  >
                    Close
                  </button>
                </div>
                <p className="text-xs text-[var(--text-espresso-secondary)]">
                  Enter your account email address and we will send a secure password reset link.
                </p>
                {forgotError && (
                  <p className="text-xs text-[var(--accent-berry-rose)]">{forgotError}</p>
                )}
                {forgotSuccess && (
                  <p className="text-xs text-emerald-800 font-medium">{forgotSuccess}</p>
                )}
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="flex-1 rounded-xl border border-[var(--border-light-subtle)] px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={sendingReset}
                    className="rounded-xl bg-[var(--accent-cocoa-cta)] text-white px-4 py-2 text-xs font-semibold uppercase disabled:opacity-60"
                  >
                    {sendingReset ? 'Sending…' : 'Send Link'}
                  </button>
                </div>
              </form>
            )}

            {!isDemoMode && (
              <button
                type="button"
                onClick={() => signInWithGoogle()}
                className="w-full rounded-full border border-[var(--border-light-subtle)] bg-white py-2.5 text-xs font-semibold uppercase tracking-[0.1em] hover:border-[var(--accent-gold-warm)] transition-colors"
              >
                Continue with Google
              </button>
            )}

            <div className="pt-3 border-t border-[var(--border-light-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-[var(--text-espresso-secondary)]">New to CAKETATTVA?</span>
              <Link
                to={signupUrl}
                className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.1em] text-[var(--accent-cocoa-cta)] hover:text-[var(--accent-gold-warm)]"
              >
                Create New Account <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
