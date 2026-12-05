import { useEffect, useState, type FormEvent } from 'react';
import { Building2, ReceiptIndianRupee, ShieldCheck, X } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import { EditorialButton } from '@/components/ui/EditorialButton';
import type { AdminBusinessConfig } from '@/types/adminV2';

export function AdminBusinessSettingsPage() {
  const [cfg, setCfg] = useState<AdminBusinessConfig | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    adminV2Service.getBusinessSettings().then(setCfg);
  }, []);

  if (!cfg) {
    return <p className="text-sm text-[var(--text-espresso-secondary)]">Loading business settings…</p>;
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!cfg) return;
    const saved = await adminV2Service.updateBusinessSettings(cfg);
    setCfg(saved);
    setFeedback('Business settings persisted to database.');
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow-label text-[var(--text-espresso-muted)]">Store Configuration (`business_settings`)</p>
        <h1 className="display-h2 mt-1">Website &amp; Business Settings</h1>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[var(--accent-gold-warm)]/40 bg-white px-4 py-2.5 text-xs font-medium flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-4">
          <h2 className="font-display text-2xl font-medium flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Brand &amp; Contact
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold mb-1">Store Name</label>
              <input
                value={cfg.store_name}
                onChange={(e) => setCfg({ ...cfg, store_name: e.target.value })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Tagline</label>
              <input
                value={cfg.tagline}
                onChange={(e) => setCfg({ ...cfg, tagline: e.target.value })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Support Email</label>
              <input
                value={cfg.support_email ?? ''}
                onChange={(e) => setCfg({ ...cfg, support_email: e.target.value || null })}
                placeholder="Configure email"
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Support Phone</label>
              <input
                value={cfg.support_phone ?? ''}
                onChange={(e) => setCfg({ ...cfg, support_phone: e.target.value || null })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">WhatsApp Number</label>
              <input
                value={cfg.whatsapp_number ?? ''}
                onChange={(e) => setCfg({ ...cfg, whatsapp_number: e.target.value || null })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Studio Address</label>
              <input
                value={cfg.address ?? ''}
                onChange={(e) => setCfg({ ...cfg, address: e.target.value || null })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-4">
          <h2 className="font-display text-2xl font-medium flex items-center gap-2">
            <ReceiptIndianRupee className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Legal, GSTIN &amp; Invoice Rules
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold mb-1">Legal Business Name</label>
              <input
                value={cfg.legal_business_name ?? ''}
                onChange={(e) => setCfg({ ...cfg, legal_business_name: e.target.value || null })}
                placeholder="Enter registered entity name"
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">GSTIN (Leave blank if unregistered)</label>
              <input
                value={cfg.gstin ?? ''}
                onChange={(e) => setCfg({ ...cfg, gstin: e.target.value.toUpperCase() || null })}
                className="w-full rounded-xl border bg-white px-3 py-2 uppercase"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">FSSAI License Number</label>
              <input
                value={cfg.fssai_number ?? ''}
                onChange={(e) => setCfg({ ...cfg, fssai_number: e.target.value || null })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Business State</label>
              <input
                value={cfg.business_state ?? ''}
                onChange={(e) => setCfg({ ...cfg, business_state: e.target.value || null })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">State Code</label>
              <input
                value={cfg.business_state_code ?? ''}
                onChange={(e) => setCfg({ ...cfg, business_state_code: e.target.value || null })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Invoice Prefix</label>
              <input
                value={cfg.invoice_prefix}
                onChange={(e) => setCfg({ ...cfg, invoice_prefix: e.target.value })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-4">
          <h2 className="font-display text-2xl font-medium flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Checkout &amp; Operations
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div>
              <label className="block font-semibold mb-1">COD Max Order Ceiling (₹)</label>
              <input
                type="number"
                value={cfg.cod_max_order_amount}
                onChange={(e) => setCfg({ ...cfg, cod_max_order_amount: Number(e.target.value) })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <label className="flex items-center gap-2 font-semibold pt-4">
              <input
                type="checkbox"
                checked={cfg.allow_guest_checkout}
                onChange={(e) => setCfg({ ...cfg, allow_guest_checkout: e.target.checked })}
              />
              Allow Guest Checkout
            </label>
            <label className="flex items-center gap-2 font-semibold pt-4 text-[var(--accent-berry-rose)]">
              <input
                type="checkbox"
                checked={cfg.maintenance_mode}
                onChange={(e) => setCfg({ ...cfg, maintenance_mode: e.target.checked })}
              />
              Maintenance Mode
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <EditorialButton type="submit" variant="solid-dark">
              Save Business Settings
            </EditorialButton>
          </div>
        </div>
      </form>
    </div>
  );
}
