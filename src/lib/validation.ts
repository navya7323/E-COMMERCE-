export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too Short' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  checks: {
    minLength: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  };
  isValid: boolean;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,24}$/;
const INDIA_MOBILE_REGEX = /^\d{10}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function isValidUsername(username: string): boolean {
  return USERNAME_REGEX.test(username.trim());
}

export function normalizeIndianMobile(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 10);
}

export function isValidIndianMobile(mobile: string): boolean {
  return INDIA_MOBILE_REGEX.test(mobile.trim());
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  const passedCount = Object.values(checks).filter(Boolean).length;
  const isValid = Object.values(checks).every(Boolean);

  if (!checks.minLength) {
    return {
      score: password.length > 0 ? 1 : 0,
      label: password.length > 0 ? 'Too Short' : 'Too Short',
      checks,
      isValid: false,
    };
  }

  if (passedCount <= 2) {
    return { score: 1, label: 'Weak', checks, isValid: false };
  }
  if (passedCount === 3) {
    return { score: 2, label: 'Fair', checks, isValid: false };
  }
  if (passedCount === 4) {
    return { score: 3, label: 'Good', checks, isValid: false };
  }
  return { score: 4, label: 'Strong', checks, isValid };
}

export function sanitizeRedirectPath(rawRedirect: string | null | undefined, fallback = '/'): string {
  if (!rawRedirect) return fallback;
  const trimmed = rawRedirect.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return fallback;
  // Never redirect customers directly into admin or staff portals after customer login
  if (trimmed.startsWith('/admin') || trimmed.startsWith('/staff')) return fallback;
  return trimmed;
}
