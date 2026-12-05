import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import type { AdminStaffUserRow } from '@/types/adminV2';
import type { StaffRole } from '@/types/database';

const ALL_ROLES: (StaffRole | 'customer')[] = [
  'super_admin',
  'store_manager',
  'product_manager',
  'order_manager',
  'delivery_staff',
  'accountant',
  'customer',
];

export function AdminStaffPage() {
  const [users, setUsers] = useState<AdminStaffUserRow[]>([]);
  const [showCustomers, setShowCustomers] = useState(false);

  async function load() {
    setUsers(await adminV2Service.listAllUsers());
  }

  useEffect(() => {
    load();
  }, []);

  const displayed = showCustomers ? users : users.filter((u) => u.role !== 'customer');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">RBAC Directory (`profiles.role`)</p>
          <h1 className="display-h2 mt-1">Staff Management &amp; Permissions</h1>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={showCustomers}
            onChange={(e) => setShowCustomers(e.target.checked)}
          />
          Include customer accounts (to promote to staff)
        </label>
      </div>

      <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] overflow-x-auto shadow-card-subtle">
        <table className="w-full text-left text-xs">
          <thead className="bg-[var(--bg-cream-soft)] uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
            <tr>
              <th className="px-5 py-3.5">User</th>
              <th className="px-5 py-3.5">Phone</th>
              <th className="px-5 py-3.5">Assigned Role</th>
              <th className="px-5 py-3.5">Account Active</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-light-subtle)]">
            {displayed.map((u) => (
              <tr key={u.id}>
                <td className="px-5 py-4">
                  <p className="font-semibold text-sm flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" />
                    {u.full_name || 'User'}
                  </p>
                  <p className="text-[var(--text-espresso-muted)]">{u.email}</p>
                </td>
                <td className="px-5 py-4">{u.phone || '—'}</td>
                <td className="px-5 py-4">
                  <select
                    value={u.role}
                    onChange={async (e) => {
                      await adminV2Service.updateUserRoleAndStatus(u.id, {
                        role: e.target.value as StaffRole | 'customer',
                      });
                      await load();
                    }}
                    className="rounded-xl border bg-white px-3 py-1.5 font-semibold"
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-5 py-4">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminV2Service.updateUserRoleAndStatus(u.id, { is_active: !u.is_active });
                      await load();
                    }}
                    className={`rounded-full px-3 py-1 font-semibold ${
                      u.is_active
                        ? 'bg-[var(--accent-gold-warm)]/20 text-[var(--text-espresso-primary)]'
                        : 'bg-[var(--accent-berry-rose)]/15 text-[var(--accent-berry-rose)]'
                    }`}
                  >
                    {u.is_active ? 'Active' : 'Disabled'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
