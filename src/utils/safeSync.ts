import { idbGet, idbSet } from './idbStorage';
import { fetchApiHealth, postErpMutation } from '../lib/apiClient';

export interface OfflineSyncMutation {
  id: string;
  kind: 'INVOICE' | 'STOCK_INTAKE' | 'TRANSFER_GODAM' | 'PAYMENT' | 'EXPENSE' | 'SHIFT_CLOSE';
  summary: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

const SYNC_QUEUE_KEY = 'maxim_offline_sync_queue_v1';

// Active promise mutex prevents concurrent timer + wake/online sync flushes from overlapping
let activeFlushPromise: Promise<{
  flushed: number;
  remaining: number;
  status: 'synced' | 'offline' | 'local-only';
}> | null = null;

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

const KIND_ENDPOINT_MAP: Partial<
  Record<
    OfflineSyncMutation['kind'],
    '/api/erp/invoices' | '/api/erp/intake' | '/api/erp/transfer' | '/api/erp/payments' | '/api/erp/expenses'
  >
> = {
  INVOICE: '/api/erp/invoices',
  STOCK_INTAKE: '/api/erp/intake',
  TRANSFER_GODAM: '/api/erp/transfer',
  PAYMENT: '/api/erp/payments',
  EXPENSE: '/api/erp/expenses',
};

async function performFlush(): Promise<{
  flushed: number;
  remaining: number;
  status: 'synced' | 'offline' | 'local-only';
}> {
  const queue = await getPendingSyncQueue();
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { flushed: 0, remaining: queue.length, status: 'offline' };
  }

  const health = await fetchApiHealth();
  if (health.mode !== 'neon-postgres') {
    return { flushed: 0, remaining: queue.length, status: 'local-only' };
  }
  if (queue.length === 0) {
    return { flushed: 0, remaining: 0, status: 'synced' };
  }

  let flushed = 0;
  const remaining: OfflineSyncMutation[] = [];

  for (const item of queue) {
    const endpoint = KIND_ENDPOINT_MAP[item.kind];
    if (!endpoint) {
      flushed++;
      continue;
    }
    try {
      const res = await postErpMutation(endpoint, item.payload, item.id);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      flushed++;
    } catch {
      remaining.push(item);
    }
  }

  await idbSet(SYNC_QUEUE_KEY, remaining);
  return { flushed, remaining: remaining.length, status: 'synced' };
}

export async function flushSyncQueue(): Promise<{
  flushed: number;
  remaining: number;
  status: 'synced' | 'offline' | 'local-only';
}> {
  if (activeFlushPromise) return activeFlushPromise;
  activeFlushPromise = performFlush().finally(() => {
    activeFlushPromise = null;
  });
  return activeFlushPromise;
}
