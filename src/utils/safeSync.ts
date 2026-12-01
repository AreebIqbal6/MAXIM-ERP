import { idbGet, idbSet } from './idbStorage';
import { isCloudSyncConfigured, supabase } from '../lib/supabase';

export interface OfflineSyncMutation {
  id: string;
  kind: 'INVOICE' | 'STOCK_INTAKE' | 'TRANSFER_GODAM' | 'PAYMENT' | 'EXPENSE' | 'SHIFT_CLOSE';
  summary: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

const SYNC_QUEUE_KEY = 'maxim_offline_sync_queue_v1';

export async function getPendingSyncQueue(): Promise<OfflineSyncMutation[]> {
  return idbGet<OfflineSyncMutation[]>(SYNC_QUEUE_KEY, []);
}

export async function enqueueSyncMutation(
  kind: OfflineSyncMutation['kind'],
  summary: string,
  payload: Record<string, unknown>
): Promise<number> {
  const queue = await getPendingSyncQueue();
  const next: OfflineSyncMutation[] = [
    ...queue,
    {
      id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind,
      summary,
      payload,
      createdAt: new Date().toISOString(),
    },
  ];
  await idbSet(SYNC_QUEUE_KEY, next);
  return next.length;
}

export async function clearSyncQueue(): Promise<void> {
  await idbSet<OfflineSyncMutation[]>(SYNC_QUEUE_KEY, []);
}

export async function flushSyncQueue(): Promise<{
  flushed: number;
  remaining: number;
  status: 'synced' | 'offline' | 'local-only';
}> {
  const queue = await getPendingSyncQueue();
  if (queue.length === 0) {
    return { flushed: 0, remaining: 0, status: isCloudSyncConfigured ? 'synced' : 'local-only' };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { flushed: 0, remaining: queue.length, status: 'offline' };
  }
  if (!isCloudSyncConfigured || !supabase) {
    return { flushed: 0, remaining: queue.length, status: 'local-only' };
  }

  let flushed = 0;
  const remaining: OfflineSyncMutation[] = [];

  for (const item of queue) {
    try {
      if (item.kind === 'TRANSFER_GODAM') {
        const { error } = await supabase.rpc('transfer_godam_atomic', item.payload);
        if (error) throw error;
      } else if (item.kind === 'STOCK_INTAKE') {
        const { error } = await supabase.rpc('record_intake_atomic', item.payload);
        if (error) throw error;
      }
      flushed++;
    } catch {
      remaining.push(item);
    }
  }

  await idbSet(SYNC_QUEUE_KEY, remaining);
  return { flushed, remaining: remaining.length, status: 'synced' };
}
