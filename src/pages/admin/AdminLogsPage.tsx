import { useEffect, useState } from 'react';
import { ScrollText, Search } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import type { AdminActivityLogItem } from '@/types/adminV2';

export function AdminLogsPage() {
  const [logs, setLogs] = useState<AdminActivityLogItem[]>([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    adminV2Service.listActivityLogs().then(setLogs);
  }, []);

  const filtered = logs.filter((l) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      l.entity_type.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      (l.actor_role || '').toLowerCase().includes(q) ||
      JSON.stringify(l.new_data || {}).toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">Security &amp; Compliance</p>
          <h1 className="display-h2 mt-1">Audit Activity Logs</h1>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by table, action, role..."
            className="w-full rounded-full border border-[var(--border-light-subtle)] bg-white pl-10 pr-4 py-2 text-xs"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] overflow-x-auto shadow-card-subtle">
        <table className="w-full text-left text-xs">
          <thead className="bg-[var(--bg-cream-soft)] uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
            <tr>
              <th className="px-5 py-3">Timestamp</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Action</th>
              <th className="px-5 py-3">Entity</th>
              <th className="px-5 py-3">Mutation Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-light-subtle)]">
            {filtered.map((log) => (
              <tr key={log.id}>
                <td className="px-5 py-3 font-mono text-[11px]">
                  {log.created_at.slice(0, 19).replace('T', ' ')}
                </td>
                <td className="px-5 py-3 uppercase font-semibold">{log.actor_role || 'system'}</td>
                <td className="px-5 py-3">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-cream-primary)] px-2.5 py-0.5 font-semibold">
                    <ScrollText className="h-3 w-3 text-[var(--accent-gold-warm)]" /> {log.action}
                  </span>
                </td>
                <td className="px-5 py-3 font-mono">{log.entity_type}</td>
                <td className="px-5 py-3 max-w-md truncate font-mono text-[11px] text-[var(--text-espresso-secondary)]">
                  {JSON.stringify(log.new_data || log.old_data || {})}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
