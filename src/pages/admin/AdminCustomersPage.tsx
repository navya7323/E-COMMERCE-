import { useEffect, useMemo, useState } from 'react';
import { Star, Check, Users, Search, Ban, CheckCircle2, X } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import type { AdminOrderSnapshot, AdminStaffUserRow } from '@/types/adminV2';
import type { ReviewItem } from '@/types/admin';

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState<AdminStaffUserRow[]>([]);
  const [orders, setOrders] = useState<AdminOrderSnapshot[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});
  const [query, setQuery] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  async function load() {
    const [allUsers, ordList, revList] = await Promise.all([
      adminV2Service.listAllUsers(),
      adminV2Service.listOrders(),
      adminV2Service.listReviews(),
    ]);
    setCustomers(allUsers.filter((u) => u.role === 'customer'));
    setOrders(ordList);
    setReviews(revList);
  }

  useEffect(() => {
    void load();
  }, []);

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        (c.full_name || '').toLowerCase().includes(q) ||
        (c.username || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q),
    );
  }, [customers, query]);

  async function handleToggleCustomerActive(c: AdminStaffUserRow) {
    const nextActive = !c.is_active;
    await adminV2Service.updateUserRoleAndStatus(c.id, { is_active: nextActive });
    setFeedback(
      `${c.full_name || c.email || 'Customer'} account ${nextActive ? 'activated' : 'suspended'}.`,
    );
    await load();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">Community &amp; Reviews</p>
          <h1 className="display-h2 mt-1">Customer Accounts &amp; Reviews</h1>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, @username, email, phone…"
            className="w-full rounded-full border border-[var(--border-light-subtle)] bg-white pl-10 pr-4 py-2 text-xs"
          />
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

      {/* Customer Profiles */}
      <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] overflow-x-auto shadow-card-subtle">
        <div className="px-5 py-4 border-b border-[var(--border-light-subtle)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[var(--accent-gold-warm)]" />
            <h2 className="font-display text-xl font-medium">
              Registered Customers ({filteredCustomers.length})
            </h2>
          </div>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-[var(--bg-cream-soft)] uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
            <tr>
              <th className="px-5 py-3">Customer</th>
              <th className="px-5 py-3">Mobile</th>
              <th className="px-5 py-3">Orders / Spend</th>
              <th className="px-5 py-3">Loyalty Points</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Account Control</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-light-subtle)]">
            {filteredCustomers.map((c) => {
              const custOrders = orders.filter(
                (o) =>
                  (c.email && o.customer_email.toLowerCase() === c.email.toLowerCase()) ||
                  (c.phone && o.customer_phone === c.phone),
              );
              const totalSpend = custOrders
                .filter((o) => o.order_status !== 'cancelled' && o.order_status !== 'refunded')
                .reduce((s, o) => s + Number(o.grand_total || 0), 0);

              return (
                <tr key={c.id}>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-sm">
                      {c.full_name || 'Customer'}{' '}
                      {c.username && (
                        <span className="text-xs font-normal text-[var(--accent-gold-warm)]">
                          @{c.username}
                        </span>
                      )}
                    </p>
                    <p className="text-[var(--text-espresso-muted)]">{c.email}</p>
                    {c.address && (
                      <p className="text-[11px] text-[var(--text-espresso-secondary)] truncate max-w-xs">
                        {c.address}
                      </p>
                    )}
                  </td>
                  <td className="px-5 py-3.5">{c.phone || '—'}</td>
                  <td className="px-5 py-3.5">
                    <span className="font-semibold">{custOrders.length}</span> orders · ₹
                    {Math.round(totalSpend).toLocaleString('en-IN')}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-[var(--accent-gold-warm)]">
                    {c.loyalty_points} pts
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                        c.is_active
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}
                    >
                      {c.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => void handleToggleCustomerActive(c)}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 font-semibold transition-colors ${
                        c.is_active
                          ? 'border-[var(--accent-berry-rose)]/40 text-[var(--accent-berry-rose)] hover:bg-[var(--accent-berry-rose)]/10'
                          : 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                      }`}
                    >
                      {c.is_active ? (
                        <>
                          <Ban className="h-3 w-3" /> Suspend
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Activate
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Product Reviews Moderation */}
      <div className="space-y-4">
        <h2 className="font-display text-2xl font-medium">Review Moderation Queue</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-2xl border border-[var(--border-light-subtle)] bg-white p-5 space-y-3 text-xs"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-sm">
                    {rev.author_display_name} · <span className="font-normal">{rev.product_name}</span>
                  </p>
                  <div className="flex gap-0.5 mt-1">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="h-3.5 w-3.5 fill-[var(--accent-gold-warm)] text-[var(--accent-gold-warm)]"
                      />
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await adminV2Service.updateReview(rev.id, { is_approved: !rev.is_approved });
                    await load();
                  }}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold ${
                    rev.is_approved
                      ? 'bg-[var(--accent-cocoa-cta)] text-white'
                      : 'border border-[var(--accent-berry-rose)] text-[var(--accent-berry-rose)]'
                  }`}
                >
                  <Check className="h-3 w-3" /> {rev.is_approved ? 'Approved' : 'Approve Review'}
                </button>
              </div>
              <p className="text-sm text-[var(--text-espresso-secondary)]">&ldquo;{rev.comment}&rdquo;</p>
              <div className="flex gap-2">
                <input
                  value={replyDraft[rev.id] ?? rev.admin_reply ?? ''}
                  onChange={(e) => setReplyDraft({ ...replyDraft, [rev.id]: e.target.value })}
                  placeholder="Write official studio reply..."
                  className="flex-1 rounded-xl border px-3 py-1.5"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await adminV2Service.updateReview(rev.id, { admin_reply: replyDraft[rev.id] ?? '' });
                    await load();
                  }}
                  className="rounded-xl border px-3 py-1.5 font-semibold"
                >
                  Save Reply
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
