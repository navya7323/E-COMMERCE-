import { useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { useAuth } from '@/context/AuthContext';
import {
  evaluatePasswordStrength,
  isValidEmail,
  isValidIndianMobile,
  isValidUsername,
  normalizeIndianMobile,
  sanitizeRedirectPath,
} from '@/lib/validation';

interface SignupErrors {
  fullName?: string;
  username?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
}

export function CustomerSignupPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const {
    user,
    userRole,
    isLoading,
    isDemoMode,
    signUpCustomer,
    checkUsernameAvailable,
  } = useAuth();

  const locationState = (location.state as { from?: string } | null) ?? null;
  const intendedPath = sanitizeRedirectPath(
    searchParams.get('redirect') || locationState?.from,
    '/',
  );

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>(
    'idle',
  );
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [address, setAddress] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [errors, setErrors] = useState<SignupErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const isAuthenticatedCustomer = Boolean(user || (isDemoMode && userRole === 'customer'));
  if (!isLoading && isAuthenticatedCustomer && !successMsg) {
    return <Navigate to={intendedPath} replace />;
  }

  const strength = evaluatePasswordStrength(password);

  async function handleUsernameBlur() {
    const clean = username.trim().toLowerCase();
    if (!clean) {
      setUsernameStatus('idle');
      return;
    }
    if (!isValidUsername(clean)) {
      setUsernameStatus('idle');
      setErrors((prev) => ({
        ...prev,
        username: 'Username must be 3–24 characters (letters, numbers, or underscores only).',
      }));
      return;
    }
    setUsernameStatus('checking');
    const available = await checkUsernameAvailable(clean);
    setUsernameStatus(available ? 'available' : 'taken');
    if (!available) {
      setErrors((prev) => ({
        ...prev,
        username: 'This username is already taken. Please choose another.',
      }));
    } else {
      setErrors((prev) => ({ ...prev, username: undefined }));
    }
  }

  function validateAll(): boolean {
    const next: SignupErrors = {};
    const cleanName = fullName.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = normalizeIndianMobile(phone);

    if (!cleanName) {
      next.fullName = 'Full name is required.';
    } else if (cleanName.length < 2) {
      next.fullName = 'Full name must be at least 2 characters.';
    }

    if (!cleanUsername) {
      next.username = 'Username is required.';
    } else if (!isValidUsername(cleanUsername)) {
      next.username = 'Username must be 3–24 characters (letters, numbers, or underscores).';
    } else if (usernameStatus === 'taken') {
      next.username = 'This username is already taken.';
    }

    if (!cleanEmail) {
      next.email = 'Email address is required.';
    } else if (!isValidEmail(cleanEmail)) {
      next.email = 'Please enter a valid email address.';
    }

    if (!cleanPhone) {
      next.phone = 'Mobile number is required.';
    } else if (!isValidIndianMobile(cleanPhone)) {
      next.phone = 'Mobile number must contain exactly 10 digits (India).';
    }

    if (!password) {
      next.password = 'Password is required.';
    } else if (!strength.isValid) {
      next.password =
        'Password must be at least 8 characters with uppercase, lowercase, number, and special character.';
    }

    if (!confirmPassword) {
      next.confirmPassword = 'Please confirm your password.';
    } else if (confirmPassword !== password) {
      next.confirmPassword = 'Confirm password does not match.';
    }

    if (!acceptedTerms) {
      next.terms = 'You must accept the Terms and Conditions to create an account.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setFormError(null);

    if (!validateAll()) return;

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const res = await signUpCustomer({
        fullName,
        username,
        email,
        phone,
        password,
        address: address.trim() || undefined,
      });

      if (res.error) {
        setFormError(res.error);
        return;
      }

      if (res.needsEmailConfirmation) {
        const msg =
          'Registration successful! Please verify your email address from your inbox, then sign in.';
        setSuccessMsg(msg);
        navigate(
          intendedPath !== '/'
            ? `/login?redirect=${encodeURIComponent(intendedPath)}`
            : '/login',
          {
            replace: true,
            state: { successMessage: msg },
          },
        );
      } else {
        setSuccessMsg('Account created successfully! Redirecting to CAKETATTVA…');
        setTimeout(() => {
          navigate(intendedPath, { replace: true });
        }, 900);
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  const loginUrl =
    intendedPath && intendedPath !== '/'
      ? `/login?redirect=${encodeURIComponent(intendedPath)}`
      : '/login';

  const strengthColors = [
    'bg-stone-200',
    'bg-[var(--accent-berry-rose)]',
    'bg-amber-500',
    'bg-lime-600',
    'bg-emerald-600',
  ];

  return (
    <StorefrontShell>
      <section className="py-12 md:py-16 bg-[var(--bg-cream-primary)]">
        <div className="editorial-container max-w-4xl space-y-6">
          <div className="rounded-3xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-7 md:p-10 shadow-card-subtle space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-light-subtle)] pb-5">
              <div>
                <p className="eyebrow-label text-[var(--text-espresso-muted)] inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Create
                  Customer Account
                </p>
                <h1 className="display-h2 mt-1">Join CAKETATTVA</h1>
              </div>
              <BrandLogo tone="dark-ink" size="sm" />
            </div>

            {successMsg && (
              <div
                role="status"
                className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-center gap-2.5"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                <span>{successMsg}</span>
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

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Full Name */}
                <div>
                  <label
                    htmlFor="signup-fullname"
                    className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-secondary)] mb-1.5"
                  >
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
                    <input
                      id="signup-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }));
                      }}
                      placeholder="Aarav Rao"
                      className={`w-full rounded-xl border bg-white pl-10 pr-3.5 py-2.5 text-sm outline-none ${
                        errors.fullName
                          ? 'border-[var(--accent-berry-rose)]'
                          : 'border-[var(--border-light-subtle)] focus:border-[var(--accent-gold-warm)]'
                      }`}
                    />
                  </div>
                  {errors.fullName && (
                    <p className="mt-1 text-xs text-[var(--accent-berry-rose)]">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                {/* Username */}
                <div>
                  <label
                    htmlFor="signup-username"
                    className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-secondary)] mb-1.5"
                  >
                    Username *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--text-espresso-muted)]">
                      @
                    </span>
                    <input
                      id="signup-username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value.replace(/\s/g, ''));
                        setUsernameStatus('idle');
                        if (errors.username) setErrors((p) => ({ ...p, username: undefined }));
                      }}
                      onBlur={() => void handleUsernameBlur()}
                      placeholder="aarav_rao"
                      className={`w-full rounded-xl border bg-white pl-8 pr-24 py-2.5 text-sm outline-none ${
                        errors.username
                          ? 'border-[var(--accent-berry-rose)]'
                          : 'border-[var(--border-light-subtle)] focus:border-[var(--accent-gold-warm)]'
                      }`}
                    />
                    {usernameStatus === 'checking' && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-[var(--text-espresso-muted)]">
                        Checking…
                      </span>
                    )}
                    {usernameStatus === 'available' && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-emerald-700 inline-flex items-center gap-0.5">
                        <Check className="h-3 w-3" /> Available
                      </span>
                    )}
                    {usernameStatus === 'taken' && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-[var(--accent-berry-rose)] inline-flex items-center gap-0.5">
                        <X className="h-3 w-3" /> Taken
                      </span>
                    )}
                  </div>
                  {errors.username && (
                    <p className="mt-1 text-xs text-[var(--accent-berry-rose)]">
                      {errors.username}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="signup-email"
                    className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-secondary)] mb-1.5"
                  >
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
                    <input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                      }}
                      placeholder="aarav@example.com"
                      className={`w-full rounded-xl border bg-white pl-10 pr-3.5 py-2.5 text-sm outline-none ${
                        errors.email
                          ? 'border-[var(--accent-berry-rose)]'
                          : 'border-[var(--border-light-subtle)] focus:border-[var(--accent-gold-warm)]'
                      }`}
                    />
                  </div>
                  {errors.email && (
                    <p className="mt-1 text-xs text-[var(--accent-berry-rose)]">{errors.email}</p>
                  )}
                </div>

                {/* Mobile Number (India 10-digit) */}
                <div>
                  <label
                    htmlFor="signup-phone"
                    className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-secondary)] mb-1.5"
                  >
                    Mobile Number (India, 10 Digits) *
                  </label>
                  <div className="relative flex">
                    <span className="inline-flex items-center gap-1 rounded-l-xl border border-r-0 border-[var(--border-light-subtle)] bg-[var(--bg-cream-primary)] px-3 text-xs font-semibold text-[var(--text-espresso-secondary)]">
                      <Phone className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> +91
                    </span>
                    <input
                      id="signup-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      autoComplete="tel-national"
                      value={phone}
                      onChange={(e) => {
                        setPhone(normalizeIndianMobile(e.target.value));
                        if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                      }}
                      placeholder="9876543210"
                      className={`w-full rounded-r-xl border bg-white px-3.5 py-2.5 text-sm outline-none ${
                        errors.phone
                          ? 'border-[var(--accent-berry-rose)]'
                          : 'border-[var(--border-light-subtle)] focus:border-[var(--accent-gold-warm)]'
                      }`}
                    />
                  </div>
                  {errors.phone && (
                    <p className="mt-1 text-xs text-[var(--accent-berry-rose)]">{errors.phone}</p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="signup-password"
                    className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-secondary)] mb-1.5"
                  >
                    Password *
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
                      }}
                      placeholder="Min 8 chars, mixed case, number & symbol"
                      className={`w-full rounded-xl border bg-white pl-10 pr-11 py-2.5 text-sm outline-none ${
                        errors.password
                          ? 'border-[var(--accent-berry-rose)]'
                          : 'border-[var(--border-light-subtle)] focus:border-[var(--accent-gold-warm)]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-xs text-[var(--accent-berry-rose)]">
                      {errors.password}
                    </p>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label
                    htmlFor="signup-confirm-password"
                    className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-secondary)] mb-1.5"
                  >
                    Confirm Password *
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
                    <input
                      id="signup-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (errors.confirmPassword) {
                          setErrors((p) => ({ ...p, confirmPassword: undefined }));
                        }
                      }}
                      placeholder="Re-enter password"
                      className={`w-full rounded-xl border bg-white pl-10 pr-11 py-2.5 text-sm outline-none ${
                        errors.confirmPassword
                          ? 'border-[var(--accent-berry-rose)]'
                          : 'border-[var(--border-light-subtle)] focus:border-[var(--accent-gold-warm)]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((s) => !s)}
                      aria-label={
                        showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                      }
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="mt-1 text-xs text-[var(--accent-berry-rose)]">
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              {/* Password Strength Meter & Rules */}
              <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--text-espresso-secondary)]">
                    Password Strength
                  </span>
                  <span
                    className={`font-bold ${
                      strength.score === 4
                        ? 'text-emerald-700'
                        : strength.score >= 2
                          ? 'text-amber-700'
                          : 'text-[var(--accent-berry-rose)]'
                    }`}
                  >
                    {password ? strength.label : 'Enter password'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`h-1.5 rounded-full transition-colors ${
                        password && strength.score >= step
                          ? strengthColors[strength.score]
                          : 'bg-stone-200'
                      }`}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 text-[11px]">
                  {[
                    { ok: strength.checks.minLength, label: '8+ characters' },
                    { ok: strength.checks.hasUppercase, label: 'Uppercase (A-Z)' },
                    { ok: strength.checks.hasLowercase, label: 'Lowercase (a-z)' },
                    { ok: strength.checks.hasNumber, label: 'Number (0-9)' },
                    { ok: strength.checks.hasSpecial, label: 'Special (!@#$)' },
                  ].map((rule) => (
                    <span
                      key={rule.label}
                      className={`inline-flex items-center gap-1 ${
                        rule.ok ? 'text-emerald-700 font-semibold' : 'text-[var(--text-espresso-muted)]'
                      }`}
                    >
                      {rule.ok ? <Check className="h-3 w-3" /> : <span className="h-3 w-3">•</span>}
                      {rule.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Optional Address */}
              <div>
                <label
                  htmlFor="signup-address"
                  className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-secondary)] mb-1.5"
                >
                  Delivery Address (Optional)
                </label>
                <div className="relative">
                  <MapPin className="h-4 w-4 absolute left-3.5 top-3 text-[var(--text-espresso-muted)]" />
                  <textarea
                    id="signup-address"
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House/Flat No., Street, Landmark, City, PIN"
                    className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-gold-warm)]"
                  />
                </div>
              </div>

              {/* Terms and Conditions */}
              <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-white p-4 space-y-2">
                <label className="flex items-start gap-3 text-xs text-[var(--text-espresso-secondary)] cursor-pointer leading-relaxed">
                  <input
                    id="signup-terms"
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => {
                      setAcceptedTerms(e.target.checked);
                      if (errors.terms) setErrors((p) => ({ ...p, terms: undefined }));
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-[var(--border-light-subtle)] accent-[var(--accent-cocoa-cta)]"
                  />
                  <span>
                    I have read and agree to the{' '}
                    <button
                      type="button"
                      onClick={() => setTermsModalOpen(true)}
                      className="underline font-semibold text-[var(--text-espresso-primary)] hover:text-[var(--accent-gold-warm)]"
                    >
                      CAKETATTVA Terms &amp; Conditions
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => setTermsModalOpen(true)}
                      className="underline font-semibold text-[var(--text-espresso-primary)] hover:text-[var(--accent-gold-warm)]"
                    >
                      Privacy Policy
                    </button>{' '}
                    governing customer accounts, custom cake orders, and delivery slots.{' '}
                    <span className="text-[var(--accent-berry-rose)] font-semibold">*</span>
                  </span>
                </label>
                {errors.terms && (
                  <p className="pl-7 text-xs font-medium text-[var(--accent-berry-rose)]">
                    {errors.terms}
                  </p>
                )}
              </div>

              <EditorialButton
                type="submit"
                variant="solid-dark"
                withArrow
                disabled={submitting}
                className="w-full"
              >
                {submitting ? 'Creating Account…' : 'Create Customer Account'}
              </EditorialButton>
            </form>

            <div className="pt-3 border-t border-[var(--border-light-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-[var(--text-espresso-secondary)]">
                Already have an account?
              </span>
              <Link
                to={loginUrl}
                className="font-semibold uppercase tracking-[0.1em] text-[var(--accent-cocoa-cta)] hover:text-[var(--accent-gold-warm)] underline underline-offset-4"
              >
                Sign In Here →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {termsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="terms-modal-title"
        >
          <div className="w-full max-w-xl rounded-3xl bg-[var(--bg-surface-card-light)] border border-[var(--border-light-subtle)] p-6 md:p-8 shadow-2xl max-h-[85vh] flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[var(--border-light-subtle)] pb-3">
              <div>
                <p className="eyebrow-label text-[var(--text-espresso-muted)]">Legal &amp; Account Policy</p>
                <h2 id="terms-modal-title" className="font-display text-2xl font-medium">
                  Terms &amp; Conditions &amp; Privacy Policy
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setTermsModalOpen(false)}
                aria-label="Close Terms and Conditions"
                className="rounded-full p-1.5 hover:bg-[var(--bg-cream-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto pr-1 space-y-4 text-xs leading-relaxed text-[var(--text-espresso-secondary)]">
              <div>
                <h3 className="font-semibold text-[var(--text-espresso-primary)] mb-1">
                  1. Customer Account &amp; Eligibility
                </h3>
                <p>
                  You agree to provide accurate name, unique username, email, and 10-digit Indian mobile contact details. You are responsible for keeping your password confidential and notifying CAKETATTVA immediately of any unauthorized use.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[var(--text-espresso-primary)] mb-1">
                  2. Orders, Custom Cakes &amp; Design Approval
                </h3>
                <p>
                  All artisanal cakes are freshly baked to order. Custom photo, tiered, and bespoke cakes require at least 24 hours lead time, online prepayment, and chef design approval before entering production.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[var(--text-espresso-primary)] mb-1">
                  3. Dietary &amp; Allergen Notice
                </h3>
                <p>
                  While CAKETATTVA offers 100% eggless sponges, our kitchen handles dairy, gluten, nuts, soy, and cocoa couverture. Please review product allergen labels before ordering.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[var(--text-espresso-primary)] mb-1">
                  4. Cancellations &amp; Refunds
                </h3>
                <p>
                  Standard orders may be cancelled prior to baking. Once baking or bespoke decoration begins, orders are non-refundable unless damaged in transit.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[var(--text-espresso-primary)] mb-1">
                  5. Privacy &amp; Data Protection
                </h3>
                <p>
                  Your profile, saved delivery addresses, and order history are stored securely using Supabase Auth with Row-Level Security so only you (and authorized fulfilment staff) can access your order information.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-3 border-t border-[var(--border-light-subtle)]">
              <button
                type="button"
                onClick={() => setTermsModalOpen(false)}
                className="rounded-full border border-[var(--border-light-subtle)] bg-white px-5 py-2 text-xs font-semibold"
              >
                Close
              </button>
              <EditorialButton
                type="button"
                variant="solid-dark"
                onClick={() => {
                  setAcceptedTerms(true);
                  setErrors((p) => ({ ...p, terms: undefined }));
                  setTermsModalOpen(false);
                }}
              >
                Accept &amp; Continue
              </EditorialButton>
            </div>
          </div>
        </div>
      )}
    </StorefrontShell>
  );
}
