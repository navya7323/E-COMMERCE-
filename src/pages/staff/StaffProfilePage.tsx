import { useState, type FormEvent } from 'react';
import { KeyRound, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { storefrontService } from '@/lib/storefrontService';
import { ALL_STAFF_PERMISSIONS } from '@/lib/staffPermissions';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { useLocaleStore } from '@/store/useLocaleStore';

export function StaffProfilePage() {
  const { user, profile, staffRole, activePermissions, updatePassword, refreshProfile } = useAuth();
  const { locale } = useLocaleStore();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [passMsg, setPassMsg] = useState<string | null>(null);

  async function handleSaveDetails(e: FormEvent) {
    e.preventDefault();
    if (!user) {
      setProfileMsg('Profile updated in preview session.');
      return;
    }
    await storefrontService.updateCustomerProfile(user.id, {
      fullName,
      phone,
      preferredLocale: locale,
    });
    await refreshProfile();
    setProfileMsg('Staff profile updated.');
  }

  async function handlePasswordReset(e: FormEvent) {
    e.preventDefault();
    setPassMsg(null);
    const res = await updatePassword(newPassword);
    if (res.error) {
      setPassMsg(res.error);
    } else {
      setPassMsg('Password updated successfully.');
      setNewPassword('');
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="eyebrow-label text-[var(--text-espresso-muted)]">Account &amp; RBAC Security</p>
        <h1 className="display-h2 mt-1">My Staff Profile &amp; Active Permissions</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveDetails}
          className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-medium flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-[var(--accent-gold-warm)]" /> Contact Information
          </h2>
          <div>
            <label className="block text-[11px] font-semibold uppercase mb-1">Full Name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Staff Full Name"
              className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase mb-1">Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 …"
              className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-xs"
            />
          </div>
          {profileMsg && <p className="text-xs font-medium text-emerald-800">{profileMsg}</p>}
          <EditorialButton type="submit" variant="solid-dark">
            Save Details
          </EditorialButton>
        </form>

        <form
          onSubmit={handlePasswordReset}
          className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-medium flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[var(--accent-gold-warm)]" /> Change Password
          </h2>
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 6 chars)"
            className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-xs"
          />
          {passMsg && <p className="text-xs font-medium text-[var(--text-espresso-primary)]">{passMsg}</p>}
          <EditorialButton type="submit" variant="solid-dark">
            Update Password
          </EditorialButton>
        </form>
      </div>

      <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-medium flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--accent-gold-warm)]" /> Active Role &amp; Permission Grants
          </h2>
          <span className="rounded-full bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] px-3 py-1 text-[11px] font-semibold uppercase">
            {staffRole?.replace(/_/g, ' ')}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {ALL_STAFF_PERMISSIONS.filter((p) => activePermissions.includes(p.key)).map((perm) => (
            <span
              key={perm.key}
              className="rounded-full border border-[var(--accent-gold-warm)]/40 bg-white px-3 py-1 text-[11px] font-semibold"
              title={perm.description}
            >
              {perm.label} ({perm.key})
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
