import type { OperatorRole } from '../schemas/erpSchemas';

const CHANNEL_NAME = 'maxim_erp_security_channel_v1';

export type SecurityBroadcastMessage =
  | { type: 'ROLE_CHANGED'; role: OperatorRole; deviceName: string; ts: number }
  | { type: 'SESSION_REVOKED'; reason: string; ts: number }
  | { type: 'STATE_MUTATED'; deviceName: string; ts: number };

let channel: BroadcastChannel | null = null;
try {
  if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    channel = new BroadcastChannel(CHANNEL_NAME);
  }
} catch {
  // BroadcastChannel unavailable in restricted contexts
}

export function broadcastSecurityEvent(msg: SecurityBroadcastMessage): void {
  try {
    channel?.postMessage(msg);
  } catch {
    // ignore channel closure
  }
}

export function subscribeCrossTabSecurity(
  handlers: {
    onRoleChanged?: (role: OperatorRole, deviceName: string) => void;
    onSessionRevoked?: (reason: string) => void;
    onRemoteStateMutation?: (deviceName: string) => void;
  }
): () => void {
  const onMsg = (ev: MessageEvent<SecurityBroadcastMessage>) => {
    const data = ev.data;
    if (!data) return;
    if (data.type === 'ROLE_CHANGED') handlers.onRoleChanged?.(data.role, data.deviceName);
    else if (data.type === 'SESSION_REVOKED') handlers.onSessionRevoked?.(data.reason);
    else if (data.type === 'STATE_MUTATED') handlers.onRemoteStateMutation?.(data.deviceName);
  };

  channel?.addEventListener('message', onMsg);
  return () => {
    channel?.removeEventListener('message', onMsg);
  };
}
