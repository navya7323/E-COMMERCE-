import { useEffect, useState } from 'react';
import { MessageSquare, Phone, Search, Star, CheckCircle2, EyeOff, X } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import { useAuth } from '@/context/AuthContext';
import type { AdminOrderSnapshot, AdminStaffUserRow } from '@/types/adminV2';
import type { ReviewItem } from '@/types/admin';

export function StaffSupportPage() {
  const { hasPermission } = useAuth();
  const [customers, setCustomers] = useState<AdminStaffUserRow[]>([]);
  const [orders, setOrders] = useState<AdminOrderSnapshot[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [query, setQuery] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const canViewCustomers = hasPermission('customers.view_basic');
  const canModerateReviews = hasPermission('support.manage_reviews_and_inquiries');

  async function load() {
    const [users, ords, revs] = await Promise.all([
      canViewCustomers ? adminV2Service.listAllUsers() : Promise.resolve([]),
      canViewCustomers ? adminV2Service.listOrders() : Promise.resolve([]),
      canModerateReviews ? adminV2Service.listReviews() : Promise.resolve([]),
    ]);
    setCustomers(users.filter((u) => u.role === 'customer'));
    setOrders(ords);
    setReviews(revs);
  }

  useEffect(() => {
    void load();
  }, []);

  const matchedCustomers = customers.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      (c.full_name || '').toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow-label text-[var(--text-espresso-muted)]">Customer Care &amp; Reviews</p>
        <h1 className="display-h2 mt-1">Scoped Support &amp; Review Moderation</h1>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[var(--accent-gold-warm)]/40 bg-white px-4 py-2.5 text-xs font-medium flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {canViewCustomers && (
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4 shadow-card-subtle">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-medium">Scoped Customer Lookup</h2>
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search customer name or phone…"
                className="w-full rounded-full border border-[var(--border-light-subtle)] bg-white pl-9 pr-4 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {matchedCustomers.slice(0, 8).map((c) => {
              const custOrders = orders.filter(
                (o) =>
                  (c.email && o.customer_email.toLowerCase() === c.email.toLowerCase()) ||
                  (c.phone && o.customer_phone === c.phone),
              );
              return (
                <div
                  key={c.id}
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-4 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm">{c.full_name || 'Guest'}</p>
                    {c.phone && (
                      <a
                        href={`tel:${c.phone}`}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-cream-primary)] px-2.5 py-1 font-semibold"
                      >
                        <Phone className="h-3 w-3 text-[var(--accent-gold-warm)]" /> {c.phone}
                      </a>
                    )}
                  </div>
                  <p className="text-[var(--text-espresso-muted)]">
                    Active/Recent Orders: <strong>{custOrders.length}</strong>
                  </p>
                  {custOrders.slice(0, 2).map((o) => (
                    <p key={o.id} className="text-[11px] text-[var(--text-espresso-secondary)]">
                      {o.order_number} · {o.delivery_date} ({o.delivery_slot_snapshot || 'Slot'}) ·{' '}
                      <span className="capitalize font-semibold">{o.order_status.replace(/_/g, ' ')}</span>
                    </p>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {canModerateReviews && (
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4 shadow-card-subtle">
          <h2 className="font-display text-2xl font-medium flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Product Review Moderation Queue
          </h2>

          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-4 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{rev.author_display_name}</span>
                      <span className="text-[var(--text-espresso-muted)]">on {rev.product_name || 'Cake'}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          rev.is_approved
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {rev.is_approved ? 'Published' : 'Pending Approval'}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 mt-1">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="h-3 w-3 fill-[var(--accent-gold-warm)] text-[var(--accent-gold-warm)]"
                        />
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminV2Service.updateReview(rev.id, { is_approved: !rev.is_approved });
                      setFeedback(
                        `Review by ${rev.author_display_name} ${!rev.is_approved ? 'approved & published' : 'hidden'}.`,
                      );
                      await load();
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border-light-subtle)] px-3 py-1 font-semibold hover:bg-[var(--bg-cream-primary)]"
                  >
                    {rev.is_approved ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Hide
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Approve
                      </>
                    )}
                  </button>
                </div>

                <p className="text-[var(--text-espresso-secondary)]">&ldquo;{rev.comment}&rdquo;</p>

                <div className="flex gap-2">
                  <input
                    value={replyDrafts[rev.id] ?? rev.admin_reply ?? ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                    }
                    placeholder="Official CAKETATTVA bakery reply…"
                    className="flex-1 rounded-xl border border-[var(--border-light-subtle)] px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await adminV2Service.updateReview(rev.id, {
                        admin_reply: replyDrafts[rev.id] ?? rev.admin_reply ?? '',
                      });
                      setFeedback(`Saved official reply for ${rev.author_display_name}'s review.`);
                      await load();
                    }}
                    className="rounded-xl bg-[var(--accent-cocoa-cta)] text-white px-3.5 py-1.5 text-[11px] font-semibold"
                  >
                    Post Reply
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
