// Supabase Edge Function: send-order-notification
// Dispatches transactional Email (Resend) & WhatsApp Cloud API messages.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  try {
    const { orderId, eventType } = (await req.json()) as {
      orderId: string;
      eventType: 'order_confirmed' | 'design_approved' | 'design_rejected' | 'out_for_delivery' | 'delivered';
    };

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    const { data: order } = await supabase
      .from('orders')
      .select('order_number, guest_email, guest_phone, delivery_date, delivery_slot_label, profile:profiles(email, phone, full_name)')
      .eq('id', orderId)
      .single();

    if (!order) {
      return new Response(JSON.stringify({ error: 'Order not found' }), { status: 404 });
    }

    const profile = Array.isArray(order.profile) ? order.profile[0] : order.profile;
    const recipientEmail = profile?.email || order.guest_email;
    const recipientPhone = profile?.phone || order.guest_phone;
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const waToken = Deno.env.get('WHATSAPP_API_TOKEN');
    const waPhoneId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');

    const results: Record<string, string> = {};

    if (resendApiKey && recipientEmail) {
      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'CAKETATTVA <orders@caketattva.in>',
          to: [recipientEmail],
          subject: `CAKETATTVA Order ${order.order_number} — ${eventType.replace(/_/g, ' ')}`,
          html: `<p>Dear ${profile?.full_name || 'Guest'},</p><p>Your celebration order <strong>${order.order_number}</strong> status update: <strong>${eventType.replace(/_/g, ' ')}</strong>.</p><p>Scheduled: ${order.delivery_date} (${order.delivery_slot_label || 'Store Pickup'}).</p>`,
        }),
      });
      results.email = emailRes.ok ? 'sent' : 'failed';
    } else {
      results.email = 'skipped_unconfigured';
    }

    if (waToken && waPhoneId && recipientPhone) {
      const waRes = await fetch(`https://graph.facebook.com/v20.0/${waPhoneId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${waToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: recipientPhone.replace(/[^0-9]/g, ''),
          type: 'text',
          text: {
            body: `CAKETATTVA Update for ${order.order_number}: ${eventType.replace(/_/g, ' ')}. Scheduled: ${order.delivery_date}.`,
          },
        }),
      });
      results.whatsapp = waRes.ok ? 'sent' : 'failed';
    } else {
      results.whatsapp = 'skipped_unconfigured';
    }

    return new Response(JSON.stringify({ ok: true, results }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
