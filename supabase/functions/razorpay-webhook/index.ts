// Supabase Edge Function: razorpay-webhook
// Verifies HMAC-SHA256 x-razorpay-signature and idempotently reconciles payments & orders.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

async function verifyHmacSha256(body: string, signature: string, secret: string): Promise<boolean> {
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
  return computedHex === signature.toLowerCase();
}

Deno.serve(async (req) => {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature') || '';
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET') || '';

    const valid = await verifyHmacSha256(rawBody, signature, webhookSecret);
    if (!valid) {
      return new Response(JSON.stringify({ error: 'Invalid webhook signature' }), { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const event = payload.event as string;
    const paymentEntity = payload.payload?.payment?.entity;
    const rzpOrderId = paymentEntity?.order_id as string | undefined;
    const rzpPaymentId = paymentEntity?.id as string | undefined;

    if (!rzpOrderId) {
      return new Response(JSON.stringify({ ignored: true }), { status: 200 });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const { data: paymentRow } = await supabase
      .from('payments')
      .select('id, order_id, status')
      .eq('razorpay_order_id', rzpOrderId)
      .maybeSingle();

    if (!paymentRow) {
      return new Response(JSON.stringify({ error: 'Payment record not found' }), { status: 404 });
    }

    if (event === 'payment.captured' && paymentRow.status !== 'captured') {
      await supabase
        .from('payments')
        .update({
          razorpay_payment_id: rzpPaymentId,
          status: 'captured',
          raw_payload: payload,
        })
        .eq('id', paymentRow.id);

      const { data: orderRow } = await supabase
        .from('orders')
        .select('id, requires_design_review')
        .eq('id', paymentRow.order_id)
        .single();

      if (orderRow) {
        const nextStatus = orderRow.requires_design_review ? 'pending_design_review' : 'confirmed';
        await supabase
          .from('orders')
          .update({ payment_status: 'captured', status: nextStatus })
          .eq('id', orderRow.id);

        // Trigger sequential GST invoice + notification asynchronously
        await supabase.functions.invoke('generate-gst-invoice', { body: { orderId: orderRow.id } });
        await supabase.functions.invoke('send-order-notification', {
          body: { orderId: orderRow.id, eventType: 'order_confirmed' },
        });
      }
    } else if (event === 'payment.failed') {
      await supabase
        .from('payments')
        .update({ status: 'failed', raw_payload: payload })
        .eq('id', paymentRow.id);

      await supabase
        .from('orders')
        .update({ payment_status: 'failed' })
        .eq('id', paymentRow.order_id);
    }

    return new Response(JSON.stringify({ received: true }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
