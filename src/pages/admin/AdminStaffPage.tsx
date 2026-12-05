import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  Plus,
  ShieldCheck,
  Sliders,
  UserPlus,
  X,
} from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import {
  ALL_STAFF_PERMISSIONS,
  ROLE_DEFAULT_PERMISSIONS,
  type StaffPermissionKey,
  type StaffTaskItem,
} from '@/lib/staffPermissions';
import { EditorialButton } from '@/components/ui/EditorialButton';
import type { AdminActivityLogItem, AdminStaffUserRow } from '@/types/adminV2';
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

const STAFF_ONLY_ROLES: StaffRole[] = [
  'store_manager',
  'order_manager',
  'product_manager',
  'delivery_staff',
  'accountant',
  'super_admin',
];

export function AdminStaffPage() {
  const [users, setUsers] = useState<AdminStaffUserRow[]>([]);
  const [tasks, setTasks] = useState<StaffTaskItem[]>([]);
  const [logs, setLogs] = useState<AdminActivityLogItem[]>([]);
  const [activeTab, setActiveTab] = useState<'directory' | 'tasks' | 'monitoring'>('directory');
  const [showCustomers, setShowCustomers] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create staff modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<StaffRole>('order_manager');
  const [creating, setCreating] = useState(false);
  const [createErr, setCreateErr] = useState<string | null>(null);

  // Permission matrix drawer
  const [permTarget, setPermTarget] = useState<AdminStaffUserRow | null>(null);
  const [permOverrides, setPermOverrides] = useState<Partial<Record<StaffPermissionKey, boolean>>>({});
  const [savingPerms, setSavingPerms] = useState(false);

  // Task creation form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskPriority, setTaskPriority] = useState<StaffTaskItem['priority']>('medium');
  const [taskDue, setTaskDue] = useState('');

  async function load() {
    const [u, t, l] = await Promise.all([
      adminV2Service.listAllUsers(),
      adminV2Service.listStaffTasks(),
      adminV2Service.listActivityLogs(),
    ]);
    setUsers(u);
    setTasks(t);
    setLogs(l);
  }

  useEffect(() => {
    void load();
  }, []);

  const staffUsers = useMemo(() => users.filter((u) => u.role !== 'customer'), [users]);
  const displayed = showCustomers ? users : staffUsers;

  async function handleCreateStaff(e: FormEvent) {
    e.preventDefault();
    setCreateErr(null);
    setCreating(true);
    try {
      await adminV2Service.createStaffAccount({
        fullName: newFullName,
        email: newEmail,
        phone: newPhone,
        password: newPassword,
        role: newRole,
      });
      setCreateOpen(false);
      setNewFullName('');
      setNewEmail('');
      setNewPhone('');
      setNewPassword('');
      setFeedback(`Created ${newRole} account for ${newEmail}.`);
      await load();
    } catch (err) {
      setCreateErr(err instanceof Error ? err.message : 'Unable to create staff account.');
    } finally {
      setCreating(false);
    }
  }

  async function openPermissionDrawer(user: AdminStaffUserRow) {
    setPermTarget(user);
    const ov = await adminV2Service.getStaffPermissionOverrides(user.id);
    setPermOverrides(ov);
  }

  async function handleSavePermissions() {
    if (!permTarget || permTarget.role === 'customer') return;
    setSavingPerms(true);
    try {
      await adminV2Service.saveStaffPermissionOverrides(
        permTarget.id,
        permTarget.role,
        permOverrides,
      );
      setFeedback(`Updated permission matrix for ${permTarget.full_name || permTarget.email}.`);
      setPermTarget(null);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to save permissions.');
    } finally {
      setSavingPerms(false);
    }
  }

  async function handleCreateTask(e: FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim() || !taskAssignee) return;
    const assigneeObj = staffUsers.find((s) => s.id === taskAssignee);
    await adminV2Service.createStaffTask({
      title: taskTitle,
      description: taskDesc,
      assigned_to: taskAssignee,
      assigned_to_name: assigneeObj?.full_name || assigneeObj?.email || undefined,
      priority: taskPriority,
      due_at: taskDue ? new Date(taskDue).toISOString() : null,
    });
    setTaskTitle('');
    setTaskDesc('');
    setTaskDue('');
    setFeedback(`Task assigned to ${assigneeObj?.full_name || 'staff'}.`);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">RBAC Directory (`profiles.role` &amp; `staff_permissions`)</p>
          <h1 className="display-h2 mt-1">Staff Management &amp; Operations Monitoring</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-full border border-[var(--border-light-subtle)] bg-white p-1 text-xs font-semibold">
            {(
              [
                { id: 'directory', label: 'Staff & Permissions' },
                { id: 'tasks', label: `Tasks (${tasks.filter((t) => t.status !== 'completed').length})` },
                { id: 'monitoring', label: 'Performance & Logs' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-full px-3.5 py-1.5 transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[var(--accent-cocoa-cta)] text-white'
                    : 'text-[var(--text-espresso-secondary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <EditorialButton variant="solid-dark" onClick={() => setCreateOpen(true)}>
            <span className="inline-flex items-center gap-1.5">
              <UserPlus className="h-3.5 w-3.5" /> Add Staff
            </span>
          </EditorialButton>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[var(--accent-gold-warm)]/40 bg-white px-4 py-2.5 text-xs font-medium flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {activeTab === 'directory' && (
        <div className="space-y-4">
          <label className="inline-flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={showCustomers}
              onChange={(e) => setShowCustomers(e.target.checked)}
            />
            Include customer accounts (to promote to staff)
          </label>

          <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] overflow-x-auto shadow-card-subtle">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-cream-soft)] uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-5 py-3.5">Phone</th>
                  <th className="px-5 py-3.5">Assigned Role</th>
                  <th className="px-5 py-3.5">Account Active</th>
                  <th className="px-5 py-3.5 text-right">Permissions</th>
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
                        {u.is_active ? 'Active' : 'Suspended'}
                      </button>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {u.role !== 'customer' ? (
                        <button
                          type="button"
                          onClick={() => openPermissionDrawer(u)}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--border-light-subtle)] bg-white px-3 py-1.5 text-[11px] font-semibold hover:border-[var(--accent-gold-warm)]"
                        >
                          <Sliders className="h-3 w-3 text-[var(--accent-gold-warm)]" /> Matrix
                        </button>
                      ) : (
                        <span className="text-[var(--text-espresso-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateTask}
            className="lg:col-span-4 rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 space-y-3"
          >
            <h2 className="font-display text-xl font-medium flex items-center gap-2">
              <Plus className="h-4 w-4 text-[var(--accent-gold-warm)]" /> Assign Staff Task
            </h2>
            <input
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Task title (e.g., Frost 2kg Truffle tier)"
              className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              placeholder="Instructions / order notes..."
              className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
            />
            <select
              required
              value={taskAssignee}
              onChange={(e) => setTaskAssignee(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
            >
              <option value="">Select staff member…</option>
              {staffUsers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name || s.email} ({s.role})
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as StaffTaskItem['priority'])}
                className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
              <input
                type="datetime-local"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
              />
            </div>
            <EditorialButton type="submit" variant="solid-dark" className="w-full">
              Assign Task
            </EditorialButton>
          </form>

          <div className="lg:col-span-8 space-y-3">
            {tasks.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-8 text-center text-xs">
                No staff tasks assigned yet.
              </div>
            ) : (
              tasks.map((t) => {
                const assignee = staffUsers.find((u) => u.id === t.assigned_to);
                const overdue =
                  t.due_at && t.status !== 'completed' && new Date(t.due_at).getTime() < Date.now();
                return (
                  <div
                    key={t.id}
                    className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <ClipboardList className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" />
                        <p className="font-semibold text-sm">{t.title}</p>
                        <span className="rounded-full bg-[var(--bg-cream-primary)] px-2 py-0.5 text-[10px] font-semibold uppercase">
                          {t.priority}
                        </span>
                        {overdue && (
                          <span className="rounded-full bg-[var(--accent-berry-rose)]/15 text-[var(--accent-berry-rose)] px-2 py-0.5 text-[10px] font-semibold uppercase">
                            Overdue
                          </span>
                        )}
                      </div>
                      {t.description && (
                        <p className="text-xs text-[var(--text-espresso-secondary)]">{t.description}</p>
                      )}
                      <p className="text-[11px] text-[var(--text-espresso-muted)]">
                        Assigned to: <strong>{t.assigned_to_name || assignee?.full_name || assignee?.email || 'Staff'}</strong>
                        {t.due_at ? ` · Due ${new Date(t.due_at).toLocaleString('en-IN')}` : ''}
                      </p>
                    </div>
                    <select
                      value={t.status}
                      onChange={async (e) => {
                        await adminV2Service.updateStaffTaskStatus(
                          t.id,
                          e.target.value as StaffTaskItem['status'],
                        );
                        await load();
                      }}
                      className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-1.5 text-xs font-semibold"
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {activeTab === 'monitoring' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {staffUsers.map((member) => {
              const memberLogs = logs.filter((l) => l.actor_id === member.id);
              const ordersProcessed = memberLogs.filter((l) =>
                ['order', 'orders'].includes(l.entity_type),
              ).length;
              const stockAdjustments = memberLogs.filter((l) =>
                ['inventory_logs', 'product_variants', 'products'].includes(l.entity_type),
              ).length;
              const deliveriesCompleted = memberLogs.filter(
                (l) => l.action === 'DELIVERY_COMPLETED',
              ).length;
              const completedTasks = tasks.filter(
                (t) => t.assigned_to === member.id && t.status === 'completed',
              ).length;
              const overdueTasks = tasks.filter(
                (t) =>
                  t.assigned_to === member.id &&
                  t.status !== 'completed' &&
                  t.due_at &&
                  new Date(t.due_at).getTime() < Date.now(),
              ).length;

              return (
                <div
                  key={member.id}
                  className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-sm">{member.full_name || member.email}</p>
                      <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--accent-gold-warm)] font-semibold">
                        {member.role.replace(/_/g, ' ')}
                      </p>
                    </div>
                    <Activity className="h-4 w-4 text-[var(--accent-gold-warm)]" />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-[var(--border-light-subtle)]">
                    <div>
                      <span className="text-[var(--text-espresso-muted)]">Orders:</span>{' '}
                      <strong>{ordersProcessed}</strong>
                    </div>
                    <div>
                      <span className="text-[var(--text-espresso-muted)]">Stock Adj:</span>{' '}
                      <strong>{stockAdjustments}</strong>
                    </div>
                    <div>
                      <span className="text-[var(--text-espresso-muted)]">Deliveries:</span>{' '}
                      <strong>{deliveriesCompleted}</strong>
                    </div>
                    <div>
                      <span className="text-[var(--text-espresso-muted)]">Tasks Done:</span>{' '}
                      <strong>{completedTasks}</strong>
                      {overdueTasks > 0 && (
                        <span className="text-[var(--accent-berry-rose)] ml-1">({overdueTasks} late)</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 space-y-3">
            <h2 className="font-display text-xl font-medium">Recent Staff Activity Timeline</h2>
            <div className="divide-y divide-[var(--border-light-subtle)] text-xs">
              {logs.slice(0, 20).map((log) => (
                <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold uppercase text-[var(--accent-cocoa-cta)]">
                      {log.action}
                    </span>{' '}
                    · <span className="text-[var(--text-espresso-secondary)]">{log.entity_type}</span>{' '}
                    <span className="text-[var(--text-espresso-muted)]">({log.actor_role || 'staff'})</span>
                  </div>
                  <span className="text-[11px] text-[var(--text-espresso-muted)]">
                    {new Date(log.created_at).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Create Staff Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-medium">Create Staff Account</h2>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--text-espresso-secondary)]">
              Provisions a role-scoped account via `create-staff-user` without interrupting your admin session.
            </p>
            {createErr && <p className="text-xs text-[var(--accent-berry-rose)]">{createErr}</p>}
            <form onSubmit={handleCreateStaff} className="space-y-3">
              <input
                required
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-xs"
              />
              <input
                required
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Staff Email"
                className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-xs"
              />
              <input
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="Phone (optional)"
                className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-xs"
              />
              <input
                required
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Temporary Password (min 6 chars)"
                className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-xs"
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as StaffRole)}
                className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-xs font-semibold"
              >
                {STAFF_ONLY_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <EditorialButton type="submit" variant="solid-dark" disabled={creating} className="w-full">
                {creating ? 'Creating…' : 'Create Staff Account'}
              </EditorialButton>
            </form>
          </div>
        </div>
      )}

      {/* Per-Staff Permission Matrix Drawer */}
      {permTarget && permTarget.role !== 'customer' && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-lg h-full bg-[var(--bg-cream-soft)] p-6 shadow-2xl overflow-y-auto space-y-5">
            <div className="flex items-start justify-between border-b border-[var(--border-light-subtle)] pb-4">
              <div>
                <p className="eyebrow-label text-[var(--accent-gold-warm)]">{permTarget.role}</p>
                <h2 className="font-display text-2xl font-medium">
                  Permission Matrix — {permTarget.full_name || permTarget.email}
                </h2>
              </div>
              <button type="button" onClick={() => setPermTarget(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {ALL_STAFF_PERMISSIONS.map((perm) => {
                const defaultOn = ROLE_DEFAULT_PERMISSIONS[permTarget.role as StaffRole].includes(perm.key);
                const effective =
                  typeof permOverrides[perm.key] === 'boolean' ? permOverrides[perm.key]! : defaultOn;

                return (
                  <label
                    key={perm.key}
                    className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-3.5 flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="space-y-0.5 text-xs">
                      <p className="font-semibold flex items-center gap-1.5">
                        <CheckCircle2
                          className={`h-3.5 w-3.5 ${
                            effective ? 'text-emerald-600' : 'text-[var(--text-espresso-muted)]'
                          }`}
                        />
                        {perm.label}
                        <span className="text-[10px] font-mono text-[var(--text-espresso-muted)]">
                          ({perm.key})
                        </span>
                      </p>
                      <p className="text-[11px] text-[var(--text-espresso-secondary)]">{perm.description}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={effective}
                      disabled={permTarget.role === 'super_admin'}
                      onChange={(e) =>
                        setPermOverrides((prev) => ({ ...prev, [perm.key]: e.target.checked }))
                      }
                      className="mt-1"
                    />
                  </label>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[var(--border-light-subtle)] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPermTarget(null)}
                className="rounded-full border border-[var(--border-light-subtle)] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <EditorialButton
                variant="solid-dark"
                disabled={savingPerms || permTarget.role === 'super_admin'}
                onClick={handleSavePermissions}
              >
                {savingPerms ? 'Saving…' : 'Save Permission Matrix'}
              </EditorialButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
