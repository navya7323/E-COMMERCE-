// Supabase Edge Function: send-order-notification
// Dispatches transactional Email (Resend) & optional WhatsApp Cloud API messages
// with APP_BASE_URL links and CORS scoped to configured origins.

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

type NotificationEventType =
  | 'order_placed'
  | 'payment_confirmed'
  | 'payment_failed'
  | 'order_confirmed'
  | 'design_approved'
  | 'design_rejected'
  | 'out_for_delivery'
  | 'delivered'
  | 'order_cancelled'
  | 'refund_processed';

function jsonResponse(req: Request, payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...resolveCorsHeaders(req), 'Content-Type': 'application/json' },
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: resolveCorsHeaders(req) });
  }

  try {
    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();

    const { orderId, eventType } = (await req.json()) as {
      orderId?: string;
      eventType?: NotificationEventType;
    };

    if (!orderId || !eventType) {
      return jsonResponse(req, { error: 'orderId and eventType are required' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const isServiceCaller = jwt === serviceRoleKey;
    let callerId: string | null = null;
    let isStaffOrAdmin = false;

    if (!isServiceCaller && jwt) {
      const { data: userRes } = await supabase.auth.getUser(jwt);
      callerId = userRes.user?.id ?? null;
      if (callerId) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('role, is_active')
          .eq('id', callerId)
          .maybeSingle();
        if (prof?.is_active && ['super_admin', 'store_manager', 'order_manager', 'delivery_staff'].includes(String(prof.role))) {
          isStaffOrAdmin = true;
        }
      }
    }

    const [{ data: order }, { data: settings }] = await Promise.all([
      supabase
        .from('orders')
        .select('*, items:order_items(product_name_snapshot, variant_label_snapshot, quantity, line_total)')
        .eq('id', orderId)
        .single(),
      supabase.from('business_settings').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (!order) {
      return jsonResponse(req, { error: 'Order not found' }, 404);
    }

    if (!isServiceCaller && order.user_id && !isStaffOrAdmin && callerId !== order.user_id) {
      return jsonResponse(req, { error: 'Forbidden' }, 403);
    }

    const recipientEmail = String(order.customer_email || '').trim();
    const recipientPhone = String(order.customer_phone || '').trim();
    const customerName = String(order.customer_name || 'Valued Guest');
    const storeName = String(settings?.store_name || 'CAKETATTVA');
    const appBaseUrl = Deno.env.get('APP_BASE_URL') || 'https://cakestattva.vercel.app';
    const trackUrl = `${appBaseUrl.replace(/\/$/, '')}/orders/${encodeURIComponent(order.order_number)}`;

    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const resendFrom = Deno.env.get('RESEND_FROM_EMAIL') || `${storeName} <onboarding@resend.dev>`;
    const waToken = Deno.env.get('WHATSAPP_API_TOKEN');
    const waPhoneId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');

    const totalTax = Math.round((Number(order.cgst_total || 0) + Number(order.sgst_total || 0) + Number(order.igst_total || 0)) * 100) / 100;
    const itemListHtml = Array.isArray(order.items)
      ? order.items
          .map(
            (i: Record<string, unknown>) =>
              `<li>${escapeHtml(String(i.product_name_snapshot))} (${escapeHtml(String(i.variant_label_snapshot || 'Std'))}) × ${Number(i.quantity)} — ₹${Number(i.line_total).toFixed(2)}</li>`,
          )
          .join('')
      : '';

    const subjectMap: Record<NotificationEventType, string> = {
      order_placed: `${storeName} Order Received — ${order.order_number}`,
      payment_confirmed: `${storeName} Payment Confirmed & Invoice Ready — ${order.order_number}`,
      payment_failed: `Action Needed: Payment Failed for Order ${order.order_number}`,
      order_confirmed: `${storeName} Order Confirmed — ${order.order_number}`,
      design_approved: `Custom Cake Design Approved — ${order.order_number}`,
      design_rejected: `Update on Your Custom Cake Order — ${order.order_number}`,
      out_for_delivery: `Your Celebration Cake Is Out for Delivery — ${order.order_number}`,
      delivered: `Delivered! Thank You for Celebrating with ${storeName} — ${order.order_number}`,
      order_cancelled: `Order Cancelled — ${order.order_number}`,
      refund_processed: `Refund Processed — ${order.order_number}`,
    };

    const results: Record<string, string> = {};

    const emailAllowedBySettings =
      eventType === 'payment_confirmed'
        ? settings?.send_email_on_payment !== false
        : settings?.send_email_on_order !== false;

    if (resendApiKey && recipientEmail && !recipientEmail.endsWith('.local') && emailAllowedBySettings) {
      const html = `
        <div style="font-family: Georgia, serif; color: #24140E; background: #FAF6F0; padding: 24px;">
          <div style="max-width: 560px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; border: 1px solid #E8DDD2; overflow: hidden;">
            <div style="background: #24140E; color: #F6EFE8; padding: 20px 24px;">
              <p style="margin: 0; font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase;">${escapeHtml(storeName)}</p>
              <h1 style="margin: 6px 0 0; font-size: 22px; font-weight: 500;">${escapeHtml(subjectMap[eventType])}</h1>
            </div>
            <div style="padding: 24px; font-family: Arial, sans-serif; font-size: 14px; line-height: 1.55;">
              <p>Dear ${escapeHtml(customerName)},</p>
              <p>Order <strong>${escapeHtml(order.order_number)}</strong> update: <strong>${escapeHtml(eventType.replace(/_/g, ' ').toUpperCase())}</strong>.</p>
              <p>
                <strong>Fulfillment:</strong> ${order.fulfillment_type === 'store_pickup' ? 'Store Pickup' : 'Home Delivery'}<br/>
                <strong>Scheduled:</strong> ${escapeHtml(String(order.delivery_date))} (${escapeHtml(String(order.delivery_slot_snapshot || 'Standard Window'))})<br/>
                <strong>Payment:</strong> ${escapeHtml(String(order.payment_method).toUpperCase())} (${escapeHtml(String(order.payment_status))})
                ${order.invoice_number_snapshot ? `<br/><strong>Invoice No:</strong> ${escapeHtml(String(order.invoice_number_snapshot))}` : ''}
                ${Number(order.refunded_amount || 0) > 0 ? `<br/><strong>Refunded:</strong> ₹${Number(order.refunded_amount).toFixed(2)}` : ''}
              </p>
              ${itemListHtml ? `<ul style="padding-left: 18px;">${itemListHtml}</ul>` : ''}
              <p style="border-top: 1px solid #EEE3D8; padding-top: 12px;">
                <strong>Grand Total:</strong> ₹${Number(order.grand_total).toFixed(2)}
                ${totalTax > 0 ? ` <span style="color:#6E574C;">(incl. GST ₹${totalTax.toFixed(2)})</span>` : ''}
              </p>
              <p style="margin-top: 20px;">
                <a href="${trackUrl}" style="display: inline-block; background: #24140E; color: #FFFFFF; text-decoration: none; padding: 10px 20px; border-radius: 999px; font-size: 12px; font-weight: bold;">
                  Track Order &amp; Download Invoice
                </a>
              </p>
            </div>
          </div>
        </div>
      `;

      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [recipientEmail],
          subject: subjectMap[eventType],
          html,
        }),
      });
      results.email = emailRes.ok ? 'sent' : `failed_${emailRes.status}`;
    } else {
      results.email = 'skipped_unconfigured';
    }

    if (waToken && waPhoneId && recipientPhone && !/^0+$/.test(recipientPhone)) {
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
            body: `${storeName} Update for ${order.order_number}: ${eventType.replace(/_/g, ' ')}. Total: ₹${Number(order.grand_total).toFixed(2)}. Track: ${trackUrl}`,
          },
        }),
      });
      results.whatsapp = waRes.ok ? 'sent' : `failed_${waRes.status}`;
    } else {
      results.whatsapp = 'skipped_unconfigured';
    }

    return jsonResponse(req, { ok: true, results });
  } catch (err) {
    return jsonResponse(req, { error: String(err) }, 500);
  }
});
