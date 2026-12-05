// Supabase Edge Function: generate-gst-invoice
// Generates sequential GST tax invoices (CGST+SGST vs IGST) from business_settings.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  try {
    const { orderId } = (await req.json()) as { orderId: string };
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const { data: existing } = await supabase
      .from('gst_invoices')
      .select('*')
      .eq('order_id', orderId)
      .maybeSingle();

    if (existing) {
      return new Response(JSON.stringify({ invoice: existing }), { status: 200 });
    }

    const [{ data: settings }, { data: order }] = await Promise.all([
      supabase.from('business_settings').select('*').eq('id', 1).single(),
      supabase.from('orders').select('*, profile:profiles(full_name)').eq('id', orderId).single(),
    ]);

    if (!settings || !order) {
      return new Response(JSON.stringify({ error: 'Order or settings missing' }), { status: 404 });
    }

    const seq = Number(settings.next_invoice_seq || 1);
    const invoiceNumber = `${settings.invoice_prefix}/${settings.invoice_fy_label}/${String(seq).padStart(4, '0')}`;

    const addr = order.delivery_address_snapshot as { state?: string } | null;
    const placeState = addr?.state || settings.store_state || null;
    const isInterstate = Boolean(
      settings.store_state &&
        placeState &&
        settings.store_state.trim().toLowerCase() !== placeState.trim().toLowerCase(),
    );

    const rate = settings.is_gst_registered ? Number(settings.default_gst_rate_pct || 0) : 0;
    const total = Number(order.total_amount);
    const taxableValue =
      rate > 0 && settings.prices_include_tax ? Math.round((total / (1 + rate / 100)) * 100) / 100 : total;
    const totalTax = rate > 0 ? Math.round((total - taxableValue) * 100) / 100 : 0;
    const cgstAmount = !isInterstate ? Math.round((totalTax / 2) * 100) / 100 : 0;
    const sgstAmount = !isInterstate ? Math.round((totalTax - cgstAmount) * 100) / 100 : 0;
    const igstAmount = isInterstate ? totalTax : 0;

    const { data: createdInvoice, error: invErr } = await supabase
      .from('gst_invoices')
      .insert({
        invoice_number: invoiceNumber,
        order_id: order.id,
        seller_legal_name: settings.legal_entity_name,
        seller_gstin: settings.gstin,
        seller_state: settings.store_state,
        buyer_name: order.profile?.full_name || order.guest_email || 'Guest Customer',
        buyer_gstin: order.customer_gstin,
        buyer_company: order.customer_company_name,
        place_of_supply_state: placeState,
        is_interstate: isInterstate,
        taxable_value: taxableValue,
        cgst_amount: cgstAmount,
        sgst_amount: sgstAmount,
        igst_amount: igstAmount,
        total_amount: total,
      })
      .select('*')
      .single();

    if (invErr) throw new Error(invErr.message);

    await supabase
      .from('business_settings')
      .update({ next_invoice_seq: seq + 1 })
      .eq('id', 1);

    await supabase
      .from('orders')
      .update({ tax_cgst: cgstAmount, tax_sgst: sgstAmount, tax_igst: igstAmount })
      .eq('id', order.id);

    return new Response(JSON.stringify({ invoice: createdInvoice }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
