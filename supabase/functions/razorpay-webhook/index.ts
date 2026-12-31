// Supabase Edge Function: razorpay-webhook
// Verifies HMAC-SHA256 x-razorpay-signature, enforces webhook_events idempotency,
// and reconciles payment.captured, payment.authorized, payment.failed, order.paid, refund.created, refund.processed, refund.failed.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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

async function verifyHmacSha256(body: string, signature: string, secret: string): Promise<boolean> {
  if (!signature || !secret) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBytes = await crypto.subtle.sign('HMAC', key, enc.encode(body));
  const computedHex = Array.from(new Uint8Array(sigBytes))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return timingSafeEqualHex(computedHex, signature);
}

Deno.serve(async (req) => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );
  let insertedEventId: string | null = null;

  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature') || '';
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET') || '';

    const valid = await verifyHmacSha256(rawBody, signature, webhookSecret);
    if (!valid) {
      return new Response(JSON.stringify({ error: 'Invalid webhook signature' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const payload = JSON.parse(rawBody);
    const event = String(payload.event || '');
    const paymentEntity = payload.payload?.payment?.entity;
    const refundEntity = payload.payload?.refund?.entity;
    const orderEntity = payload.payload?.order?.entity;

    const rzpOrderId = (paymentEntity?.order_id || orderEntity?.id) as string | undefined;
    const rzpPaymentId = (paymentEntity?.id || refundEntity?.payment_id) as string | undefined;
    const rzpRefundId = refundEntity?.id as string | undefined;

    const eventId =
      req.headers.get('x-razorpay-event-id') ||
      `${event}:${rzpRefundId || rzpPaymentId || rzpOrderId || 'unknown'}`;

    // Idempotency guard via public.webhook_events unique constraint (provider, event_id)
    const { data: insertedEv, error: idempErr } = await supabase
      .from('webhook_events')
      .insert({
        provider: 'razorpay',
        event_id: eventId,
        event_type: event,
        razorpay_order_id: rzpOrderId ?? null,
        razorpay_payment_id: rzpPaymentId ?? null,
        status: 'received',
        processed: false,
        payload,
      })
      .select('id')
      .maybeSingle();

    if (idempErr && idempErr.code === '23505') {
      return new Response(JSON.stringify({ received: true, duplicate: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    insertedEventId = insertedEv?.id ?? null;

    // Locate payment/order by razorpay_order_id or razorpay_payment_id
    let paymentRow: { id: string; order_id: string; status: string; amount: number } | null = null;
    if (rzpOrderId) {
      const { data } = await supabase
        .from('payments')
        .select('id, order_id, status, amount')
        .eq('razorpay_order_id', rzpOrderId)
        .maybeSingle();
      paymentRow = data;
    }
    if (!paymentRow && rzpPaymentId) {
      const { data } = await supabase
        .from('payments')
        .select('id, order_id, status, amount')
        .eq('razorpay_payment_id', rzpPaymentId)
        .maybeSingle();
      paymentRow = data;
    }

    let orderId = paymentRow?.order_id ?? null;
    if (!orderId && rzpOrderId) {
      const { data: ord } = await supabase
        .from('orders')
        .select('id')
        .eq('razorpay_order_id', rzpOrderId)
        .maybeSingle();
      orderId = ord?.id ?? null;
    }
    if (!orderId && rzpPaymentId) {
      const { data: ord } = await supabase
        .from('orders')
        .select('id')
        .eq('razorpay_payment_id', rzpPaymentId)
        .maybeSingle();
      orderId = ord?.id ?? null;
    }

    if (!orderId) {
      if (insertedEventId) {
        await supabase
          .from('webhook_events')
          .update({ status: 'ignored', processed: true, processed_at: new Date().toISOString() })
          .eq('id', insertedEventId);
      }
      return new Response(JSON.stringify({ received: true, ignored: 'Order not matched' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const { data: orderRow } = await supabase
      .from('orders')
      .select('id, order_number, grand_total, requires_design_review, order_status, payment_status, refunded_amount')
      .eq('id', orderId)
      .single();

    if (!orderRow) {
      if (insertedEventId) {
        await supabase
          .from('webhook_events')
          .update({ status: 'ignored', processed: true, processed_at: new Date().toISOString() })
          .eq('id', insertedEventId);
      }
      return new Response(JSON.stringify({ received: true, ignored: 'Order deleted' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (event === 'payment.authorized') {
      if (paymentRow && (paymentRow.status === 'created' || paymentRow.status === 'attempted')) {
        await supabase
          .from('payments')
          .update({
            razorpay_payment_id: rzpPaymentId ?? null,
            method: (paymentEntity?.method as string | null) ?? null,
            status: 'authorized',
            raw_payload: payload,
          })
          .eq('id', paymentRow.id);
      }
    } else if (event === 'payment.captured' || event === 'order.paid') {
      const { data: confirmResult } = await supabase.rpc('confirm_razorpay_payment', {
        p_order_id: orderRow.id,
        p_razorpay_order_id: rzpOrderId ?? '',
        p_razorpay_payment_id: rzpPaymentId ?? '',
        p_razorpay_signature: '',
        p_method: (paymentEntity?.method as string | null) ?? null,
        p_raw_payload: payload,
      });

      const alreadyConfirmed = Boolean((confirmResult as { already_confirmed?: boolean } | null)?.already_confirmed);
      if (!alreadyConfirmed) {
        try {
          await supabase.functions.invoke('generate-gst-invoice', { body: { orderId: orderRow.id } });
        } catch {
          // non-blocking
        }
        try {
          await supabase.functions.invoke('send-order-notification', {
            body: { orderId: orderRow.id, eventType: 'payment_confirmed' },
          });
        } catch {
          // non-blocking
        }
      }
    } else if (event === 'payment.failed') {
      const errCode = (paymentEntity?.error_code as string | null) ?? null;
      const errDesc = String(paymentEntity?.error_description || paymentEntity?.error_reason || 'Payment failed');
      if (paymentRow && paymentRow.status !== 'paid') {
        await supabase
          .from('payments')
          .update({
            razorpay_payment_id: rzpPaymentId ?? null,
            status: 'failed',
            error_code: errCode,
            error_description: errDesc,
            failure_reason: errDesc,
            raw_payload: payload,
          })
          .eq('id', paymentRow.id);
      }

      if (orderRow.payment_status !== 'paid') {
        await supabase
          .from('orders')
          .update({ payment_status: 'failed' })
          .eq('id', orderRow.id);
      }

      try {
        await supabase.functions.invoke('send-order-notification', {
          body: { orderId: orderRow.id, eventType: 'payment_failed' },
        });
      } catch {
        // non-blocking
      }
    } else if (event === 'refund.processed' || event === 'refund.created') {
      const refundPaise = Math.round(Number(refundEntity?.amount ?? 0));
      const refundAmountInr = refundPaise / 100;
      const newRefundedTotal = Math.min(
        Number(orderRow.grand_total),
        Math.max(Number(orderRow.refunded_amount || 0), refundAmountInr),
      );
      const isFullRefund = newRefundedTotal >= Number(orderRow.grand_total) - 0.01;
      const nextPayStatus = isFullRefund ? 'refunded' : 'partially_refunded';

      if (rzpRefundId) {
        await supabase
          .from('refunds')
          .upsert(
            {
              payment_id: paymentRow?.id ?? null,
              order_id: orderRow.id,
              razorpay_refund_id: rzpRefundId,
              amount: refundAmountInr > 0 ? refundAmountInr : newRefundedTotal,
              amount_paise: refundPaise > 0 ? refundPaise : Math.round(newRefundedTotal * 100),
              reason: (refundEntity?.notes?.reason as string | undefined) || 'Razorpay webhook refund',
              status: event === 'refund.processed' ? 'processed' : 'pending',
              processed_at: event === 'refund.processed' ? new Date().toISOString() : null,
              raw_payload: payload,
            },
            { onConflict: 'razorpay_refund_id' },
          );
      }

      if (paymentRow) {
        await supabase
          .from('payments')
          .update({
            razorpay_refund_id: rzpRefundId ?? null,
            refunded_amount: newRefundedTotal,
            status: nextPayStatus,
            raw_payload: payload,
          })
          .eq('id', paymentRow.id);
      }

      const orderPatch: Record<string, unknown> = {
        payment_status: nextPayStatus,
        refunded_amount: newRefundedTotal,
        refunded_at: new Date().toISOString(),
      };
      if (isFullRefund) {
        orderPatch.order_status = 'refunded';
      }

      await supabase.from('orders').update(orderPatch).eq('id', orderRow.id);

      if (isFullRefund) {
        await supabase.rpc('restore_order_stock', {
          p_order_id: orderRow.id,
          p_reason: 'Razorpay full refund processed',
        });
      }

      try {
        await supabase.functions.invoke('send-order-notification', {
          body: { orderId: orderRow.id, eventType: 'refund_processed' },
        });
      } catch {
        // non-blocking
      }
    } else if (event === 'refund.failed') {
      if (rzpRefundId) {
        await supabase
          .from('refunds')
          .update({ status: 'failed', raw_payload: payload })
          .eq('razorpay_refund_id', rzpRefundId);
      }
      await supabase.from('notifications').insert({
        target_role: 'super_admin',
        channel: 'in_app',
        title: `Refund Failed — ${orderRow.order_number}`,
        message: `Razorpay refund ${rzpRefundId || ''} failed for order ${orderRow.order_number}.`,
        type: 'refund_failed',
        reference_id: orderRow.id,
      });
    }

    if (insertedEventId) {
      await supabase
        .from('webhook_events')
        .update({ status: 'processed', processed: true, processed_at: new Date().toISOString() })
        .eq('id', insertedEventId);
    }

    return new Response(JSON.stringify({ received: true, event }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    if (insertedEventId) {
      await supabase
        .from('webhook_events')
        .update({ status: 'error', processed: false, processing_error: String(err) })
        .eq('id', insertedEventId);
    }
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
