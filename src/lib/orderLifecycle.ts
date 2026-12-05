import { supabase } from '@/lib/supabase';

/** 5 minutes per status transition => 5 steps from confirmed to delivered = 25 min total (within 20–30 min). */
export const ORDER_STAGE_DURATION_MS = 5 * 60 * 1000;

export const ORDER_PIPELINE_DB = [
  'pending_design_review',
  'confirmed',
  'baking',
  'decorating',
  'ready_for_dispatch',
  'out_for_delivery',
  'delivered',
] as const;

export type PipelineDbStatus = (typeof ORDER_PIPELINE_DB)[number];

const STAGE_LABELS: Record<PipelineDbStatus, string> = {
  pending_design_review: 'Design Review',
  confirmed: 'Confirmed',
  baking: 'Baking',
  decorating: 'Decorating',
  ready_for_dispatch: 'Ready to Dispatch',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
};

export interface StageProgressionResult {
  nextStatus: string;
  changed: boolean;
  stepsElapsed: number;
  remainingMs: number;
  nextStageLabel: string | null;
  estimatedCompletionMs: number;
}

export function normalizeDbOrderStatus(raw: string): string {
  return raw === 'ready' ? 'ready_for_dispatch' : raw;
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

/**
 * Pure progression calculator: advances active non-terminal orders by 1 stage per 5 minutes
 * elapsed since anchor timestamp (`updated_at` or `created_at`).
 */
export function computeAutoAdvancedStage(
  currentStatus: string,
  anchorTimestampIso: string,
  nowMs = Date.now(),
): StageProgressionResult {
  const normalized = normalizeDbOrderStatus(currentStatus);
  const idx = ORDER_PIPELINE_DB.indexOf(normalized as PipelineDbStatus);

  if (idx === -1 || normalized === 'delivered') {
    return {
      nextStatus: normalized,
      changed: false,
      stepsElapsed: 0,
      remainingMs: 0,
      nextStageLabel: null,
      estimatedCompletionMs: 0,
    };
  }

  const parsedAnchor = Date.parse(anchorTimestampIso);
  const anchorMs = Number.isFinite(parsedAnchor) ? parsedAnchor : nowMs;
  const elapsedMs = Math.max(0, nowMs - anchorMs);
  const stepsElapsed = Math.floor(elapsedMs / ORDER_STAGE_DURATION_MS);

  const lastIdx = ORDER_PIPELINE_DB.length - 1;
  const nextIdx = Math.min(lastIdx, idx + stepsElapsed);
  const nextStatus = ORDER_PIPELINE_DB[nextIdx]!;
  const changed = nextStatus !== normalized;

  if (nextIdx >= lastIdx) {
    return {
      nextStatus,
      changed,
      stepsElapsed,
      remainingMs: 0,
      nextStageLabel: null,
      estimatedCompletionMs: 0,
    };
  }

  const currentStageStartMs = anchorMs + stepsElapsed * ORDER_STAGE_DURATION_MS;
  const nextTransitionAtMs = currentStageStartMs + ORDER_STAGE_DURATION_MS;
  const remainingMs = Math.max(0, nextTransitionAtMs - nowMs);
  const stepsRemaining = lastIdx - nextIdx;
  const estimatedCompletionMs =
    remainingMs + Math.max(0, stepsRemaining - 1) * ORDER_STAGE_DURATION_MS;

  return {
    nextStatus,
    changed,
    stepsElapsed,
    remainingMs,
    nextStageLabel: STAGE_LABELS[ORDER_PIPELINE_DB[nextIdx + 1]!],
    estimatedCompletionMs,
  };
}

/**
 * Advances due demo/local orders in-place (works when Supabase is not configured).
 * Returns true if any order was updated.
 */
export function advanceDemoOrders<
  T extends {
    created_at: string;
    updated_at?: string;
    payment_method?: string;
    payment_status?: string;
    status?: string;
    order_status?: string;
  },
>(orders: T[], useReadyAlias = false, nowMs = Date.now()): boolean {
  let mutated = false;

  for (const order of orders) {
    const rawStatus = order.order_status ?? order.status ?? 'confirmed';
    const anchor = order.updated_at ?? order.created_at;
    const prog = computeAutoAdvancedStage(rawStatus, anchor, nowMs);

    if (prog.changed) {
      mutated = true;
      const mapped =
        useReadyAlias && prog.nextStatus === 'ready_for_dispatch'
          ? 'ready'
          : prog.nextStatus;
      if ('order_status' in order) {
        order.order_status = prog.nextStatus;
      }
      if ('status' in order) {
        order.status = mapped;
      }
      order.updated_at = new Date(
        (Date.parse(anchor) || nowMs) + prog.stepsElapsed * ORDER_STAGE_DURATION_MS,
      ).toISOString();

      if (prog.nextStatus === 'delivered' && order.payment_method === 'cod') {
        order.payment_status = useReadyAlias ? 'cod_collected' : 'paid';
      }
    }
  }

  return mutated;
}

/**
 * Calls Supabase `sync_auto_order_statuses()` RPC so active orders advance automatically
 * every 5 minutes even across page reloads. Fails open cleanly if the RPC is not installed yet.
 */
export async function syncLiveSupabaseOrderStatuses(): Promise<void> {
  try {
    await supabase.rpc('sync_auto_order_statuses');
  } catch {
    // Non-fatal if SQL migration has not yet been applied
  }
}
