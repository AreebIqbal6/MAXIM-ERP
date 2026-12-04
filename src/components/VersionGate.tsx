import React, { useCallback, useEffect, useState } from 'react';
import { ArrowsClockwise } from '@phosphor-icons/react';
import {
  CURRENT_APP_VERSION,
  fetchRemoteVersionInfo,
  isVersionOutdated,
} from '../utils/versionEnforcer';

/**
 * Monitors deployed /version.json and Supabase settings on app start & mobile wake.
 * Offers cache-busting reload whenever a newer release is published.
 */
export const VersionGate: React.FC = () => {
  const [newVersion, setNewVersion] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);

  const checkRemoteVersion = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const info = await fetchRemoteVersionInfo();
    if (
      isVersionOutdated(CURRENT_APP_VERSION, info.minRequiredVersion) ||
      info.latestVersion !== CURRENT_APP_VERSION
    ) {
      setNewVersion(info.latestVersion);
    }
  }, []);

  useEffect(() => {
    const initTimer = window.setTimeout(() => {
      void checkRemoteVersion();
    }, 3000);

    const onWake = () => {
      if (document.visibilityState === 'visible') {
        void checkRemoteVersion();
      }
    };

    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('focus', onWake);
    const interval = window.setInterval(() => void checkRemoteVersion(), 120_000);

    return () => {
      window.clearTimeout(initTimer);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('focus', onWake);
      window.clearInterval(interval);
    };
  }, [checkRemoteVersion]);

  const handleHardReload = useCallback(async () => {
    setReloading(true);
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const r of regs) {
          if (r.waiting) r.waiting.postMessage({ type: 'SKIP_WAITING' });
          await r.update().catch(() => {});
        }
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // ignore SW/Cache cleanup error
    }
    const url = new URL(window.location.href);
    url.searchParams.set('erp_v', Date.now().toString());
    window.location.href = url.toString();
  }, []);

  if (!newVersion) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 z-50 no-print">
      <button
        type="button"
        onClick={handleHardReload}
        disabled={reloading}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--brand-navy)] text-white text-[12px] font-semibold shadow-[var(--shadow-dock)] border border-white/15 cursor-pointer btn-press disabled:opacity-70"
      >
        <ArrowsClockwise size={14} weight="bold" className={reloading ? 'animate-spin' : ''} />
        <span>
          {reloading
            ? 'Updating workspace...'
            : `Umair Autos ERP v${newVersion} Ready — Tap to Update`}
        </span>
      </button>
    </div>
  );
};
