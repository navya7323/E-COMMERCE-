// Supabase Edge Function: generate-gst-invoice
// Atomically generates and persists immutable GST-compliant Tax Invoices (CGST+SGST vs IGST)
// in public.invoices using generate_sequential_invoice_number() & line_items_snapshot.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

function resolveCorsHeaders(req: Request): Record<string, string> {
  const appBaseUrl = (Deno.env.get('APP_BASE_URL') || 'https://cakestattva.vercel.app').replace(/\/+$/, '');
  const extra = (Deno.env.get('ALLOWED_ORIGINS') || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const allowed = new Set([appBaseUrl, 'http://localhost:5173', 'http://127.0.0.1:5173', ...extra]);
  const origin = req.headers.get('Origin')?.replace(/\/+$/, '') || '';
  const allowOrigin = allowed.has(origin) ? origin : appBaseUrl;

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

function jsonResponse(req: Request, payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...resolveCorsHeaders(req), 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: resolveCorsHeaders(req) });
  }

  try {
    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    const { orderId } = (await req.json()) as { orderId?: string };

    if (!orderId) {
      return jsonResponse(req, { error: 'orderId is required' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    let callerId: string | null = null;
    let isStaffOrAdmin = false;
    const isServiceCaller = jwt === serviceRoleKey;

    if (!isServiceCaller && jwt) {
      const { data: userRes } = await supabase.auth.getUser(jwt);
      callerId = userRes.user?.id ?? null;
      if (callerId) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('role, is_active')
          .eq('id', callerId)
          .maybeSingle();
        if (prof?.is_active && ['super_admin', 'store_manager', 'order_manager', 'accountant'].includes(String(prof.role))) {
          isStaffOrAdmin = true;
        }
      }
    }

    const [{ data: existing }, { data: settings }, { data: order }, { data: latestPay }] = await Promise.all([
      supabase.from('invoices').select('*').eq('order_id', orderId).maybeSingle(),
      supabase.from('business_settings').select('*').eq('id', 1).single(),
      supabase.from('orders').select('*, items:order_items(*)').eq('id', orderId).single(),
      supabase
        .from('payments')
        .select('id')
        .eq('order_id', orderId)
        .eq('status', 'paid')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (!settings || !order) {
      return jsonResponse(req, { error: 'Order or business_settings missing' }, 404);
    }

    if (!isServiceCaller && order.user_id && !isStaffOrAdmin && callerId !== order.user_id) {
      return jsonResponse(req, { error: 'Forbidden' }, 403);
    }

    if (existing) {
      return jsonResponse(req, { invoice: existing });
    }

    const { data: seqNumber, error: seqErr } = await supabase.rpc('generate_sequential_invoice_number');
    if (seqErr || !seqNumber) {
      throw new Error(seqErr?.message || 'Could not generate sequential invoice number.');
    }
    const invoiceNumber = String(seqNumber);

    const addr = order.shipping_address_snapshot as {
      address_line1?: string;
      city?: string;
      state?: string;
      pincode?: string;
    } | null;

    const placeState = addr?.state || settings.business_state || null;
    const isInterstate = Boolean(
      settings.business_state &&
        placeState &&
        String(settings.business_state).trim().toLowerCase() !== String(placeState).trim().toLowerCase(),
    );

    const isGstRegistered = Boolean(settings.is_gst_registered && settings.gstin);
    const rate = isGstRegistered ? Number(settings.default_gst_rate_pct ?? 5) : 0;
    const grandTotal = Number(order.grand_total);
    const cgstAmount = Number(order.cgst_total ?? 0);
    const sgstAmount = Number(order.sgst_total ?? 0);
    const igstAmount = Number(order.igst_total ?? 0);
    const totalTax = Math.round((cgstAmount + sgstAmount + igstAmount) * 100) / 100;
    const taxableValue = Math.round((grandTotal - totalTax) * 100) / 100;

    const orderItems = Array.isArray(order.items) ? (order.items as Array<Record<string, unknown>>) : [];
    const lineItemsSnapshot = orderItems.map((it) => {
      const lineTax = Number(it.line_tax_amount ?? 0);
      const lineTotal = Number(it.line_total ?? 0);
      const cgstRate = Number(it.cgst_rate_snapshot ?? 0);
      const sgstRate = Number(it.sgst_rate_snapshot ?? 0);
      const igstRate = Number(it.igst_rate_snapshot ?? 0);
      return {
        product_name: it.product_name_snapshot,
        variant_label: it.variant_label_snapshot,
        hsn_code: it.hsn_code_snapshot || settings.hsn_cakes || '1905',
        quantity: Number(it.quantity ?? 1),
        unit_price: Number(it.unit_price_snapshot ?? 0),
        taxable_value: Boolean(settings.prices_include_tax ?? true)
          ? Math.round((lineTotal - lineTax) * 100) / 100
          : lineTotal,
        cgst_rate: cgstRate,
        sgst_rate: sgstRate,
        igst_rate: igstRate,
        cgst_amount: igstRate > 0 ? 0 : Math.round((lineTax / 2) * 100) / 100,
        sgst_amount: igstRate > 0 ? 0 : Math.round((lineTax - Math.round((lineTax / 2) * 100) / 100) * 100) / 100,
        igst_amount: igstRate > 0 ? lineTax : 0,
        line_tax_amount: lineTax,
        line_total: lineTotal,
      };
    });

    const { data: createdInvoice, error: invErr } = await supabase
      .from('invoices')
      .insert({
        invoice_number: invoiceNumber,
        order_id: order.id,
        payment_id: latestPay?.id ?? null,
        user_id: order.user_id ?? null,
        seller_details_snapshot: {
          store_name: settings.store_name,
          trade_name: settings.trade_name || settings.store_name,
          legal_business_name: settings.legal_business_name || settings.store_name,
          gstin: settings.gstin,
          pan: settings.pan,
          fssai_number: settings.fssai_number,
          business_state: settings.business_state,
          business_state_code: settings.business_state_code,
          city: settings.city,
          pincode: settings.pincode,
          address: settings.address,
          support_email: settings.support_email,
          support_phone: settings.support_phone,
          invoice_terms: settings.invoice_terms,
          invoice_footer_notes: settings.invoice_footer_notes,
        },
        buyer_details_snapshot: {
          customer_name: order.customer_name,
          customer_email: order.customer_email,
          customer_phone: order.customer_phone,
          customer_gstin: order.customer_gstin,
          customer_company_name: order.customer_company_name,
          shipping_address: addr,
          place_of_supply_state: placeState,
        },
        line_items_snapshot: lineItemsSnapshot,
        tax_summary_snapshot: {
          is_gst_registered: isGstRegistered,
          prices_include_tax: Boolean(settings.prices_include_tax ?? true),
          gst_rate_pct: rate,
          is_interstate: isInterstate,
          subtotal: Number(order.subtotal),
          discount_total: Number(order.discount_total),
          delivery_fee: Number(order.delivery_fee),
          slot_surcharge: Number(order.slot_surcharge),
          taxable_value: taxableValue,
          cgst_total: cgstAmount,
          sgst_total: sgstAmount,
          igst_total: igstAmount,
          total_tax: totalTax,
        },
        round_off: 0,
        total_amount: grandTotal,
      })
      .select('*')
      .single();

    if (invErr) throw new Error(invErr.message);

    await supabase
      .from('orders')
      .update({ invoice_number_snapshot: invoiceNumber })
      .eq('id', order.id);

    return jsonResponse(req, { invoice: createdInvoice });
  } catch (err) {
    return jsonResponse(req, { error: String(err) }, 500);
  }
});
