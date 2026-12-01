import React, { useEffect, useState } from 'react';
import {
  ArrowCounterClockwise,
  CloudCheck,
  ShieldCheck,
  SlidersHorizontal,
} from '@phosphor-icons/react';
import { OPERATOR_ROLES, OperatorRole } from '../schemas/erpSchemas';
import { useErpStore } from '../store/useErpStore';
import { isCloudSyncConfigured } from '../lib/supabase';
import { clearSyncQueue } from '../utils/safeSync';

export const SetupOpeningView: React.FC<{ onShowToast: (msg: string) => void }> = ({
  onShowToast,
}) => {
  const {
    openingCash,
    openingBank,
    openingPayable,
    startDate,
    operatorRole,
    pendingSyncCount,
    setOperatorRole,
    refreshSyncCount,
    runSyncFlush,
    updateOpeningBalances,
    resetDemoData,
  } = useErpStore();

  const [cash, setCash] = useState(String(openingCash));
  const [bank, setBank] = useState(String(openingBank));
  const [payable, setPayable] = useState(String(openingPayable));
  const [date, setDate] = useState(startDate);

  useEffect(() => {
    void refreshSyncCount();
  }, [refreshSyncCount]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateOpeningBalances({
      openingCash: Number(cash),
      openingBank: Number(bank),
      openingPayable: Number(payable),
      startDate: date,
    });
    onShowToast(res.ok ? res.message : res.error);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <form onSubmit={handleSave} className="lg:col-span-7 cadra-card p-6 space-y-4">
        <div className="inline-flex items-center gap-2 text-[15px] font-bold maxim-bar text-[var(--text-primary)]">
          <SlidersHorizontal size={17} />
          <span>Start Software · Opening Balances &amp; Initial Entry Setup</span>
        </div>
        <p className="text-[12.5px] text-[var(--text-muted)] m-0">
          Configure opening Cash Drawer, Bank Balance, Supplier Payables, and Fiscal Start Date.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
          <label className="block">
            <span className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1">
              Opening Cash in Drawer (Rs)
            </span>
            <input
              type="number"
              min={0}
              value={cash}
              onChange={(e) => setCash(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] tabular-nums"
            />
          </label>
          <label className="block">
            <span className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1">
              Opening Bank Balance (Rs)
            </span>
            <input
              type="number"
              min={0}
              value={bank}
              onChange={(e) => setBank(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] tabular-nums"
            />
          </label>
          <label className="block">
            <span className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1">
              Opening Supplier Payables (Rs)
            </span>
            <input
              type="number"
              min={0}
              value={payable}
              onChange={(e) => setPayable(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] tabular-nums"
            />
          </label>
          <label className="block">
            <span className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1">
              Books Start Date
            </span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
            />
          </label>
        </div>

        <button
          type="submit"
          className="px-5 py-2 rounded-full bg-[var(--brand-crimson)] hover:bg-[var(--brand-crimson-hover)] text-white text-[12.5px] font-semibold cursor-pointer btn-press shadow-xs"
        >
          Save Opening Balances
        </button>
      </form>

      <section className="lg:col-span-5 cadra-card p-6 flex flex-col justify-between space-y-5">
        <div className="space-y-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[14px] font-bold maxim-bar text-[var(--text-primary)] mb-1.5">
              <ShieldCheck size={16} />
              <span>Operator Role &amp; RBAC Profile</span>
            </div>
            <p className="text-[11.5px] text-[var(--text-muted)] m-0 mb-2">
              Controls export permissions and aligns with Supabase `user_roles` RLS policies.
            </p>
            <select
              aria-label="Operator Role"
              value={operatorRole}
              onChange={(e) => {
                const next = e.target.value as OperatorRole;
                setOperatorRole(next);
                onShowToast(`Active operator role switched to ${next.replace('_', ' ')}`);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[12.5px] font-medium"
            >
              {OPERATOR_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.replace('_', ' ').toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
            <div className="inline-flex items-center gap-2 text-[13.5px] font-bold text-[var(--text-primary)]">
              <CloudCheck size={16} className="text-[var(--accent-emerald)]" />
              <span>IndexedDB Persistence &amp; Cloud Sync Outbox</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[11.5px] space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Cloud Supabase Bridge</span>
                <strong className="text-[var(--text-primary)]">
                  {isCloudSyncConfigured ? 'Connected' : 'Standalone IndexedDB Mode'}
                </strong>
              </div>
              <div className="flex justify-between tabular-nums">
                <span className="text-[var(--text-muted)]">Queued Local Mutations</span>
                <strong className="text-[var(--brand-crimson)]">{pendingSyncCount}</strong>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  const res = await runSyncFlush();
                  onShowToast(
                    res.status === 'local-only'
                      ? `IndexedDB active (${res.remaining} mutations stored locally; connect Supabase env to push)`
                      : `Synced ${res.flushed} queued actions`
                  );
                }}
                className="px-3.5 py-1.5 rounded-full bg-[var(--bg-active-pill)] text-[var(--text-active-pill)] text-[11.5px] font-semibold cursor-pointer btn-press"
              >
                Flush Sync Queue
              </button>
              {pendingSyncCount > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    await clearSyncQueue();
                    await refreshSyncCount();
                    onShowToast('Cleared offline sync outbox');
                  }}
                  className="px-3 py-1.5 rounded-full border border-[var(--border-subtle)] text-[11.5px] font-medium text-[var(--text-secondary)] cursor-pointer"
                >
                  Clear Outbox
                </button>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            resetDemoData();
            onShowToast('Restored Maxim Thermal factory demo dataset');
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full border border-[var(--accent-coral)]/40 text-[var(--accent-coral)] text-[12.5px] font-medium hover:bg-[var(--accent-coral-soft)] cursor-pointer btn-press"
        >
          <ArrowCounterClockwise size={15} />
          <span>Reset to Initial Factory Data</span>
        </button>
      </section>
    </div>
  );
};
