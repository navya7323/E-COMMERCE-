import { isSupabaseConfigured, supabase } from '@/lib/supabase';

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => {
      open: () => void;
      on: (event: string, cb: (resp: unknown) => void) => void;
    };
  }
}

export interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: { color?: string };
  handler: (response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function createServerRazorpayOrder(orderId: string): Promise<{
  razorpayOrderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
}> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured for live Edge Function calls.');
  }

  const { data, error } = await supabase.functions.invoke('create-razorpay-order', {
    body: { orderId },
  });

  if (error) throw new Error(error.message);
  return data as {
    razorpayOrderId: string;
    amountPaise: number;
    currency: string;
    keyId: string;
  };
}

export function getPublicRazorpayKey(): string | undefined {
  const key = import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined;
  if (!key || key.includes('xxxxxxxx')) return undefined;
  return key;
}
