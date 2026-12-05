import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '@/i18n/en';
import { kn } from '@/i18n/kn';
import { hi } from '@/i18n/hi';
import {
  ALL_PERMISSION_KEYS,
  resolveEffectivePermissions,
} from '@/lib/staffPermissions';

const ROOT = path.resolve(__dirname, '../..');

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      return collectKeys(v as Record<string, unknown>, full);
    }
    return [full];
  });
}

describe('Consolidated database_setup.sql & 6-Role RLS Audit', () => {
  const dbSql = fs.readFileSync(path.join(ROOT, 'database_setup.sql'), 'utf8');

  it('contains all 10 numbered sections and enables RLS on every created table', () => {
    for (let i = 1; i <= 10; i++) {
      expect(dbSql).toContain(`-- SECTION ${i}:`);
    }

    const createdTables = Array.from(
      dbSql.matchAll(/CREATE TABLE IF NOT EXISTS public\.([a-z_]+)/g),
    ).map((m) => m[1]!);

    expect(createdTables.length).toBeGreaterThanOrEqual(24);
    for (const table of createdTables) {
      expect(dbSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
    }
  });

  it('defines SECURITY DEFINER role helpers and all 7 user_role enum values', () => {
    const roles = [
      'customer',
      'super_admin',
      'store_manager',
      'product_manager',
      'order_manager',
      'delivery_staff',
      'accountant',
    ];
    for (const role of roles) {
      expect(dbSql).toContain(`'${role}'`);
    }
    expect(dbSql).toContain('public.current_user_role()');
    expect(dbSql).toContain('public.is_admin_or_staff()');
    expect(dbSql).toContain('SECURITY DEFINER');
  });

  it('creates all 4 storage buckets and leaves legal IDs uninvented (NULL) in business_settings', () => {
    for (const bucket of ['product-media', 'banners', 'custom-cake-uploads', 'invoices']) {
      expect(dbSql).toContain(`'${bucket}'`);
    }
    expect(dbSql).toContain("'CAKETATTVA', 'THE CAKE EXPERIENCE', NULL, NULL, NULL");
  });
});

describe('Multilingual i18n & Accessibility Compliance', () => {
  it('maintains 100% key parity across EN, KN, and HI dictionaries', () => {
    const enKeys = collectKeys(en as unknown as Record<string, unknown>);
    const knKeys = collectKeys(kn as unknown as Record<string, unknown>);
    const hiKeys = collectKeys(hi as unknown as Record<string, unknown>);
    expect(knKeys).toEqual(enKeys);
    expect(hiKeys).toEqual(enKeys);
  });

  it('includes DESIGN.md tokens, Indic script-safe overrides, and prefers-reduced-motion in CSS', () => {
    const tokensCss = fs.readFileSync(path.join(ROOT, 'src/styles/tokens.css'), 'utf8');
    const indexCss = fs.readFileSync(path.join(ROOT, 'src/styles/index.css'), 'utf8');

    expect(tokensCss).toContain('#F4ECE4');
    expect(tokensCss).toContain('#24140E');
    expect(tokensCss).toContain('Noto Serif Kannada');
    expect(tokensCss).toContain('Noto Sans Devanagari');
    expect(indexCss).toContain("html[lang='kn']");
    expect(indexCss).toContain("html[lang='hi']");
    expect(indexCss).toContain('prefers-reduced-motion: reduce');
  });
});

describe('Phase 3 Staff Operations Migration & Permission Matrix', () => {
  it('defines staff_tasks, has_permission(), and all 12 standardized permission keys in 004_staff_operations.sql', () => {
    const migSql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/004_staff_operations.sql'), 'utf8');
    expect(migSql).toContain('CREATE TABLE IF NOT EXISTS public.staff_tasks');
    expect(migSql).toContain('CREATE OR REPLACE FUNCTION public.has_permission');
    expect(migSql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(migSql).toContain('assigned_delivery_staff_id = auth.uid()');
    for (const key of ALL_PERMISSION_KEYS) {
      expect(migSql).toContain(`'${key}'`);
    }
  });

  it('resolves role defaults, inactive lockout, super_admin bypass, and user overrides correctly', () => {
    expect(resolveEffectivePermissions('super_admin', true)).toEqual(ALL_PERMISSION_KEYS);
    expect(resolveEffectivePermissions('order_manager', false)).toEqual([]);
    expect(resolveEffectivePermissions('customer', true)).toEqual([]);

    const riderPerms = resolveEffectivePermissions('delivery_staff', true);
    expect(riderPerms).toEqual(['deliveries.view_assigned', 'deliveries.update_status']);

    const overriddenRider = resolveEffectivePermissions('delivery_staff', true, {
      'orders.view': true,
      'deliveries.update_status': false,
    });
    expect(overriddenRider).toContain('orders.view');
    expect(overriddenRider).not.toContain('deliveries.update_status');
  });
});
