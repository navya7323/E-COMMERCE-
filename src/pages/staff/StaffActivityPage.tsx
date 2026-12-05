import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, ChefHat, Package, Truck } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import { useAuth } from '@/context/AuthContext';
import type { AdminActivityLogItem } from '@/types/adminV2';
import type { StaffTaskItem } from '@/lib/staffPermissions';

export function StaffActivityPage() {
  const { user, staffRole } = useAuth();
  const [logs, setLogs] = useState<AdminActivityLogItem[]>([]);
  const [tasks, setTasks] = useState<StaffTaskItem[]>([]);

  useEffect(() => {
    Promise.all([adminV2Service.listActivityLogs(), adminV2Service.listStaffTasks()]).then(
      ([l, t]) => {
        setLogs(l);
        setTasks(t);
      },
    );
  }, []);

  const myLogs = logs.filter(
    (l) => !user?.id || l.actor_id === user.id || l.actor_role === staffRole,
  );
  const ordersHandled = myLogs.filter((l) => ['order', 'orders'].includes(l.entity_type)).length;
  const customReviewed = myLogs.filter((l) =>
    JSON.stringify(l.new_data || {}).includes('confirmed'),
  ).length;
  const deliveriesCompleted = myLogs.filter((l) => l.action === 'DELIVERY_COMPLETED').length;
  const tasksCompleted = tasks.filter((t) => t.status === 'completed').length;

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow-label text-[var(--text-espresso-muted)]">Personal Performance &amp; Audit</p>
        <h1 className="display-h2 mt-1">My Activity History</h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: ChefHat, label: 'Orders Handled', val: ordersHandled },
          { icon: Package, label: 'Designs Approved', val: customReviewed },
          { icon: Truck, label: 'Deliveries Completed', val: deliveriesCompleted },
          { icon: CheckCircle2, label: 'Tasks Finished', val: tasksCompleted },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--text-espresso-muted)] flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> {kpi.label}
              </p>
              <p className="font-display text-3xl font-semibold mt-2">{kpi.val}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4">
        <h2 className="font-display text-2xl font-medium flex items-center gap-2">
          <Activity className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Recent Actions
        </h2>
        <div className="divide-y divide-[var(--border-light-subtle)] text-xs">
          {myLogs.length === 0 ? (
            <p className="py-6 text-center text-[var(--text-espresso-muted)]">
              No logged actions yet in this session.
            </p>
          ) : (
            myLogs.map((log) => (
              <div key={log.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold uppercase text-[var(--accent-cocoa-cta)]">
                    {log.action}
                  </span>{' '}
                  · {log.entity_type} {log.entity_id ? `(${log.entity_id.slice(0, 12)})` : ''}
                </div>
                <span className="text-[var(--text-espresso-muted)]">
                  {new Date(log.created_at).toLocaleString('en-IN')}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
