import pkg from '../../package.json';
import { isCloudSyncConfigured, supabase } from '../lib/supabase';

export const CURRENT_APP_VERSION = pkg.version;

export function compareVersions(vA: string, vB: string): number {
  if (!vA || !vB) return 0;
  const cleanA = vA.replace(/^[vV]/, '').trim();
  const cleanB = vB.replace(/^[vV]/, '').trim();
  if (cleanA === cleanB) return 0;

  const partsA = cleanA.split(/[-.+]/).map((p) => parseInt(p, 10) || 0);
  const partsB = cleanB.split(/[-.+]/).map((p) => parseInt(p, 10) || 0);
  const maxLen = Math.max(partsA.length, partsB.length);

  for (let i = 0; i < maxLen; i++) {
    const numA = partsA[i] ?? 0;
    const numB = partsB[i] ?? 0;
    if (numA < numB) return -1;
    if (numA > numB) return 1;
  }
  return 0;
}

export function isVersionOutdated(
  clientVersion = CURRENT_APP_VERSION,
  minRequiredVersion?: string
): boolean {
  if (!minRequiredVersion) return false;
  return compareVersions(clientVersion, minRequiredVersion) < 0;
}

export async function fetchRemoteVersionInfo(): Promise<{
  latestVersion: string;
  minRequiredVersion: string;
}> {
  let highestRequired = CURRENT_APP_VERSION;
  let highestLatest = CURRENT_APP_VERSION;

  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' },
    });
    if (res.ok) {
      const data = (await res.json()) as { version?: string; minRequiredVersion?: string };
      if (data.version && compareVersions(data.version, highestLatest) > 0) {
        highestLatest = data.version;
      }
      if (data.minRequiredVersion && compareVersions(data.minRequiredVersion, highestRequired) > 0) {
        highestRequired = data.minRequiredVersion;
      }
    }
  } catch {
    // offline or transient failure
  }

  if (isCloudSyncConfigured && supabase) {
    try {
      const { data: rows } = await supabase
        .from('settings')
        .select('key, value')
        .in('key', ['min_required_version', 'app_latest_version']);
      if (rows) {
        for (const row of rows as { key: string; value?: string }[]) {
          if (row.key === 'min_required_version' && row.value && compareVersions(row.value, highestRequired) > 0) {
            highestRequired = row.value;
          }
          if (row.key === 'app_latest_version' && row.value && compareVersions(row.value, highestLatest) > 0) {
            highestLatest = row.value;
          }
        }
      }
    } catch {
      // settings table optional
    }
  }

  return {
    latestVersion: highestLatest,
    minRequiredVersion: highestRequired,
  };
}
