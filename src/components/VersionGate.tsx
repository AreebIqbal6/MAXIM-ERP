import React, { useCallback, useEffect, useState } from 'react';
import { ArrowsClockwise } from '@phosphor-icons/react';
import pkg from '../../package.json';

const APP_VERSION = pkg.version;

/**
 * Checks /version.json (served with no-cache) on app start and when a phone wakes up.
 * Prompts the user with a non-intrusive refresh pill if a newer deployment is live.
 */
export const VersionGate: React.FC = () => {
  const [newVersion, setNewVersion] = useState<string | null>(null);

  const checkRemoteVersion = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    try {
      const res = await fetch(`/version.json?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!res.ok) return;
      const data = (await res.json()) as { version?: string };
      if (data.version && data.version !== APP_VERSION) {
        setNewVersion(data.version);
      }
    } catch {
      // ignore offline or transient network error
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

  if (!newVersion) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 z-50 no-print">
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--brand-navy)] text-white text-[12px] font-semibold shadow-[var(--shadow-dock)] border border-white/15 cursor-pointer btn-press"
      >
        <ArrowsClockwise size={14} weight="bold" />
        <span>Maxim ERP v{newVersion} Ready — Tap to Update</span>
      </button>
    </div>
  );
};
