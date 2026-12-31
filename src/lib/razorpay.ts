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

async function extractEdgeError(error: unknown, data: unknown): Promise<string> {
  if (data && typeof data === 'object' && 'error' in data && (data as { error?: unknown }).error) {
    return String((data as { error: unknown }).error);
  }
  if (error && typeof error === 'object' && 'context' in error) {
    const ctx = (error as { context?: unknown }).context;
    if (ctx instanceof Response) {
      if (ctx.status === 404) {
        return 'Razorpay backend Edge Function is not deployed on Supabase yet (HTTP 404). Run migration 006 and deploy the Razorpay Edge Functions.';
      }
      try {
        const body = (await ctx.clone().json()) as { error?: unknown; message?: unknown };
        if (body?.error) return String(body.error);
        if (body?.message) return String(body.message);
      } catch {
        // Fallback to error.message below
      }
    }
  }
  if (error instanceof Error) return error.message;
  return 'Edge Function request failed.';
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

  if (error || !data || (typeof data === 'object' && 'error' in data)) {
    throw new Error(await extractEdgeError(error, data));
  }
  return data as {
    razorpayOrderId: string;
    amountPaise: number;
    currency: string;
    keyId: string;
  };
}

export async function verifyServerRazorpayPayment(input: {
  orderId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<{
  verified: boolean;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  invoiceNumber: string | null;
}> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured for payment verification.');
  }

  const { data, error } = await supabase.functions.invoke('verify-razorpay-payment', {
    body: input,
  });

  if (error || !data || (typeof data === 'object' && 'error' in data)) {
    throw new Error(await extractEdgeError(error, data));
  }
  return data as {
    verified: boolean;
    orderNumber: string;
    orderStatus: string;
    paymentStatus: string;
    invoiceNumber: string | null;
  };
}

export async function generateServerGstInvoice(orderId: string): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase.functions.invoke('generate-gst-invoice', {
    body: { orderId },
  });
  if (error || !data || typeof data !== 'object') return null;
  const inv = (data as { invoice?: { invoice_number?: string } }).invoice;
  return inv?.invoice_number ?? null;
}

export async function sendOrderNotificationEmail(
  orderId: string,
  eventType:
    | 'order_placed'
    | 'payment_confirmed'
    | 'payment_failed'
    | 'order_confirmed'
    | 'design_approved'
    | 'design_rejected'
    | 'out_for_delivery'
    | 'delivered'
    | 'order_cancelled'
    | 'refund_processed',
): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    await supabase.functions.invoke('send-order-notification', {
      body: { orderId, eventType },
    });
  } catch {
    // Non-blocking notification helper
  }
}

export async function processServerRazorpayRefund(input: {
  orderId: string;
  amountInr?: number;
  reason?: string;
}): Promise<{
  refundId: string;
  refundedAmount: number;
  paymentStatus: string;
  isFullRefund: boolean;
}> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured for live refunds.');
  }

  const { data, error } = await supabase.functions.invoke('process-razorpay-refund', {
    body: input,
  });

  if (error || !data || (typeof data === 'object' && 'error' in data)) {
    throw new Error(await extractEdgeError(error, data));
  }

  return data as {
    refundId: string;
    refundedAmount: number;
    paymentStatus: string;
    isFullRefund: boolean;
  };
}

export function getPublicRazorpayKey(): string | undefined {
  const key = import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined;
  if (!key || key.includes('xxxxxxxx') || key.trim() === '') return undefined;
  return key.trim();
}
