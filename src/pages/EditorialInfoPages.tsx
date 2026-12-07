import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Star, Sparkles, CheckCircle2 } from 'lucide-react';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { WaveDivider } from '@/components/ui/WaveDivider';
import { storefrontService } from '@/lib/storefrontService';
import { useAuth } from '@/context/AuthContext';
import type { ReviewItem } from '@/types/admin';

export function AboutPage() {
  return (
    <StorefrontShell outgoingBgColor="var(--bg-espresso-deep)">
      <section className="py-16 md:py-24 bg-[var(--bg-cream-primary)]">
        <div className="editorial-container max-w-3xl text-center space-y-6">
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">Our Philosophy</p>
          <h1 className="display-h1">The Essence of Artisanal Baking</h1>
          <p className="text-base leading-relaxed text-[var(--text-espresso-secondary)]">
            CAKETATTVA unites &ldquo;Cake&rdquo; and &ldquo;Tattva&rdquo; — essence, truth, and craft. Every sponge is baked fresh in small batches using Belgian couverture chocolate, Madagascar vanilla pods, and seasonal fruit compotes, balancing 100% eggless precision with luxury patisserie aesthetics.
          </p>
          <div className="pt-2">
            <Link to="/our-cakes">
              <EditorialButton variant="solid-dark" withArrow>
                Explore the Menu
              </EditorialButton>
            </Link>
          </div>
        </div>
      </section>
      <WaveDivider fromColor="var(--bg-cream-primary)" toColor="var(--bg-espresso-deep)" direction="left-down" />
      <section className="py-16 bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)]">
        <div className="editorial-container grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { title: 'Single-Origin Couverture', body: 'We temper real cocoa butter couverture rather than compound glazes for clean melt and deep aroma.' },
            { title: 'Made-to-Order Precision', body: 'Standard cakes bake fresh the same day; bespoke photo and multi-tier creations receive individual chef review.' },
            { title: 'Celebration Punctuality', body: 'Slot-capped kitchen scheduling protects every delivery window so centerpieces arrive chilled and intact.' },
          ].map((pillar) => (
            <div key={pillar.title} className="rounded-2xl border border-[var(--border-dark-subtle)] bg-[var(--bg-espresso-card)] p-6 space-y-2">
              <Sparkles className="h-4 w-4 text-[var(--accent-gold-warm)]" />
              <h2 className="font-display text-2xl font-medium">{pillar.title}</h2>
              <p className="text-xs leading-relaxed text-[var(--text-cream-secondary)]">{pillar.body}</p>
            </div>
          ))}
        </div>
      </section>
    </StorefrontShell>
  );
}

export function ReviewsPage() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);

  useEffect(() => {
    storefrontService.getApprovedReviews().then(setReviews);
  }, []);

  return (
    <StorefrontShell>
      <section className="py-14 md:py-20 bg-[var(--bg-cream-primary)]">
        <div className="editorial-container space-y-10">
          <div className="max-w-xl">
            <p className="eyebrow-label text-[var(--text-espresso-muted)]">Verified Celebrations</p>
            <h1 className="display-h1 mt-2">Sweet Words From Our Customers</h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-3"
              >
                <div className="flex items-center gap-1">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3.5 w-3.5 fill-[var(--accent-gold-warm)] text-[var(--accent-gold-warm)]"
                    />
                  ))}
                </div>
                <p className="text-sm leading-relaxed text-[var(--text-espresso-secondary)]">
                  &ldquo;{rev.comment}&rdquo;
                </p>
                <p className="text-xs font-semibold">— {rev.author_display_name}</p>
                {rev.admin_reply && (
                  <p className="text-xs rounded-xl bg-[var(--bg-cream-primary)] p-3 text-[var(--text-espresso-secondary)]">
                    <strong>CAKETATTVA Studio:</strong> {rev.admin_reply}
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}

export function ContactPage() {
  const { user, profile } = useAuth();
  const [name, setName] = useState(profile?.full_name || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await storefrontService.submitSupportInquiry({
      userId: user?.id,
      name,
      email,
      phone,
      subject,
      message,
    });
    setSubmitted(true);
    setName('');
    setEmail('');
    setPhone('');
    setSubject('');
    setMessage('');
  }

  return (
    <StorefrontShell>
      <section className="py-14 md:py-20 bg-[var(--bg-cream-primary)]">
        <div className="editorial-container max-w-2xl space-y-8">
          <div>
            <p className="eyebrow-label text-[var(--text-espresso-muted)]">Concierge &amp; Corporate Orders</p>
            <h1 className="display-h1 mt-2">Contact Our Patisserie</h1>
          </div>

          {submitted ? (
            <div className="rounded-2xl border border-[var(--accent-gold-warm)]/50 bg-[var(--bg-surface-card-light)] p-8 text-center space-y-3">
              <CheckCircle2 className="h-8 w-8 mx-auto text-[var(--accent-gold-warm)]" />
              <h2 className="font-display text-2xl font-medium">Inquiry Received</h2>
              <p className="text-sm text-[var(--text-espresso-secondary)]">
                Our studio team has logged your request in the Admin Support Inbox and will respond shortly.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-3xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 md:p-8 shadow-card-subtle space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name *"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-4 py-2.5 text-sm"
                />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address *"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-4 py-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone / WhatsApp"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-4 py-2.5 text-sm"
                />
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject (Wedding / Corporate / Order Help) *"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-4 py-2.5 text-sm"
                />
              </div>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about your celebration, event date, or inquiry..."
                className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-4 py-2.5 text-sm"
              />
              <EditorialButton type="submit" variant="solid-dark" withArrow>
                Send Message
              </EditorialButton>
            </form>
          )}
        </div>
      </section>
    </StorefrontShell>
  );
}
