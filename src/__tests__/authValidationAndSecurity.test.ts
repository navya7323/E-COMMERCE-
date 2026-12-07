import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  evaluatePasswordStrength,
  isValidEmail,
  isValidIndianMobile,
  isValidUsername,
  normalizeIndianMobile,
  sanitizeRedirectPath,
} from '@/lib/validation';
import { MENU_PRODUCTS } from '@/data/menuCatalogData';
import { resolveProductPrimaryImage } from '@/lib/productMedia';

const ROOT = path.resolve(__dirname, '../..');

describe('Customer Auth & Input Validation', () => {
  it('validates email addresses and usernames accurately', () => {
    expect(isValidEmail('customer@caketattva.in')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(isValidEmail('user@domain')).toBe(false);

    expect(isValidUsername('aarav_rao')).toBe(true);
    expect(isValidUsername('ab')).toBe(false);
    expect(isValidUsername('bad user')).toBe(false);
  });

  it('enforces exact 10-digit Indian mobile numbers', () => {
    expect(isValidIndianMobile('9876543210')).toBe(true);
    expect(isValidIndianMobile('987654321')).toBe(false);
    expect(isValidIndianMobile('98765432101')).toBe(false);
    expect(normalizeIndianMobile('+91 98765-43210')).toBe('9198765432');
    expect(normalizeIndianMobile('98765abc43210')).toBe('9876543210');
  });

  it('enforces strong password rules and calculates strength', () => {
    const weak = evaluatePasswordStrength('pass');
    expect(weak.isValid).toBe(false);
    expect(weak.checks.minLength).toBe(false);

    const missingSymbol = evaluatePasswordStrength('CakeTattva1');
    expect(missingSymbol.isValid).toBe(false);
    expect(missingSymbol.checks.hasSpecial).toBe(false);

    const strong = evaluatePasswordStrength('CakeTattva@2026');
    expect(strong.isValid).toBe(true);
    expect(strong.score).toBe(4);
    expect(strong.label).toBe('Strong');
  });

  it('sanitizes redirect paths to prevent open redirects and customer->admin access', () => {
    expect(sanitizeRedirectPath('/checkout')).toBe('/checkout');
    expect(sanitizeRedirectPath('//evil.example')).toBe('/');
    expect(sanitizeRedirectPath('https://evil.example')).toBe('/');
    expect(sanitizeRedirectPath('/admin')).toBe('/');
    expect(sanitizeRedirectPath('/admin/orders')).toBe('/');
    expect(sanitizeRedirectPath('/staff')).toBe('/');
  });
});

describe('Auth, Server-Side Admin Verification & Enquiries SQL Migration', () => {
  it('defines username lookup, server-side verify_admin_access, and support_inquiries RLS in 005_auth_security_enquiries.sql', () => {
    const sql = fs.readFileSync(
      path.join(ROOT, 'supabase/migrations/005_auth_security_enquiries.sql'),
      'utf8',
    );
    expect(sql).toContain('CREATE OR REPLACE FUNCTION public.is_username_available');
    expect(sql).toContain('CREATE OR REPLACE FUNCTION public.resolve_login_email');
    expect(sql).toContain('CREATE OR REPLACE FUNCTION public.verify_admin_access');
    expect(sql).toContain("AND role = 'customer'");
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS public.support_inquiries');
    expect(sql).toContain('ALTER TABLE public.support_inquiries ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain("role = 'customer'");
  });

  it('assigns a unique, existing realistic .jpg flavor-matched primary image to every menu cake', () => {
    const resolved = MENU_PRODUCTS.map((p) => ({
      slug: p.slug,
      img: resolveProductPrimaryImage(p.slug, '/images/products/belgian-chocolate-truffle.jpg'),
    }));
    const uniqueImgs = new Set(resolved.map((r) => r.img));
    expect(uniqueImgs.size).toBe(MENU_PRODUCTS.length);
    for (const item of resolved) {
      expect(item.img).toMatch(/\.jpe?g$/i);
      const diskPath = path.join(ROOT, 'public', item.img!.replace(/^\//, ''));
      expect(fs.existsSync(diskPath)).toBe(true);
    }
  });
});
