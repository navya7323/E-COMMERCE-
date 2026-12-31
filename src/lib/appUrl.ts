/**
 * Canonical public application URL helper.
 * Uses VITE_APP_URL as the single source of truth, falling back to local dev origin
 * only when running in Vite dev mode, or window.location.origin in the browser.
 */
export function getCanonicalAppUrl(): string {
  const configured = import.meta.env.VITE_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  if (import.meta.env.DEV) {
    return 'http://localhost:5173';
  }
  return 'https://cakestattva.vercel.app';
}

export function buildCanonicalAppUrl(path = '/'): string {
  const base = getCanonicalAppUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}
