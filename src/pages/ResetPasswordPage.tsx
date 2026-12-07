import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { useAuth } from '@/context/AuthContext';
import { evaluatePasswordStrength } from '@/lib/validation';

export function ResetPasswordPage() {
  const { updatePassword } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const strength = evaluatePasswordStrength(newPassword);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!strength.isValid) {
      setError(
        'Password must be at least 8 characters with uppercase, lowercase, number, and special character.',
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Confirm password does not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: err } = await updatePassword(newPassword);
      if (err) {
        setError(err);
      } else {
        setSuccess('Your password has been updated. You can now sign in with your new password.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <StorefrontShell>
      <section className="py-16 bg-[var(--bg-cream-primary)]">
        <div className="editorial-container max-w-md">
          <div className="rounded-3xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-8 shadow-card-subtle space-y-5">
            <div className="space-y-1">
              <p className="eyebrow-label text-[var(--text-espresso-muted)] inline-flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Account Security
              </p>
              <h1 className="font-display text-3xl font-medium">Set New Password</h1>
            </div>

            {error && (
              <div className="rounded-xl bg-[var(--accent-berry-rose)]/10 p-3 text-xs text-[var(--accent-berry-rose)] flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {success ? (
              <div className="space-y-4">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-900 flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
                  <span>{success}</span>
                </div>
                <Link to="/login" className="block">
                  <EditorialButton variant="solid-dark" className="w-full" withArrow>
                    Go to Login
                  </EditorialButton>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
                    <input
                      type={showPw ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Strong password (8+ chars)"
                      className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white pl-10 pr-10 py-2.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((s) => !s)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]"
                    >
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--text-espresso-muted)]">
                    Strength: <strong>{newPassword ? strength.label : '—'}</strong>
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>

                <EditorialButton type="submit" variant="solid-dark" className="w-full" disabled={submitting}>
                  {submitting ? 'Updating…' : 'Update Password'}
                </EditorialButton>
              </form>
            )}
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
