import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Eye, Download, CheckCircle2, XCircle, FileDown, X } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { downloadOrderInvoicePdf } from '@/lib/invoiceGenerator';
import type { AdminBusinessConfig, AdminOrderSnapshot } from '@/types/adminV2';

const ORDER_STATUSES: AdminOrderSnapshot['order_status'][] = [
  'pending_design_review',
  'confirmed',
  'baking',
  'decorating',
  'ready_for_dispatch',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'refunded',
];

export function AdminOrdersPage() {
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<AdminOrderSnapshot[]>([]);
  const [biz, setBiz] = useState<AdminBusinessConfig | null>(null);
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [selected, setSelected] = useState<AdminOrderSnapshot | null>(null);
  const [notesDraft, setNotesDraft] = useState('');

  async function load() {
    const [o, b] = await Promise.all([
      adminV2Service.listOrders(),
      adminV2Service.getBusinessSettings(),
    ]);
    setOrders(o);
    setBiz(b);
  }

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      void load();
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const filtered = orders.filter((o) =>
    statusFilter === 'all' ? true : o.order_status === statusFilter,
  );

  function triggerInvoicePdf(order: AdminOrderSnapshot) {
    if (!biz) return;
    downloadOrderInvoicePdf({
      order: {
        id: order.id,
        order_number: order.order_number,
        customer_name: order.customer_name,
        customer_email: order.customer_email,
        customer_phone: order.customer_phone,
        status: 'confirmed',
        fulfillment_type: order.fulfillment_type === 'store_pickup' ? 'pickup' : 'delivery',
        delivery_pincode: (order.shipping_address_snapshot?.pincode as string) ?? null,
        delivery_date: order.delivery_date,
        delivery_slot_label: order.delivery_slot_snapshot,
        subtotal: order.subtotal,
        discount_amount: order.discount_total,
        delivery_fee: order.delivery_fee,
        slot_surcharge: order.slot_surcharge,
        total_amount: order.grand_total,
        payment_method: order.payment_method,
        payment_status: order.payment_status === 'paid' ? 'captured' : 'pending',
        requires_design_review: false,
        design_review_status: 'not_required',
        design_review_notes: order.admin_notes,
        created_at: order.created_at,
        items: order.items.map((i) => ({
          id: i.id,
          product_id: null,
          product_name: i.product_name_snapshot,
          variant_label: i.variant_label_snapshot,
          dietary_type: 'eggless',
          quantity: i.quantity,
          unit_price: i.unit_price_snapshot,
          eggless_surcharge: 0,
          addons_total: 0,
          inscription_text: i.cake_inscription,
          custom_photo_url: i.custom_photo_url,
          custom_builder_spec: null,
          line_total: i.line_total,
        })),
      },
      settings: {
        id: 1,
        brand_name: biz.store_name,
        tagline: biz.tagline,
        support_email: biz.support_email,
        support_phone: biz.support_phone,
        whatsapp_number: biz.whatsapp_number,
        store_address: biz.address,
        store_city: null,
        store_state: biz.business_state,
        store_pincode: null,
        is_gst_registered: Boolean(biz.gstin),
        gstin: biz.gstin,
        fssai_number: biz.fssai_number,
        legal_entity_name: biz.legal_business_name,
        invoice_prefix: biz.invoice_prefix,
        invoice_fy_label: '2026-27',
        next_invoice_seq: biz.next_invoice_seq,
        hsn_cakes: '1905',
        hsn_chocolates: '1806',
        default_gst_rate_pct: 5,
        chocolates_gst_rate_pct: 18,
        prices_include_tax: true,
        cod_enabled: true,
        cod_max_order_amount: biz.cod_max_order_amount,
        cod_blocked_for_custom: true,
        free_delivery_threshold: 1499,
        default_delivery_fee: 49,
        midnight_slot_surcharge: 199,
        loyalty_points_per_100: 10,
        loyalty_point_value_inr: 1,
        referral_bonus_inr: 150,
        daily_kitchen_capacity: 40,
        updated_at: '',
        updated_by: null,
      },
      customerGstin: order.customer_gstin,
      customerCompanyName: order.customer_company_name,
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow-label text-[var(--text-espresso-muted)]">Fulfillment &amp; Invoicing</p>
        <h1 className="display-h2 mt-1">Orders, Custom Cake Approvals &amp; Snapshots</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {['all', ...ORDER_STATUSES].map((st) => (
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
            {st.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] overflow-x-auto shadow-card-subtle">
        <table className="w-full text-left text-xs">
          <thead className="bg-[var(--bg-cream-soft)] uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
            <tr>
              <th className="px-5 py-3.5">Order</th>
              <th className="px-5 py-3.5">Customer</th>
              <th className="px-5 py-3.5">Delivery</th>
              <th className="px-5 py-3.5">Total / Tax</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-light-subtle)]">
            {filtered.map((o) => (
              <tr key={o.id}>
                <td className="px-5 py-4">
                  <p className="font-semibold text-sm">{o.order_number}</p>
                  <p className="text-[11px] text-[var(--text-espresso-muted)]">
                    {o.items.map((i) => `${i.product_name_snapshot} (${i.variant_label_snapshot})`).join(', ')}
                  </p>
                </td>
                <td className="px-5 py-4">
                  <p className="font-semibold">{o.customer_name}</p>
                  <p className="text-[11px] text-[var(--text-espresso-muted)]">{o.customer_phone}</p>
                </td>
                <td className="px-5 py-4">
                  <p>{o.delivery_date}</p>
                  <p className="text-[11px] text-[var(--text-espresso-muted)]">{o.delivery_slot_snapshot || o.fulfillment_type}</p>
                </td>
                <td className="px-5 py-4">
                  <p className="font-semibold text-sm">₹{o.grand_total.toLocaleString('en-IN')}</p>
                  <p className="text-[11px] text-[var(--text-espresso-muted)]">
                    GST: ₹{(o.cgst_total + o.sgst_total + o.igst_total).toFixed(2)} ({o.payment_status})
                  </p>
                </td>
                <td className="px-5 py-4">
                  <select
                    value={o.order_status}
                    onChange={async (e) => {
                      await adminV2Service.updateOrder(o.id, {
                        order_status: e.target.value as AdminOrderSnapshot['order_status'],
                      });
                      await load();
                    }}
                    className="rounded-xl border bg-white px-2.5 py-1.5 font-semibold"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="inline-flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(o);
                        setNotesDraft(o.admin_notes ?? '');
                      }}
                      className="rounded-full border bg-white px-3 py-1.5 font-semibold inline-flex items-center gap-1"
                    >
                      <Eye className="h-3.5 w-3.5" /> Drawer
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerInvoicePdf(o)}
                      className="rounded-full border bg-white px-3 py-1.5 font-semibold inline-flex items-center gap-1"
                    >
                      <FileDown className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Invoice
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ORDER SNAPSHOT & CUSTOM PHOTO APPROVAL DRAWER */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
          <div className="w-full max-w-xl bg-[var(--bg-surface-card-light)] h-full overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-light-subtle)] pb-3">
              <div>
                <p className="eyebrow-label text-[var(--accent-gold-warm)]">Immutable Order Snapshot</p>
                <h2 className="font-display text-2xl font-medium">{selected.order_number}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {selected.items.map((item) => (
                <div key={item.id} className="rounded-xl border bg-white p-4 space-y-2 text-xs">
                  <div className="flex justify-between font-semibold text-sm">
                    <span>
                      {item.product_name_snapshot} ({item.variant_label_snapshot}) × {item.quantity}
                    </span>
                    <span>₹{item.line_total}</span>
                  </div>
                  <p className="text-[var(--text-espresso-muted)]">
                    HSN {item.hsn_code_snapshot || '1905'} · MRP ₹{item.mrp_snapshot} · Unit ₹{item.unit_price_snapshot} · Tax ₹{item.line_tax_amount}
                  </p>
                  {item.cake_inscription && (
                    <p className="rounded-lg bg-[var(--bg-cream-primary)] px-3 py-1.5">
                      <strong>Inscription:</strong> &ldquo;{item.cake_inscription}&rdquo;
                    </p>
                  )}
                  {item.custom_photo_url && (
                    <div className="space-y-2 pt-1">
                      <img src={item.custom_photo_url} alt="Customer reference" className="max-h-48 rounded-xl border" />
                      <a
                        href={item.custom_photo_url}
                        download={`${selected.order_number}-artwork`}
                        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold"
                      >
                        <Download className="h-3 w-3" /> Download Artwork
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-xl border bg-[var(--bg-cream-primary)]/60 p-4 space-y-3 text-xs">
              <label className="block font-semibold uppercase">Admin &amp; Design Review Notes</label>
              <textarea
                rows={2}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                className="w-full rounded-xl border bg-white px-3 py-2"
              />
              <div className="flex flex-wrap justify-between gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await adminV2Service.updateOrder(selected.id, { admin_notes: notesDraft });
                    await load();
                    setSelected(null);
                  }}
                  className="rounded-full border bg-white px-4 py-2 font-semibold"
                >
                  Save Notes
                </button>
                {selected.order_status === 'pending_design_review' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await adminV2Service.updateOrder(selected.id, {
                          order_status: 'cancelled',
                          payment_status: 'refunded',
                          admin_notes: notesDraft || 'Design rejected',
                        });
                        await load();
                        setSelected(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-berry-rose)] px-4 py-2 font-semibold text-[var(--accent-berry-rose)]"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject &amp; Refund
                    </button>
                    <EditorialButton
                      variant="solid-dark"
                      onClick={async () => {
                        await adminV2Service.updateOrder(selected.id, {
                          order_status: 'confirmed',
                          admin_notes: notesDraft || 'Design approved',
                        });
                        await load();
                        setSelected(null);
                      }}
                    >
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve Design
                      </span>
                    </EditorialButton>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
