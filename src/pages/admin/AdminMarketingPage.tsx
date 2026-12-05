import { useEffect, useState, type FormEvent } from 'react';
import { TicketPercent, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import { EditorialButton } from '@/components/ui/EditorialButton';
import type { AdminBannerSection, AdminCouponRow } from '@/types/adminV2';

export function AdminMarketingPage() {
  const [coupons, setCoupons] = useState<AdminCouponRow[]>([]);
  const [banners, setBanners] = useState<AdminBannerSection[]>([]);

  const [code, setCode] = useState('');
  const [desc, setDesc] = useState('');
  const [discType, setDiscType] = useState<'percentage' | 'flat'>('percentage');
  const [discVal, setDiscVal] = useState(10);
  const [minOrder, setMinOrder] = useState(799);
  const [maxDisc, setMaxDisc] = useState(250);
  const [usageLimit, setUsageLimit] = useState(200);

  const [bType, setBType] = useState<AdminBannerSection['section_type']>('promo_banner');
  const [bEyebrow, setBEyebrow] = useState('');
  const [bTitle, setBTitle] = useState('');
  const [bSub, setBSub] = useState('');
  const [bCta, setBCta] = useState('Explore');
  const [bHref, setBHref] = useState('/our-cakes');

  async function load() {
    const [c, b] = await Promise.all([
      adminV2Service.listCoupons(),
      adminV2Service.listBanners(),
    ]);
    setCoupons(c);
    setBanners(b);
  }

  useEffect(() => {
    load();
  }, []);

  async function addCoupon(e: FormEvent) {
    e.preventDefault();
    await adminV2Service.upsertCoupon({
      code: code.toUpperCase(),
      description: desc || null,
      discount_type: discType,
      discount_value: discVal,
      min_order_amount: minOrder,
      max_discount_amount: maxDisc || null,
      usage_limit: usageLimit || null,
      valid_until: null,
      is_active: true,
    });
    setCode('');
    setDesc('');
    await load();
  }

  async function addBanner(e: FormEvent) {
    e.preventDefault();
    await adminV2Service.upsertBanner({
      section_type: bType,
      eyebrow: bEyebrow || null,
      title: bTitle,
      subtitle: bSub || null,
      cta_label: bCta || null,
      cta_href: bHref || null,
      image_url: null,
      display_order: banners.length + 1,
      is_active: true,
    });
    setBEyebrow('');
    setBTitle('');
    setBSub('');
    await load();
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow-label text-[var(--text-espresso-muted)]">Promotions &amp; CMS</p>
        <h1 className="display-h2 mt-1">Coupons &amp; Homepage Content</h1>
      </div>

      {/* Coupons */}
      <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-5">
        <h2 className="font-display text-2xl font-medium flex items-center gap-2">
          <TicketPercent className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Promo Coupons
        </h2>

        <form onSubmit={addCoupon} className="grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs items-end">
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="CODE *"
            className="rounded-xl border bg-white px-3 py-2 uppercase font-semibold"
          />
          <select
            value={discType}
            onChange={(e) => setDiscType(e.target.value as 'percentage' | 'flat')}
            className="rounded-xl border bg-white px-3 py-2"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="flat">Flat (₹)</option>
          </select>
          <input
            type="number"
            value={discVal}
            onChange={(e) => setDiscVal(Number(e.target.value))}
            placeholder="Value"
            className="rounded-xl border bg-white px-3 py-2"
          />
          <input
            type="number"
            value={minOrder}
            onChange={(e) => setMinOrder(Number(e.target.value))}
            placeholder="Min Cart ₹"
            className="rounded-xl border bg-white px-3 py-2"
          />
          <input
            type="number"
            value={maxDisc}
            onChange={(e) => setMaxDisc(Number(e.target.value))}
            placeholder="Max Off ₹"
            className="rounded-xl border bg-white px-3 py-2"
          />
          <EditorialButton type="submit" variant="solid-dark">
            <span className="inline-flex items-center gap-1">
              <Plus className="h-3.5 w-3.5" /> Add
            </span>
          </EditorialButton>
          <input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Description"
            className="sm:col-span-4 rounded-xl border bg-white px-3 py-2"
          />
          <input
            type="number"
            value={usageLimit}
            onChange={(e) => setUsageLimit(Number(e.target.value))}
            placeholder="Usage Cap"
            className="sm:col-span-2 rounded-xl border bg-white px-3 py-2"
          />
        </form>

        <div className="divide-y divide-[var(--border-light-subtle)] text-xs">
          {coupons.map((c) => (
            <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-semibold text-sm tracking-wider">{c.code}</span> —{' '}
                {c.discount_type === 'percentage' ? `${c.discount_value}%` : `₹${c.discount_value}`} off
                <span className="text-[var(--text-espresso-muted)] ml-2">
                  Min ₹{c.min_order_amount} · {c.used_count}/{c.usage_limit ?? '∞'} used
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await adminV2Service.upsertCoupon({ ...c, is_active: !c.is_active });
                    await load();
                  }}
                  className="rounded-full border px-3 py-1 font-semibold"
                >
                  {c.is_active ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await adminV2Service.deleteCoupon(c.id);
                    await load();
                  }}
                  className="text-[var(--accent-berry-rose)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Banners & Homepage Sections */}
      <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-5">
        <h2 className="font-display text-2xl font-medium flex items-center gap-2">
          <ImageIcon className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Banners &amp; Storefront CMS (`banners_and_sections`)
        </h2>

        <form onSubmit={addBanner} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <select
            value={bType}
            onChange={(e) => setBType(e.target.value as AdminBannerSection['section_type'])}
            className="rounded-xl border bg-white px-3 py-2"
          >
            <option value="announcement_bar">Announcement Bar</option>
            <option value="hero_slide">Hero Slide</option>
            <option value="mood_arch">Mood Arch Card</option>
            <option value="promo_banner">Promo Banner</option>
            <option value="cta_block">Closing CTA Block</option>
          </select>
          <input
            value={bEyebrow}
            onChange={(e) => setBEyebrow(e.target.value)}
            placeholder="Eyebrow"
            className="rounded-xl border bg-white px-3 py-2"
          />
          <input
            required
            value={bTitle}
            onChange={(e) => setBTitle(e.target.value)}
            placeholder="Title *"
            className="rounded-xl border bg-white px-3 py-2"
          />
          <input
            value={bSub}
            onChange={(e) => setBSub(e.target.value)}
            placeholder="Subtitle"
            className="rounded-xl border bg-white px-3 py-2"
          />
          <input
            value={bCta}
            onChange={(e) => setBCta(e.target.value)}
            placeholder="CTA Label"
            className="rounded-xl border bg-white px-3 py-2"
          />
          <div className="flex gap-2">
            <input
              value={bHref}
              onChange={(e) => setBHref(e.target.value)}
              placeholder="CTA Link"
              className="flex-1 rounded-xl border bg-white px-3 py-2"
            />
            <EditorialButton type="submit" variant="solid-dark">
              Add
            </EditorialButton>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {banners.map((b) => (
            <div key={b.id} className="rounded-xl border bg-white p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="eyebrow-label text-[var(--accent-gold-warm)]">
                  {b.section_type.replace('_', ' ')}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminV2Service.upsertBanner({ ...b, is_active: !b.is_active });
                      await load();
                    }}
                    className="rounded-full border px-2.5 py-0.5 font-semibold"
                  >
                    {b.is_active ? 'Active' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminV2Service.deleteBanner(b.id);
                      await load();
                    }}
                    className="text-[var(--accent-berry-rose)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="font-display text-xl font-medium">{b.title}</p>
              <p className="text-[var(--text-espresso-secondary)]">{b.subtitle}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
