import { useEffect, useState, type FormEvent } from 'react';
import { Building2, CreditCard, Mail, ReceiptIndianRupee, ShieldCheck, Truck, X } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import { getPublicRazorpayKey } from '@/lib/razorpay';
import { EditorialButton } from '@/components/ui/EditorialButton';
import type { AdminBusinessConfig } from '@/types/adminV2';

export function AdminBusinessSettingsPage() {
  const [cfg, setCfg] = useState<AdminBusinessConfig | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const hasPublicRazorpayKey = Boolean(getPublicRazorpayKey());

  useEffect(() => {
    adminV2Service.getBusinessSettings().then(setCfg);
  }, []);

  if (!cfg) {
    return <p className="text-sm text-[var(--text-espresso-secondary)]">Loading business settings…</p>;
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!cfg) return;
    setErrorMsg(null);
    setFeedback(null);
    try {
      const saved = await adminV2Service.updateBusinessSettings(cfg);
      setCfg(saved);
      setFeedback('Business settings persisted to database.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save settings.');
    }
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
      {errorMsg && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800">
          {errorMsg}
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
              <label className="block font-semibold mb-1">Trade Name</label>
              <input
                value={cfg.trade_name ?? ''}
                onChange={(e) => setCfg({ ...cfg, trade_name: e.target.value || null })}
                placeholder="Optional trading brand name"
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
            <div>
              <label className="block font-semibold mb-1">Registered City</label>
              <input
                value={cfg.city ?? ''}
                onChange={(e) => setCfg({ ...cfg, city: e.target.value || null })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Registered Pincode</label>
              <input
                value={cfg.pincode ?? ''}
                onChange={(e) => setCfg({ ...cfg, pincode: e.target.value || null })}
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
              <label className="block font-semibold mb-1">PAN Number</label>
              <input
                value={cfg.pan ?? ''}
                onChange={(e) => setCfg({ ...cfg, pan: e.target.value.toUpperCase() || null })}
                placeholder="10-character PAN"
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
            <div>
              <label className="block font-semibold mb-1">Financial Year Label</label>
              <input
                value={cfg.invoice_fy_label ?? '2026-27'}
                onChange={(e) => setCfg({ ...cfg, invoice_fy_label: e.target.value })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Default Cake GST %</label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={28}
                value={cfg.default_gst_rate_pct ?? 5}
                onChange={(e) => setCfg({ ...cfg, default_gst_rate_pct: Number(e.target.value) })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Chocolates/Gifting GST %</label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={28}
                value={cfg.chocolates_gst_rate_pct ?? 18}
                onChange={(e) => setCfg({ ...cfg, chocolates_gst_rate_pct: Number(e.target.value) })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">HSN (Cakes)</label>
              <input
                value={cfg.hsn_cakes ?? '1905'}
                onChange={(e) => setCfg({ ...cfg, hsn_cakes: e.target.value })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">HSN (Chocolates)</label>
              <input
                value={cfg.hsn_chocolates ?? '1806'}
                onChange={(e) => setCfg({ ...cfg, hsn_chocolates: e.target.value })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <label className="flex items-center gap-2 font-semibold pt-4">
              <input
                type="checkbox"
                checked={cfg.is_gst_registered ?? Boolean(cfg.gstin)}
                onChange={(e) => setCfg({ ...cfg, is_gst_registered: e.target.checked })}
              />
              GST Registered (Issue Tax Invoices)
            </label>
            <label className="flex items-center gap-2 font-semibold pt-4">
              <input
                type="checkbox"
                checked={cfg.prices_include_tax ?? true}
                onChange={(e) => setCfg({ ...cfg, prices_include_tax: e.target.checked })}
              />
              Catalog Prices Include GST
            </label>
            <div className="sm:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block font-semibold mb-1">Invoice Terms</label>
                <input
                  value={cfg.invoice_terms ?? ''}
                  onChange={(e) => setCfg({ ...cfg, invoice_terms: e.target.value || null })}
                  placeholder="e.g., Perishable food items. Subject to local jurisdiction."
                  className="w-full rounded-xl border bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Invoice Footer Notes</label>
                <input
                  value={cfg.invoice_footer_notes ?? ''}
                  onChange={(e) => setCfg({ ...cfg, invoice_footer_notes: e.target.value || null })}
                  placeholder="Thank you for celebrating with us."
                  className="w-full rounded-xl border bg-white px-3 py-2"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-4">
          <h2 className="font-display text-2xl font-medium flex items-center gap-2">
            <Truck className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Global Shipping &amp; Payment Gateway Defaults
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-center">
            <div>
              <label className="block font-semibold mb-1">Fallback Delivery Fee (₹)</label>
              <input
                type="number"
                min={0}
                value={cfg.default_delivery_fee ?? 49}
                onChange={(e) => setCfg({ ...cfg, default_delivery_fee: Number(e.target.value) })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Free Delivery Above (₹)</label>
              <input
                type="number"
                min={0}
                value={cfg.free_delivery_threshold ?? 1499}
                onChange={(e) => setCfg({ ...cfg, free_delivery_threshold: Number(e.target.value) })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Razorpay Mode</label>
              <select
                value={cfg.razorpay_mode ?? 'test'}
                onChange={(e) => setCfg({ ...cfg, razorpay_mode: e.target.value as 'test' | 'live' })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              >
                <option value="test">Test Mode (rzp_test_*)</option>
                <option value="live">Live Production (rzp_live_*)</option>
              </select>
            </div>
            <div className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2.5 flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-[var(--accent-gold-warm)] shrink-0" />
              <span>
                Frontend Key:{' '}
                <strong className={hasPublicRazorpayKey ? 'text-emerald-700' : 'text-amber-700'}>
                  {hasPublicRazorpayKey ? 'Configured' : 'Missing VITE_RAZORPAY_KEY_ID'}
                </strong>
              </span>
            </div>
            <label className="flex items-center gap-2 font-semibold pt-2">
              <input
                type="checkbox"
                checked={cfg.razorpay_enabled ?? true}
                onChange={(e) => setCfg({ ...cfg, razorpay_enabled: e.target.checked })}
              />
              Enable Razorpay Online Checkout
            </label>
            <label className="flex items-center gap-2 font-semibold pt-2">
              <input
                type="checkbox"
                checked={cfg.shipping_is_taxable ?? false}
                onChange={(e) => setCfg({ ...cfg, shipping_is_taxable: e.target.checked })}
              />
              Charge GST on Shipping
            </label>
            <div>
              <label className="block font-semibold mb-1">Shipping HSN Code</label>
              <input
                value={cfg.shipping_hsn_code ?? '9968'}
                onChange={(e) => setCfg({ ...cfg, shipping_hsn_code: e.target.value })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Shipping GST %</label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={28}
                value={cfg.shipping_gst_rate_pct ?? 5}
                onChange={(e) => setCfg({ ...cfg, shipping_gst_rate_pct: Number(e.target.value) })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle space-y-4">
          <h2 className="font-display text-2xl font-medium flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Checkout, COD &amp; Email Operations
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div>
              <label className="block font-semibold mb-1">COD Min Order (₹)</label>
              <input
                type="number"
                min={0}
                value={cfg.cod_min_order_amount ?? 0}
                onChange={(e) => setCfg({ ...cfg, cod_min_order_amount: Number(e.target.value) })}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
            </div>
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
                checked={cfg.cod_enabled ?? true}
                onChange={(e) => setCfg({ ...cfg, cod_enabled: e.target.checked })}
              />
              Enable Cash on Delivery (COD)
            </label>
            <label className="flex items-center gap-2 font-semibold pt-4">
              <input
                type="checkbox"
                checked={cfg.cod_blocked_for_custom ?? true}
                onChange={(e) => setCfg({ ...cfg, cod_blocked_for_custom: e.target.checked })}
              />
              Prepay Only for Custom/Photo Cakes
            </label>
            <label className="flex items-center gap-2 font-semibold pt-2">
              <input
                type="checkbox"
                checked={cfg.send_email_on_order ?? true}
                onChange={(e) => setCfg({ ...cfg, send_email_on_order: e.target.checked })}
              />
              <Mail className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Send Order Confirmation Emails
            </label>
            <label className="flex items-center gap-2 font-semibold pt-2">
              <input
                type="checkbox"
                checked={cfg.send_email_on_payment ?? true}
                onChange={(e) => setCfg({ ...cfg, send_email_on_payment: e.target.checked })}
              />
              <Mail className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Send Payment Receipt Emails
            </label>
            <label className="flex items-center gap-2 font-semibold pt-2">
              <input
                type="checkbox"
                checked={cfg.allow_guest_checkout}
                onChange={(e) => setCfg({ ...cfg, allow_guest_checkout: e.target.checked })}
              />
              Allow Guest Checkout
            </label>
            <label className="flex items-center gap-2 font-semibold pt-2 text-[var(--accent-berry-rose)]">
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
