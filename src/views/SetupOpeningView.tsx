import React, { useState } from 'react';
import { ArrowCounterClockwise, SlidersHorizontal } from '@phosphor-icons/react';
import { useErpStore } from '../store/useErpStore';

export const SetupOpeningView: React.FC<{ onShowToast: (msg: string) => void }> = ({
  onShowToast,
}) => {
  const { openingCash, openingBank, openingPayable, startDate, updateOpeningBalances, resetDemoData } =
    useErpStore();

  const [cash, setCash] = useState(String(openingCash));
  const [bank, setBank] = useState(String(openingBank));
  const [payable, setPayable] = useState(String(openingPayable));
  const [date, setDate] = useState(startDate);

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
        <div className="inline-flex items-center gap-2 text-[15px] font-semibold text-[var(--text-primary)]">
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
          className="px-5 py-2 rounded-full bg-[var(--bg-active-pill)] text-[var(--text-active-pill)] text-[12.5px] font-medium cursor-pointer btn-press"
        >
          Save Opening Balances
        </button>
      </form>

      <section className="lg:col-span-5 cadra-card p-6 flex flex-col justify-between space-y-4">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
            Factory Dataset Controls
          </h3>
          <p className="text-[12px] text-[var(--text-muted)] mt-1">
            All stock batches, invoices, ledgers, and expenses persist locally in browser storage with Zod schema validation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetDemoData();
            onShowToast('Restored factory demo dataset');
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
