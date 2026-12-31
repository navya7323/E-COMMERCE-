// Supabase Edge Function: verify-razorpay-payment
// Verifies Razorpay Checkout signature (HMAC-SHA256 of order_id|payment_id), cross-checks Razorpay API,
// transitions order & payment atomically via confirm_razorpay_payment RPC, and triggers invoice + notifications once.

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

function timingSafeEqualHex(a: string, b: string): boolean {
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  if (normA.length !== normB.length) return false;
  let diff = 0;
  for (let i = 0; i < normA.length; i++) {
    diff |= normA.charCodeAt(i) ^ normB.charCodeAt(i);
  }
  return diff === 0;
}

async function computeHmacSha256Hex(message: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: resolveCorsHeaders(req) });
  }

  try {
    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();

    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = (await req.json()) as {
      orderId?: string;
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
    };

    if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return jsonResponse(req, { error: 'Missing required payment verification fields.' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID');
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!razorpayKeyId || !razorpayKeySecret) {
      return jsonResponse(req, { error: 'Razorpay credentials not configured on server.' }, 503);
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

    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .select('id, order_number, user_id, grand_total, payment_status, order_status, requires_design_review, customer_name')
      .eq('id', orderId)
      .single();

    if (orderErr || !order) {
      return jsonResponse(req, { error: 'Order not found.' }, 404);
    }

    if (order.user_id && !isStaffOrAdmin && callerId !== order.user_id) {
      return jsonResponse(req, { error: 'Forbidden: order ownership check failed.' }, 403);
    }

    const expectedSig = await computeHmacSha256Hex(
      `${razorpay_order_id}|${razorpay_payment_id}`,
      razorpayKeySecret,
    );

    if (!timingSafeEqualHex(expectedSig, razorpay_signature)) {
      await supabase
        .from('payments')
        .update({
          status: 'failed',
          error_code: 'SIGNATURE_MISMATCH',
          error_description: 'HMAC-SHA256 signature mismatch',
          failure_reason: 'HMAC signature mismatch',
        })
        .eq('razorpay_order_id', razorpay_order_id);

      await supabase
        .from('orders')
        .update({ payment_status: 'failed' })
        .eq('id', order.id);

      return jsonResponse(req, { error: 'Invalid payment signature. Payment rejected.' }, 400);
    }

    // Cross-verify payment state and amount directly with Razorpay REST API
    const basicAuth = btoa(`${razorpayKeyId}:${razorpayKeySecret}`);
    let rzpMethod: string | null = null;
    let rzpPaymentPayload: Record<string, unknown> = {};
    const expectedPaise = Math.round(Number(order.grand_total) * 100);

    const rzpPayRes = await fetch(`https://api.razorpay.com/v1/payments/${razorpay_payment_id}`, {
      headers: { Authorization: `Basic ${basicAuth}` },
    });

    if (!rzpPayRes.ok) {
      return jsonResponse(req, { error: 'Unable to verify payment status with Razorpay API.' }, 502);
    }

    const payData = (await rzpPayRes.json()) as Record<string, unknown>;
    rzpPaymentPayload = payData;
    rzpMethod = (payData.method as string | null) ?? null;

    if (payData.order_id !== razorpay_order_id) {
      return jsonResponse(req, { error: 'Payment does not belong to this Razorpay order.' }, 400);
    }
    if (Number(payData.amount) !== expectedPaise) {
      return jsonResponse(req, { error: 'Payment amount mismatch detected.' }, 400);
    }
    if (String(payData.currency || 'INR').toUpperCase() !== 'INR') {
      return jsonResponse(req, { error: 'Unexpected payment currency.' }, 400);
    }
    if (!['captured', 'authorized'].includes(String(payData.status))) {
      return jsonResponse(req, { error: `Unexpected Razorpay payment status: ${String(payData.status)}` }, 400);
    }

    // Atomic row-locked transition in PostgreSQL (prevents double-confirm vs webhook)
    const { data: confirmResult, error: confirmErr } = await supabase.rpc('confirm_razorpay_payment', {
      p_order_id: order.id,
      p_razorpay_order_id: razorpay_order_id,
      p_razorpay_payment_id: razorpay_payment_id,
      p_razorpay_signature: razorpay_signature,
      p_method: rzpMethod,
      p_raw_payload: rzpPaymentPayload,
    });

    if (confirmErr || !confirmResult) {
      throw new Error(confirmErr?.message || 'Atomic payment confirmation failed.');
    }

    const confirmed = confirmResult as {
      already_confirmed?: boolean;
      order_number: string;
      order_status: string;
      payment_status: string;
    };

    let invoiceNumber: string | null = null;
    try {
      const { data: invData } = await supabase.functions.invoke('generate-gst-invoice', {
        body: { orderId: order.id },
      });
      invoiceNumber = (invData as { invoice?: { invoice_number?: string } } | null)?.invoice?.invoice_number ?? null;
    } catch {
      // Non-blocking fallback
    }

    if (!confirmed.already_confirmed) {
      try {
        await supabase.functions.invoke('send-order-notification', {
          body: { orderId: order.id, eventType: 'payment_confirmed' },
        });
      } catch {
        // Non-blocking fallback
      }

      await supabase.from('notifications').insert({
        target_role: 'super_admin',
        channel: 'in_app',
        title: `Payment Received — ${order.order_number}`,
        message: `${order.customer_name} paid ₹${Number(order.grand_total).toLocaleString('en-IN')} via Razorpay (${rzpMethod || 'online'}).`,
        type: 'payment_captured',
        reference_id: order.id,
      });
    }

    return jsonResponse(req, {
      verified: true,
      orderId: order.id,
      orderNumber: confirmed.order_number,
      orderStatus: confirmed.order_status,
      paymentStatus: confirmed.payment_status,
      invoiceNumber,
    });
  } catch (err) {
    return jsonResponse(req, { error: String(err) }, 500);
  }
});
