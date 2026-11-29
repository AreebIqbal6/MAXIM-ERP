import React, { useMemo, useState } from 'react';
import { Bank, Coins, Plus, Receipt } from '@phosphor-icons/react';
import { ExpenseRecord } from '../schemas/erpSchemas';
import { useErpStore } from '../store/useErpStore';
import { computeCashDrawerSummary } from '../engine/ledger';

export const CashExpenseView: React.FC<{ onShowToast: (msg: string) => void }> = ({
  onShowToast,
}) => {
  const { openingCash, openingBank, ledgerEntries, expenses, recordExpense } = useErpStore();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseRecord['category']>('Factory Labor');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'Cash' | 'Bank'>('Cash');
  const [date, setDate] = useState('2026-11-30');

  const drawer = useMemo(
    () => computeCashDrawerSummary(openingCash, openingBank, ledgerEntries, expenses),
    [openingCash, openingBank, ledgerEntries, expenses]
  );

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordExpense({
      title,
      category,
      amount: Number(amount),
      method,
      date,
    });
    if (res.ok) {
      onShowToast(res.message);
      setTitle('');
      setAmount('');
    } else {
      onShowToast(res.error);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <article className="cadra-kpi-hero p-5">
          <div className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-kpi-hero-muted)]">
            <Coins size={14} /> Cash in Drawer
          </div>
          <div className="text-[26px] font-semibold tracking-[-0.03em] tabular-nums mt-1.5">
            Rs {drawer.cashInDrawer.toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--text-kpi-hero-muted)] mt-1 tabular-nums">
            Inflows Rs {drawer.cashInflows.toLocaleString()} − Out Rs {drawer.cashExpenses.toLocaleString()}
          </div>
        </article>

        <article className="cadra-kpi-accent p-5">
          <div className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-kpi-accent-muted)]">
            <Bank size={14} /> Bank Balance
          </div>
          <div className="text-[26px] font-semibold tracking-[-0.03em] tabular-nums mt-1.5">
            Rs {drawer.bankBalance.toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--text-kpi-accent-muted)] mt-1 tabular-nums">
            Inflows Rs {drawer.bankInflows.toLocaleString()} − Out Rs {drawer.bankExpenses.toLocaleString()}
          </div>
        </article>

        <article className="cadra-card p-5">
          <div className="text-[12px] text-[var(--text-secondary)]">Total Liquid Funds</div>
          <div className="text-[26px] font-semibold tracking-[-0.03em] text-[var(--accent-emerald)] tabular-nums mt-1.5">
            Rs {drawer.totalLiquid.toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">Cash Drawer + Bank</div>
        </article>

        <article className="cadra-card p-5">
          <div className="text-[12px] text-[var(--text-secondary)]">Total Expenses</div>
          <div className="text-[26px] font-semibold tracking-[-0.03em] text-[var(--accent-coral)] tabular-nums mt-1.5">
            Rs {drawer.totalExpenses.toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--text-muted)] mt-1">{expenses.length} vouchers</div>
        </article>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form onSubmit={handleAddExpense} className="lg:col-span-5 cadra-card p-5 space-y-3 text-[12px]">
          <div className="inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
            <Plus size={15} />
            <span>Add Expense Sheet Voucher</span>
          </div>

          <label className="block">
            <span className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
              Description
            </span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Brazing gas, bilty freight, shift wages"
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                Category
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseRecord['category'])}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
              >
                <option value="Factory Labor">Factory Labor</option>
                <option value="Electricity & Fuel">Electricity &amp; Fuel</option>
                <option value="Freight & Cartage">Freight &amp; Cartage</option>
                <option value="Materials & Consumables">Materials &amp; Consumables</option>
                <option value="Rent & Overhead">Rent &amp; Overhead</option>
              </select>
            </label>

            <label className="block">
              <span className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                Paid From
              </span>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as 'Cash' | 'Bank')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
              >
                <option value="Cash">Cash Drawer</option>
                <option value="Bank">Bank Account</option>
              </select>
            </label>

            <label className="block">
              <span className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                Amount (Rs)
              </span>
              <input
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="15000"
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] tabular-nums"
              />
            </label>

            <label className="block">
              <span className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                Date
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
            className="w-full py-2 rounded-full bg-[var(--bg-active-pill)] text-[var(--text-active-pill)] text-[12.5px] font-medium cursor-pointer btn-press"
          >
            Record Expense &amp; Deduct Drawer
          </button>
        </form>

        <section className="lg:col-span-7 cadra-card p-5">
          <div className="inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)] mb-3">
            <Receipt size={16} />
            <span>Expense Sheet</span>
          </div>
          <div className="divide-y divide-[var(--border-subtle)] text-[12px]">
            {expenses.map((ex) => (
              <div key={ex.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-[var(--text-primary)]">{ex.title}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {ex.date} · {ex.category} · {ex.method}
                  </div>
                </div>
                <div className="font-semibold text-[var(--accent-coral)] tabular-nums">
                  −Rs {ex.amount.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
