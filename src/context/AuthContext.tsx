import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { buildCanonicalAppUrl } from '@/lib/appUrl';
import {
  resolveEffectivePermissions,
  type StaffPermissionKey,
} from '@/lib/staffPermissions';
import {
  evaluatePasswordStrength,
  isValidEmail,
  isValidIndianMobile,
  isValidUsername,
  normalizeIndianMobile,
} from '@/lib/validation';
import type { Profile, StaffRole } from '@/types/database';

export type UserRole = StaffRole | 'customer';

export interface CustomerSignUpInput {
  fullName: string;
  username: string;
  email: string;
  phone: string;
  password: string;
  address?: string;
}

export interface ServerAdminCheckResult {
  authorized: boolean;
  role: string | null;
  is_active: boolean;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  userRole: UserRole | null;
  staffRole: StaffRole | null;
  activePermissions: StaffPermissionKey[];
  hasPermission: (key: StaffPermissionKey) => boolean;
  profileError: string | null;
  isLoading: boolean;
  isDemoMode: boolean;
  demoRole: UserRole | null;
  signInWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  signInWithIdentifier: (
    identifier: string,
    password: string,
    rememberMe?: boolean,
  ) => Promise<{ error: string | null; role?: UserRole | null }>;
  signUpWithEmail: (
    email: string,
    password: string,
    fullName: string,
    phone?: string,
  ) => Promise<{ error: string | null; needsEmailConfirmation?: boolean }>;
  signUpCustomer: (
    input: CustomerSignUpInput,
  ) => Promise<{ error: string | null; needsEmailConfirmation?: boolean }>;
  checkUsernameAvailable: (username: string) => Promise<boolean>;
  sendPasswordReset: (email: string, redirectPath?: string) => Promise<{ error: string | null }>;
  verifyServerAdminAccess: () => Promise<ServerAdminCheckResult>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  enterDemoRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const REMEMBER_IDENTIFIER_KEY = 'caketattva-remember-identifier';

const STAFF_ROLES: StaffRole[] = [
  'super_admin',
  'store_manager',
  'product_manager',
  'order_manager',
  'delivery_staff',
  'accountant',
];

const ADMIN_CONSOLE_ROLES: StaffRole[] = [
  'super_admin',
  'store_manager',
  'product_manager',
  'order_manager',
  'accountant',
];

export function isStaffRole(role: string | null | undefined): role is StaffRole {
  return Boolean(role && STAFF_ROLES.includes(role as StaffRole));
}

export function isAdminConsoleRole(role: string | null | undefined): role is StaffRole {
  return Boolean(role && ADMIN_CONSOLE_ROLES.includes(role as StaffRole));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [permissionOverrides, setPermissionOverrides] = useState<
    Partial<Record<StaffPermissionKey, boolean>>
  >({});
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const [demoRole, setDemoRole] = useState<UserRole | null>(() => {
    if (isSupabaseConfigured) return null;
    const saved = localStorage.getItem('caketattva-demo-role') as UserRole | null;
    return saved || null;
  });

  async function fetchUserProfile(activeSession: Session | null) {
    setSession(activeSession);
    setUser(activeSession?.user ?? null);
    setProfileError(null);

    if (!activeSession?.user) {
      setProfile(null);
      setUserRole(null);
      setPermissionOverrides({});
      setIsLoading(false);
      return;
    }

    const uid = activeSession.user.id;
    const { data: profileData, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    if (error) {
      setProfile(null);
      setUserRole(null);
      setProfileError(`Profile lookup error: ${error.message}`);
      setIsLoading(false);
      return;
    }

    if (!profileData) {
      setProfile(null);
      setUserRole('customer');
      setProfileError('No row found in public.profiles for this user ID.');
      setIsLoading(false);
      return;
    }

    const prof = profileData as Profile & { role?: UserRole; is_active?: boolean };
    setProfile(prof);

    if (prof.is_active === false) {
      setUserRole(null);
      setPermissionOverrides({});
      setProfileError('This account is currently suspended or inactive.');
    } else {
      const resolvedRole = (prof.role as UserRole | undefined) ?? 'customer';
      setUserRole(resolvedRole);
      if (isStaffRole(resolvedRole)) {
        const { data: permRows } = await supabase
          .from('staff_permissions')
          .select('permission_key, is_allowed, can_read, can_write')
          .eq('user_id', uid);
        const ov: Partial<Record<StaffPermissionKey, boolean>> = {};
        for (const row of (permRows ?? []) as Array<Record<string, unknown>>) {
          const k = String(row.permission_key) as StaffPermissionKey;
          const allowed =
            row.is_allowed !== undefined
              ? Boolean(row.is_allowed)
              : Boolean(row.can_read || row.can_write);
          ov[k] = allowed;
        }
        setPermissionOverrides(ov);
      } else {
        setPermissionOverrides({});
      }
    }
    setIsLoading(false);
  }

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) fetchUserProfile(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) fetchUserProfile(nextSession);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function refreshProfile() {
    if (!isSupabaseConfigured) return;
    const { data } = await supabase.auth.getSession();
    await fetchUserProfile(data.session);
  }

  async function signInWithEmail(email: string, password: string) {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase is not configured. Using local preview mode.' };
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      return { error: 'Please enter a valid email address.' };
    }
    if (!password) {
      return { error: 'Password cannot be empty.' };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    return { error: error?.message ?? null };
  }

  async function signInWithIdentifier(
    identifier: string,
    password: string,
    rememberMe = true,
  ): Promise<{ error: string | null; role?: UserRole | null }> {
    const cleanId = identifier.trim();
    if (!cleanId) {
      return { error: 'Email address or username is required.' };
    }
    if (!password) {
      return { error: 'Password cannot be empty.' };
    }

    if (!isSupabaseConfigured) {
      if (rememberMe) {
        localStorage.setItem(REMEMBER_IDENTIFIER_KEY, cleanId);
      } else {
        localStorage.removeItem(REMEMBER_IDENTIFIER_KEY);
      }
      localStorage.setItem('caketattva-demo-role', 'customer');
      setDemoRole('customer');
      return { error: null, role: 'customer' };
    }

    let resolvedEmail = cleanId.toLowerCase();
    if (!cleanId.includes('@')) {
      if (!isValidUsername(cleanId)) {
        return { error: 'Enter a valid email address or username.' };
      }
      const { data: rpcEmail, error: rpcErr } = await supabase.rpc('resolve_login_email', {
        p_identifier: cleanId,
      });
      if (rpcErr || !rpcEmail) {
        return { error: 'Invalid username or password.' };
      }
      resolvedEmail = String(rpcEmail).trim().toLowerCase();
    } else if (!isValidEmail(resolvedEmail)) {
      return { error: 'Please enter a valid email address.' };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: resolvedEmail,
      password,
    });

    if (error || !data.user) {
      return { error: 'Invalid login credentials. Please check your email/username and password.' };
    }

    const { data: profData } = await supabase
      .from('profiles')
      .select('role, is_active')
      .eq('id', data.user.id)
      .maybeSingle();

    const prof = profData as { role?: UserRole; is_active?: boolean } | null;
    if (prof && prof.is_active === false) {
      await supabase.auth.signOut();
      return { error: 'Your account has been suspended. Please contact CAKETATTVA support.' };
    }

    if (rememberMe) {
      localStorage.setItem(REMEMBER_IDENTIFIER_KEY, cleanId);
    } else {
      localStorage.removeItem(REMEMBER_IDENTIFIER_KEY);
    }

    return { error: null, role: prof?.role ?? 'customer' };
  }

  async function checkUsernameAvailable(username: string): Promise<boolean> {
    const clean = username.trim().toLowerCase();
    if (!isValidUsername(clean)) return false;
    if (!isSupabaseConfigured) return true;
    const { data, error } = await supabase.rpc('is_username_available', {
      p_username: clean,
    });
    if (error) {
      // Fallback gracefully if migration 005 hasn't been executed yet
      return true;
    }
    return Boolean(data);
  }

  async function signUpCustomer(
    input: CustomerSignUpInput,
  ): Promise<{ error: string | null; needsEmailConfirmation?: boolean }> {
    const cleanName = input.fullName.trim();
    const cleanUsername = input.username.trim().toLowerCase();
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanPhone = normalizeIndianMobile(input.phone);
    const cleanAddress = input.address?.trim() || '';

    if (cleanName.length < 2) {
      return { error: 'Full name must be at least 2 characters.' };
    }
    if (!isValidUsername(cleanUsername)) {
      return { error: 'Username must be 3–24 characters (letters, numbers, underscores only).' };
    }
    if (!isValidEmail(cleanEmail)) {
      return { error: 'Please enter a valid email address.' };
    }
    if (!isValidIndianMobile(cleanPhone)) {
      return { error: 'Mobile number must contain exactly 10 digits (India).' };
    }
    const pwStrength = evaluatePasswordStrength(input.password);
    if (!pwStrength.isValid) {
      return {
        error:
          'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
      };
    }

    if (!isSupabaseConfigured) {
      localStorage.setItem('caketattva-demo-role', 'customer');
      setDemoRole('customer');
      return { error: null, needsEmailConfirmation: false };
    }

    const available = await checkUsernameAvailable(cleanUsername);
    if (!available) {
      return { error: 'This username is already taken. Please choose another.' };
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: input.password,
      options: {
        emailRedirectTo: buildCanonicalAppUrl('/login'),
        data: {
          full_name: cleanName,
          username: cleanUsername,
          phone: cleanPhone,
          address: cleanAddress || null,
        },
      },
    });

    if (error) {
      if (error.message.toLowerCase().includes('already registered')) {
        return { error: 'An account with this email address already exists.' };
      }
      if (error.message.toLowerCase().includes('username') || error.message.toLowerCase().includes('duplicate')) {
        return { error: 'This username or email is already registered.' };
      }
      return { error: error.message };
    }

    // Supabase returns an empty identities array instead of error when email already exists & confirmation is enabled
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return { error: 'An account with this email address already exists.' };
    }

    if (data.session && data.user) {
      await supabase
        .from('profiles')
        .update({
          full_name: cleanName,
          username: cleanUsername,
          phone: cleanPhone,
          address: cleanAddress || null,
        })
        .eq('id', data.user.id);
    }

    try {
      await supabase.functions.invoke('send-welcome-email', {
        body: { email: cleanEmail, fullName: cleanName },
      });
    } catch {
      // Non-blocking welcome email dispatch
    }

    if (data.session) {
      await supabase.auth.signOut();
      setSession(null);
      setUser(null);
      setProfile(null);
      setUserRole(null);
      setPermissionOverrides({});
    }

    return { error: null, needsEmailConfirmation: !data.session };
  }

  async function signUpWithEmail(email: string, password: string, fullName: string, phone?: string) {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase is not configured. Using local preview mode.' };
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          phone: phone?.trim() || null,
        },
      },
    });
    if (error) return { error: error.message };
    return { error: null, needsEmailConfirmation: !data.session };
  }

  async function sendPasswordReset(email: string, redirectPath = '/reset-password') {
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      return { error: 'Please enter a valid email address.' };
    }
    if (!isSupabaseConfigured) {
      return { error: null };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: buildCanonicalAppUrl(redirectPath),
    });
    return { error: error?.message ?? null };
  }

  async function verifyServerAdminAccess(): Promise<ServerAdminCheckResult> {
    if (!isSupabaseConfigured) {
      const authorized = isAdminConsoleRole(demoRole);
      return { authorized, role: demoRole, is_active: Boolean(demoRole) };
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user?.id;
    if (!uid) {
      return { authorized: false, role: null, is_active: false };
    }

    const { data: rpcData, error: rpcError } = await supabase.rpc('verify_admin_access');
    if (!rpcError && rpcData && typeof rpcData === 'object') {
      const res = rpcData as { authorized?: boolean; role?: string | null; is_active?: boolean };
      return {
        authorized: Boolean(res.authorized),
        role: res.role ?? null,
        is_active: Boolean(res.is_active),
      };
    }

    // Fallback server-side DB query if verify_admin_access RPC is not yet applied
    const { data: profData, error: profErr } = await supabase
      .from('profiles')
      .select('role, is_active')
      .eq('id', uid)
      .maybeSingle();

    if (profErr || !profData) {
      return { authorized: false, role: null, is_active: false };
    }

    const role = (profData as { role?: string; is_active?: boolean }).role ?? null;
    const isActive = (profData as { is_active?: boolean }).is_active === true;
    return {
      authorized: isActive && isAdminConsoleRole(role),
      role,
      is_active: isActive,
    };
  }

  async function signInWithGoogle() {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase is not configured.' };
    }
    const currentPath =
      typeof window !== 'undefined'
        ? `${window.location.pathname}${window.location.search}`
        : '/';
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: buildCanonicalAppUrl(currentPath) },
    });
    return { error: error?.message ?? null };
  }

  async function updatePassword(newPassword: string) {
    if (!isSupabaseConfigured) {
      return { error: 'Password updates require a live Supabase connection.' };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    return { error: error?.message ?? null };
  }

  async function signOut() {
    if (!isSupabaseConfigured) {
      localStorage.removeItem('caketattva-demo-role');
      setDemoRole(null);
      return;
    }
    await supabase.auth.signOut();
    setProfile(null);
    setUserRole(null);
    setPermissionOverrides({});
  }

  function enterDemoRole(role: UserRole) {
    if (isSupabaseConfigured) return;
    localStorage.setItem('caketattva-demo-role', role);
    setDemoRole(role);
  }

  const effectiveUserRole = isSupabaseConfigured ? userRole : demoRole;
  const effectiveStaffRole = isStaffRole(effectiveUserRole) ? effectiveUserRole : null;
  const profileActive =
    (profile as (Profile & { is_active?: boolean }) | null)?.is_active !== false;
  const activePermissions = useMemo(
    () =>
      resolveEffectivePermissions(
        effectiveUserRole,
        isSupabaseConfigured ? profileActive : true,
        permissionOverrides,
      ),
    [effectiveUserRole, profileActive, permissionOverrides],
  );

  function hasPermission(key: StaffPermissionKey): boolean {
    return activePermissions.includes(key);
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        userRole: effectiveUserRole,
        staffRole: effectiveStaffRole,
        activePermissions,
        hasPermission,
        profileError,
        isLoading,
        isDemoMode: !isSupabaseConfigured,
        demoRole,
        signInWithEmail,
        signInWithIdentifier,
        signUpWithEmail,
        signUpCustomer,
        checkUsernameAvailable,
        sendPasswordReset,
        verifyServerAdminAccess,
        signInWithGoogle,
        updatePassword,
        signOut,
        refreshProfile,
        enterDemoRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
