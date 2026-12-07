import { useEffect, useState } from 'react';
import { CheckCircle2, Mail, MessageSquare, Phone, Search, X } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import type { AdminSupportInquiry } from '@/types/adminV2';

const STATUS_OPTIONS: AdminSupportInquiry['status'][] = [
  'open',
  'in_progress',
  'resolved',
  'closed',
];

export function AdminEnquiriesPage() {
  const [inquiries, setInquiries] = useState<AdminSupportInquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const list = await adminV2Service.listSupportInquiries();
      setInquiries(list);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const filtered = inquiries.filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      item.subject.toLowerCase().includes(q) ||
      item.message.toLowerCase().includes(q)
    );
  });

  async function handleUpdate(
    id: string,
    patch: { status?: AdminSupportInquiry['status']; admin_notes?: string | null },
  ) {
    await adminV2Service.updateSupportInquiry(id, patch);
    setFeedback('Customer enquiry updated.');
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">Concierge &amp; Support Inbox</p>
          <h1 className="display-h2 mt-1">Customer Enquiries</h1>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, subject…"
            className="w-full rounded-full border border-[var(--border-light-subtle)] bg-white pl-10 pr-4 py-2 text-xs"
          />
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[var(--accent-gold-warm)]/40 bg-white px-4 py-2.5 text-xs font-medium flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" /> {feedback}
          </span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {['all', ...STATUS_OPTIONS].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase ${
              statusFilter === st
                ? 'bg-[var(--bg-espresso-deep)] text-white'
                : 'bg-white border border-[var(--border-light-subtle)]'
            }`}
          >
            {st.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-[var(--text-espresso-secondary)]">Loading customer enquiries…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-10 text-center space-y-2">
          <MessageSquare className="h-8 w-8 mx-auto text-[var(--text-espresso-muted)]" />
          <p className="font-display text-xl">No matching enquiries</p>
          <p className="text-xs text-[var(--text-espresso-secondary)]">
            Enquiries submitted from the Contact page appear here for follow-up.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((inq) => (
            <div
              key={inq.id}
              className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl font-medium">{inq.subject}</h2>
                    <span className="rounded-full bg-[var(--bg-cream-primary)] px-2.5 py-0.5 text-[10px] font-semibold uppercase">
                      {inq.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[var(--text-espresso-secondary)]">
                    <span className="font-semibold">{inq.name}</span>
                    <a href={`mailto:${inq.email}`} className="inline-flex items-center gap-1 hover:underline">
                      <Mail className="h-3 w-3 text-[var(--accent-gold-warm)]" /> {inq.email}
                    </a>
                    {inq.phone && (
                      <a href={`tel:${inq.phone}`} className="inline-flex items-center gap-1 hover:underline">
                        <Phone className="h-3 w-3 text-[var(--accent-gold-warm)]" /> {inq.phone}
                      </a>
                    )}
                    <span className="text-[var(--text-espresso-muted)]">
                      {inq.created_at.slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                </div>

                <select
                  value={inq.status}
                  onChange={(e) =>
                    void handleUpdate(inq.id, {
                      status: e.target.value as AdminSupportInquiry['status'],
                    })
                  }
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-1.5 font-semibold"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>

              <p className="rounded-xl bg-white border border-[var(--border-light-subtle)] p-3.5 text-sm text-[var(--text-espresso-secondary)]">
                {inq.message}
              </p>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={notesDraft[inq.id] ?? inq.admin_notes ?? ''}
                  onChange={(e) =>
                    setNotesDraft((prev) => ({ ...prev, [inq.id]: e.target.value }))
                  }
                  placeholder="Internal studio resolution notes / reply summary…"
                  className="flex-1 rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
                <button
                  type="button"
                  onClick={() =>
                    void handleUpdate(inq.id, {
                      admin_notes: (notesDraft[inq.id] ?? inq.admin_notes ?? '').trim() || null,
                    })
                  }
                  className="rounded-xl bg-[var(--accent-cocoa-cta)] text-white px-4 py-2 font-semibold"
                >
                  Save Notes
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
