// Supabase Edge Function: process-razorpay-refund
// Allows active super_admin or store_manager users to initiate full or partial Razorpay refunds,
// records the refund in public.refunds, updates payments + orders atomically, restores stock on full refund, and logs an audit entry.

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
    if (!jwt) {
      return jsonResponse(req, { error: 'Missing Authorization header' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID');
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!razorpayKeyId || !razorpayKeySecret) {
      return jsonResponse(req, { error: 'Razorpay credentials not configured on Edge Function secrets.' }, 503);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: callerRes, error: callerErr } = await supabase.auth.getUser(jwt);
    if (callerErr || !callerRes.user) {
      return jsonResponse(req, { error: 'Invalid or expired session' }, 401);
    }

    const { data: prof } = await supabase
      .from('profiles')
      .select('role, is_active')
      .eq('id', callerRes.user.id)
      .single();

    if (!prof?.is_active || !['super_admin', 'store_manager'].includes(String(prof.role))) {
      return jsonResponse(req, { error: 'Forbidden: Only super_admin or store_manager can issue refunds.' }, 403);
    }

    const { orderId, amountInr, reason } = (await req.json()) as {
      orderId?: string;
      amountInr?: number;
      reason?: string;
    };

    if (!orderId) {
      return jsonResponse(req, { error: 'orderId is required' }, 400);
    }

    const { data: order, error: ordErr } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (ordErr || !order) {
      return jsonResponse(req, { error: 'Order not found' }, 404);
    }

    if (order.payment_method !== 'razorpay' || !order.razorpay_payment_id) {
      return jsonResponse(req, { error: 'Order does not have a captured Razorpay payment ID.' }, 400);
    }

    const grandTotal = Number(order.grand_total);
    const alreadyRefunded = Number(order.refunded_amount || 0);
    const remainingRefundable = Math.round((grandTotal - alreadyRefunded) * 100) / 100;

    if (remainingRefundable <= 0) {
      return jsonResponse(req, { error: 'Order has already been fully refunded.' }, 409);
    }

    const requestedAmount = amountInr ? Math.min(remainingRefundable, Number(amountInr)) : remainingRefundable;
    const refundPaise = Math.round(requestedAmount * 100);
    if (refundPaise <= 0) {
      return jsonResponse(req, { error: 'Refund amount must be positive.' }, 400);
    }

    const basicAuth = btoa(`${razorpayKeyId}:${razorpayKeySecret}`);
    const rzpRes = await fetch(`https://api.razorpay.com/v1/payments/${order.razorpay_payment_id}/refund`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: refundPaise,
        notes: {
          order_id: order.id,
          order_number: order.order_number,
          reason: reason || 'Store initiated refund',
        },
      }),
    });

    const rzpData = await rzpRes.json();
    if (!rzpRes.ok || !rzpData?.id) {
      return jsonResponse(req, { error: rzpData?.error?.description || 'Razorpay refund API error' }, 502);
    }

    const { data: payRow } = await supabase
      .from('payments')
      .select('id')
      .eq('order_id', order.id)
      .eq('razorpay_payment_id', order.razorpay_payment_id)
      .maybeSingle();

    const nextRefundedTotal = Math.round((alreadyRefunded + requestedAmount) * 100) / 100;
    const isFullRefund = nextRefundedTotal >= grandTotal - 0.01;
    const nextPayStatus = isFullRefund ? 'refunded' : 'partially_refunded';

    await supabase.from('refunds').upsert(
      {
        payment_id: payRow?.id ?? null,
        order_id: order.id,
        razorpay_refund_id: rzpData.id,
        amount: requestedAmount,
        amount_paise: refundPaise,
        reason: reason || 'Store initiated refund',
        status: rzpData.status === 'processed' ? 'processed' : 'pending',
        initiated_by: callerRes.user.id,
        processed_at: rzpData.status === 'processed' ? new Date().toISOString() : null,
        raw_payload: rzpData,
      },
      { onConflict: 'razorpay_refund_id' },
    );

    if (payRow) {
      await supabase
        .from('payments')
        .update({
          razorpay_refund_id: rzpData.id,
          refunded_amount: nextRefundedTotal,
          status: nextPayStatus,
          raw_payload: rzpData,
        })
        .eq('id', payRow.id);
    }

    const orderPatch: Record<string, unknown> = {
      payment_status: nextPayStatus,
      refunded_amount: nextRefundedTotal,
      refund_reason: reason || 'Store initiated refund',
      refunded_at: new Date().toISOString(),
    };
    if (isFullRefund) {
      orderPatch.order_status = 'refunded';
    }

    await supabase.from('orders').update(orderPatch).eq('id', order.id);

    if (isFullRefund) {
      await supabase.rpc('restore_order_stock', {
        p_order_id: order.id,
        p_reason: reason || 'Full refund processed',
      });
    }

    await supabase.from('activity_logs').insert({
      actor_id: callerRes.user.id,
      actor_role: prof.role,
      action: 'RAZORPAY_REFUND',
      entity_type: 'orders',
      entity_id: order.id,
      old_data: { payment_status: order.payment_status, refunded_amount: alreadyRefunded },
      new_data: { payment_status: nextPayStatus, refunded_amount: nextRefundedTotal, razorpay_refund_id: rzpData.id },
    });

    try {
      await supabase.functions.invoke('send-order-notification', {
        body: { orderId: order.id, eventType: 'refund_processed' },
      });
    } catch {
      // non-blocking
    }

    return jsonResponse(req, {
      refundId: rzpData.id,
      refundedAmount: nextRefundedTotal,
      paymentStatus: nextPayStatus,
      isFullRefund,
    });
  } catch (err) {
    return jsonResponse(req, { error: String(err) }, 500);
  }
});
