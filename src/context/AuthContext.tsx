import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  resolveEffectivePermissions,
  type StaffPermissionKey,
} from '@/lib/staffPermissions';
import type { Profile, StaffRole } from '@/types/database';

export type UserRole = StaffRole | 'customer';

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
  signUpWithEmail: (
    email: string,
    password: string,
    fullName: string,
    phone?: string,
  ) => Promise<{ error: string | null; needsEmailConfirmation?: boolean }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  enterDemoRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const STAFF_ROLES: StaffRole[] = [
  'super_admin',
  'store_manager',
  'product_manager',
  'order_manager',
  'delivery_staff',
  'accountant',
];

function isStaffRole(role: string | null | undefined): role is StaffRole {
  return Boolean(role && STAFF_ROLES.includes(role as StaffRole));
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
    return saved || 'super_admin';
  });

  async function fetchUserProfile(activeSession: Session | null) {
    setSession(activeSession);
    setUser(activeSession?.user ?? null);
    setProfileError(null);

    if (!activeSession?.user) {
      setProfile(null);
      setUserRole(null);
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
      setProfileError('This account is marked inactive (is_active = false).');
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
            row.is_allowed !== undefined ? Boolean(row.is_allowed) : Boolean(row.can_read || row.can_write);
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
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  }

  async function signUpWithEmail(email: string, password: string, fullName: string, phone?: string) {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase is not configured. Using local preview mode.' };
    }
    const { data, error } = await supabase.auth.signUp({
      email,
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

  async function signInWithGoogle() {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase is not configured.' };
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.href },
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
        signUpWithEmail,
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
