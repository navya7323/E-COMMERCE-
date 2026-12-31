// Supabase Edge Function: send-welcome-email
// Sends a welcome/invitation email via Resend when a new customer account is created.
// Verifies the recipient exists in public.profiles and was created recently to prevent relay abuse.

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
    const { email, fullName } = (await req.json()) as {
      email?: string;
      fullName?: string;
    };

    const recipientEmail = String(email || '').trim().toLowerCase();
    if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      return jsonResponse(req, { error: 'A valid email is required' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Ensure email belongs to a newly created customer profile (prevents open relay abuse)
    const { data: profile, error: profErr } = await supabase
      .from('profiles')
      .select('id, full_name, email, created_at')
      .eq('email', recipientEmail)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (profErr || !profile) {
      return jsonResponse(req, { ok: false, error: 'Profile not found for welcome email' }, 404);
    }

    const createdAtMs = new Date(String(profile.created_at)).getTime();
    const ageMs = Date.now() - createdAtMs;
    if (!Number.isFinite(createdAtMs) || ageMs > 10 * 60 * 1000) {
      return jsonResponse(req, { ok: true, email: 'skipped_not_recent' });
    }

    const customerName = String(fullName || profile.full_name || 'Valued Guest').trim();
    const appBaseUrl = (Deno.env.get('APP_BASE_URL') || 'https://cakestattva.vercel.app').replace(/\/+$/, '');
    const loginUrl = `${appBaseUrl}/login`;
    const storeName = 'CAKESTATTVA';

    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const resendFrom = Deno.env.get('RESEND_FROM_EMAIL') || `${storeName} <onboarding@resend.dev>`;

    if (!resendApiKey) {
      return jsonResponse(req, { ok: true, email: 'skipped_unconfigured' });
    }

    const welcomeMessage = 'thank you joining and being an member of CAKESTATTVA';
    const subject = 'Welcome to CAKESTATTVA!';
    const html = `
      <div style="font-family: Georgia, serif; color: #24140E; background: #FAF6F0; padding: 24px;">
        <div style="max-width: 560px; margin: 0 auto; background: #FFFFFF; border-radius: 16px; border: 1px solid #E8DDD2; overflow: hidden;">
          <div style="background: #24140E; color: #F6EFE8; padding: 20px 24px;">
            <p style="margin: 0; font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase;">${escapeHtml(storeName)}</p>
            <h1 style="margin: 6px 0 0; font-size: 22px; font-weight: 500;">Welcome to ${escapeHtml(storeName)}</h1>
          </div>
          <div style="padding: 24px; font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6;">
            <p>Dear ${escapeHtml(customerName)},</p>
            <p style="font-size: 15px; font-weight: 600; color: #24140E;">${escapeHtml(welcomeMessage)}</p>
            <p>Your account has been created successfully. You can now sign in with your registered credentials to explore our cakes and place orders.</p>
            <p style="margin-top: 20px;">
              <a href="${loginUrl}" style="display: inline-block; background: #24140E; color: #FFFFFF; text-decoration: none; padding: 10px 20px; border-radius: 999px; font-size: 12px; font-weight: bold;">
                Login to CAKESTATTVA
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
        subject,
        text: `Dear ${customerName},\n\n${welcomeMessage}\n\nSign in here: ${loginUrl}`,
        html,
      }),
    });

    return jsonResponse(req, {
      ok: true,
      email: emailRes.ok ? 'sent' : `failed_${emailRes.status}`,
    });
  } catch (err) {
    return jsonResponse(req, { error: String(err) }, 500);
  }
});
