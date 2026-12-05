// Supabase Edge Function: create-staff-user
// Allows active super_admin or store_manager users to create new staff accounts
// via Supabase Service Role without interrupting their active admin session.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const ALLOWED_STAFF_ROLES = new Set([
  'super_admin',
  'store_manager',
  'product_manager',
  'order_manager',
  'delivery_staff',
  'accountant',
]);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // 1. Verify caller identity and staff authority
    const {
      data: { user: caller },
      error: callerErr,
    } = await supabaseAdmin.auth.getUser(jwt);

    if (callerErr || !caller) {
      return new Response(JSON.stringify({ error: 'Invalid or expired caller session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: callerProfile, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select('role, is_active')
      .eq('id', caller.id)
      .single();

    if (
      profErr ||
      !callerProfile ||
      !callerProfile.is_active ||
      !['super_admin', 'store_manager'].includes(String(callerProfile.role))
    ) {
      return new Response(
        JSON.stringify({ error: 'Forbidden: Only active super_admin or store_manager can provision staff.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // 2. Parse & validate request body
    const body = (await req.json()) as {
      fullName?: string;
      email?: string;
      phone?: string;
      password?: string;
      role?: string;
      permissionOverrides?: Record<string, boolean>;
    };

    const fullName = (body.fullName || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const phone = (body.phone || '').trim() || null;
    const password = body.password || '';
    const role = (body.role || '').trim();

    if (!fullName || !email || password.length < 6 || !ALLOWED_STAFF_ROLES.has(role)) {
      return new Response(
        JSON.stringify({
          error: 'Valid fullName, email, password (min 6 chars), and staff role are required.',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (role === 'super_admin' && callerProfile.role !== 'super_admin') {
      return new Response(
        JSON.stringify({ error: 'Only super_admin can provision another super_admin account.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // 3. Create Supabase Auth user without altering caller's browser session
    const { data: createdAuth, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, phone },
    });

    if (createErr || !createdAuth.user) {
      return new Response(
        JSON.stringify({ error: createErr?.message || 'Unable to create auth user.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const newUid = createdAuth.user.id;

    // 4. Upsert profile role & status
    const { error: upsertErr } = await supabaseAdmin.from('profiles').upsert({
      id: newUid,
      full_name: fullName,
      email,
      phone,
      role,
      is_active: true,
    });

    if (upsertErr) {
      return new Response(JSON.stringify({ error: upsertErr.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 5. Seed any explicit per-staff permission overrides
    if (body.permissionOverrides && typeof body.permissionOverrides === 'object') {
      const rows = Object.entries(body.permissionOverrides).map(([permissionKey, isAllowed]) => ({
        user_id: newUid,
        role,
        permission_key: permissionKey,
        can_read: Boolean(isAllowed),
        can_write: Boolean(isAllowed),
        can_delete: false,
        is_allowed: Boolean(isAllowed),
      }));
      if (rows.length > 0) {
        await supabaseAdmin.from('staff_permissions').upsert(rows);
      }
    }

    // 6. Log immutable audit entry
    await supabaseAdmin.from('activity_logs').insert({
      actor_id: caller.id,
      actor_role: callerProfile.role,
      action: 'STAFF_CREATED',
      entity_type: 'profile',
      entity_id: newUid,
      new_data: { full_name: fullName, email, role },
    });

    return new Response(
      JSON.stringify({
        userId: newUid,
        email,
        fullName,
        phone,
        role,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
