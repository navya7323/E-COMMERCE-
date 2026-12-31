// Supabase Edge Function: create-razorpay-order
// Authenticates caller ownership, validates unpaid Razorpay order amount against database_setup.sql (grand_total),
// creates (or reuses) a Razorpay Order with auto-capture, and records the attempt + item snapshot in public.payments.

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
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID');
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!razorpayKeyId || !razorpayKeySecret) {
      return jsonResponse(
        req,
        { error: 'Razorpay credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured on Supabase Edge Functions.' },
        503,
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    let callerId: string | null = null;
    let isStaffOrAdmin = false;
    if (jwt && jwt !== serviceRoleKey) {
      const { data: userRes } = await supabase.auth.getUser(jwt);
      callerId = userRes.user?.id ?? null;
      if (callerId) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('role, is_active')
          .eq('id', callerId)
          .maybeSingle();
        if (prof?.is_active && ['super_admin', 'store_manager', 'order_manager'].includes(String(prof.role))) {
          isStaffOrAdmin = true;
        }
      }
    }

    const [{ data: bizSettings }, { data: order, error: orderErr }] = await Promise.all([
      supabase.from('business_settings').select('razorpay_enabled').eq('id', 1).maybeSingle(),
      supabase
        .from('orders')
        .select('id, order_number, user_id, grand_total, payment_method, payment_status, order_status, razorpay_order_id, items:order_items(product_id, variant_id, quantity, line_total)')
        .eq('id', orderId)
        .single(),
    ]);

    if (bizSettings && bizSettings.razorpay_enabled === false) {
      return jsonResponse(req, { error: 'Online Razorpay payments are currently disabled.' }, 403);
    }

    if (orderErr || !order) {
      return jsonResponse(req, { error: 'Order not found' }, 404);
    }

    if (order.user_id && !isStaffOrAdmin && callerId !== order.user_id) {
      return jsonResponse(req, { error: 'Forbidden: you do not own this order.' }, 403);
    }

    if (order.payment_method !== 'razorpay') {
      return jsonResponse(req, { error: 'Order payment method is not Razorpay.' }, 400);
    }

    if (order.payment_status === 'paid' || order.order_status === 'cancelled' || order.order_status === 'refunded') {
      return jsonResponse(req, { error: `Order cannot be paid in its current state (${order.order_status} / ${order.payment_status}).` }, 409);
    }

    const grandTotal = Number(order.grand_total);
    const amountPaise = Math.round(grandTotal * 100);
    if (amountPaise <= 0) {
      return jsonResponse(req, { error: 'Order amount must be greater than zero.' }, 400);
    }

    // Reuse an open 'created' Razorpay order for the exact same amount to prevent duplicates
    const { data: existingPayment } = await supabase
      .from('payments')
      .select('razorpay_order_id, amount_paise, status')
      .eq('order_id', order.id)
      .eq('status', 'created')
      .eq('amount_paise', amountPaise)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingPayment?.razorpay_order_id) {
      return jsonResponse(req, {
        razorpayOrderId: existingPayment.razorpay_order_id,
        amountPaise,
        currency: 'INR',
        keyId: razorpayKeyId,
        orderId: order.id,
      });
    }

    const basicAuth = btoa(`${razorpayKeyId}:${razorpayKeySecret}`);
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: order.order_number,
        payment_capture: 1,
        notes: {
          internal_order_id: order.id,
          order_number: order.order_number,
          user_id: order.user_id || 'guest',
        },
      }),
    });

    const rzpData = await rzpRes.json();
    if (!rzpRes.ok || !rzpData?.id) {
      return jsonResponse(req, { error: rzpData?.error?.description || 'Razorpay API order creation failed.' }, 502);
    }

    await supabase.from('payments').insert({
      order_id: order.id,
      user_id: order.user_id ?? null,
      provider: 'razorpay',
      razorpay_order_id: rzpData.id,
      amount: grandTotal,
      amount_paise: amountPaise,
      currency: 'INR',
      status: 'created',
      items_snapshot: Array.isArray(order.items) ? order.items : [],
      raw_payload: rzpData,
    });

    await supabase
      .from('orders')
      .update({ razorpay_order_id: rzpData.id })
      .eq('id', order.id);

    return jsonResponse(req, {
      razorpayOrderId: rzpData.id,
      amountPaise,
      currency: 'INR',
      keyId: razorpayKeyId,
      orderId: order.id,
    });
  } catch (err) {
    return jsonResponse(req, { error: String(err) }, 500);
  }
});
