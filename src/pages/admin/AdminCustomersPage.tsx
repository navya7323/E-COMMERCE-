import { useEffect, useState } from 'react';
import { Star, Check, Users } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import type { AdminStaffUserRow } from '@/types/adminV2';
import type { ReviewItem } from '@/types/admin';

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState<AdminStaffUserRow[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});

  async function load() {
    const [allUsers, revList] = await Promise.all([
      adminV2Service.listAllUsers(),
      adminV2Service.listReviews(),
    ]);
    setCustomers(allUsers.filter((u) => u.role === 'customer'));
    setReviews(revList);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow-label text-[var(--text-espresso-muted)]">Community &amp; Reviews</p>
        <h1 className="display-h2 mt-1">Customers &amp; Product Reviews</h1>
      </div>

      {/* Customer Profiles */}
      <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] overflow-x-auto shadow-card-subtle">
        <div className="px-5 py-4 border-b border-[var(--border-light-subtle)] flex items-center gap-2">
          <Users className="h-4 w-4 text-[var(--accent-gold-warm)]" />
          <h2 className="font-display text-xl font-medium">Registered Customers ({customers.length})</h2>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-[var(--bg-cream-soft)] uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
            <tr>
              <th className="px-5 py-3">Customer</th>
              <th className="px-5 py-3">Phone</th>
              <th className="px-5 py-3">Loyalty Points</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-light-subtle)]">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="px-5 py-3.5">
                  <p className="font-semibold text-sm">{c.full_name || 'Guest'}</p>
                  <p className="text-[var(--text-espresso-muted)]">{c.email}</p>
                </td>
                <td className="px-5 py-3.5">{c.phone || '—'}</td>
                <td className="px-5 py-3.5 font-semibold text-[var(--accent-gold-warm)]">
                  {c.loyalty_points} pts
                </td>
                <td className="px-5 py-3.5">{c.is_active ? 'Active' : 'Suspended'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Product Reviews Moderation */}
      <div className="space-y-4">
        <h2 className="font-display text-2xl font-medium">Review Moderation Queue</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div key={rev.id} className="rounded-2xl border border-[var(--border-light-subtle)] bg-white p-5 space-y-3 text-xs">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-sm">
                    {rev.author_display_name} · <span className="font-normal">{rev.product_name}</span>
                  </p>
                  <div className="flex gap-0.5 mt-1">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-[var(--accent-gold-warm)] text-[var(--accent-gold-warm)]" />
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
