const DEVICE_STORAGE_KEY = 'maxim_device_terminal_name';
const DEFAULT_DEVICE_NAME = 'Main Counter PC';

export function getRegisteredDeviceName(): string {
  try {
    const raw = localStorage.getItem(DEVICE_STORAGE_KEY);
    const cleaned = (raw ?? '').trim();
    return cleaned || DEFAULT_DEVICE_NAME;
  } catch {
    return DEFAULT_DEVICE_NAME;
  }
}

export function setRegisteredDeviceName(name: string): string {
  const sanitized = name.replace(/[^a-zA-Z0-9 ._\-/()]/g, '').trim().slice(0, 48);
  const finalName = sanitized || DEFAULT_DEVICE_NAME;
  try {
    localStorage.setItem(DEVICE_STORAGE_KEY, finalName);
  } catch {
    // ignore storage restriction
  }
  return finalName;
}

export interface ApiHealthStatus {
  ok: boolean;
  mode: 'neon-postgres' | 'standalone-local';
  timestamp: string;
}

export async function fetchApiHealth(): Promise<ApiHealthStatus> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    if (!res.ok) throw new Error('Health probe unavailable');
    return (await res.json()) as ApiHealthStatus;
  } catch {
    return {
      ok: true,
      mode: 'standalone-local',
      timestamp: new Date().toISOString(),
    };
  }
}

export async function postErpMutation(
  endpoint: '/api/erp/invoices' | '/api/erp/intake' | '/api/erp/transfer' | '/api/erp/payments' | '/api/erp/expenses',
  payload: Record<string, unknown>,
  idempotencyKey?: string
): Promise<{ ok: boolean; status: number }> {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Device-Name': getRegisteredDeviceName(),
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  return { ok: res.ok, status: res.status };
}
