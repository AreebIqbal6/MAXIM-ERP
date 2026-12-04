import React from 'react';
import {
  Check,
  CurrencyDollar,
  FilePdf,
  MagnifyingGlass,
  WhatsappLogo,
} from '@phosphor-icons/react';
import type { Customer, Invoice } from '../../schemas/erpSchemas';
import type { InvoiceAgingDetail } from '../../engine/analytics';
import { buildWhatsAppUrl, generateInvoiceWhatsAppText } from '../../utils/whatsapp';

export type DeskFilter = 'all' | 'overdue' | 'partial' | 'paid';

const LIFECYCLE_STEPS = ['Created', 'Dispatched', 'Delivered', 'Due', 'Paid'] as const;

interface InvoiceDeskTabProps {
  filteredDeskInvoices: Invoice[];
  deskFilter: DeskFilter;
  onChangeDeskFilter: (f: DeskFilter) => void;
  deskSearch: string;
  onChangeDeskSearch: (val: string) => void;
  deskSearchRef: React.RefObject<HTMLInputElement | null>;
  selectedInvoice: Invoice | null;
  onSelectInvoiceId: (id: string) => void;
  invoiceStatuses: Record<string, InvoiceAgingDetail>;
  selectedStatusMeta?: InvoiceAgingDetail;
  selectedCustomerObj?: Customer;
  payingInvoiceId: string | null;
  onStartPay: (inv: Invoice) => void;
  onCancelPay: () => void;
  quickPayAmount: string;
  onChangeQuickPayAmount: (val: string) => void;
  quickPayMethod: 'Cash' | 'Bank';
  onChangeQuickPayMethod: (m: 'Cash' | 'Bank') => void;
  onQuickSettle: (e: React.FormEvent) => void;
  onOpenReceipt: (inv: Invoice) => void;
}

export const InvoiceDeskTab: React.FC<InvoiceDeskTabProps> = ({
  filteredDeskInvoices,
  deskFilter,
  onChangeDeskFilter,
  deskSearch,
  onChangeDeskSearch,
  deskSearchRef,
  selectedInvoice,
  onSelectInvoiceId,
  invoiceStatuses,
  selectedStatusMeta,
  selectedCustomerObj,
  payingInvoiceId,
  onStartPay,
  onCancelPay,
  quickPayAmount,
  onChangeQuickPayAmount,
  quickPayMethod,
  onChangeQuickPayMethod,
  onQuickSettle,
  onOpenReceipt,
}) => {
  const lifecycleStepIndex = !selectedStatusMeta
    ? 1
    : selectedStatusMeta.status === 'paid'
      ? 4
      : selectedStatusMeta.status === 'overdue'
        ? 3
        : 2;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left Queue */}
      <section className="lg:col-span-5 cadra-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[13.5px] font-bold text-[var(--text-primary)]">
            Invoices ({filteredDeskInvoices.length})
          </div>
          <div className="flex flex-wrap gap-1">
            {(['all', 'overdue', 'partial', 'paid'] as DeskFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => onChangeDeskFilter(f)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize cursor-pointer transition-colors ${
                  deskFilter === f
                    ? 'bg-[var(--bg-active-pill)] text-[var(--text-active-pill)]'
                    : 'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]">
          <MagnifyingGlass size={14} className="text-[var(--text-muted)] shrink-0" />
          <input
            ref={deskSearchRef}
            type="text"
            value={deskSearch}
            onChange={(e) => onChangeDeskSearch(e.target.value)}
            placeholder="Search INV #, party, date (↑↓ browse · R receipt)..."
            className="w-full bg-transparent text-[12px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
          />
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[9.5px] font-mono text-[var(--text-muted)]">
            /
          </kbd>
        </div>

        <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
          {filteredDeskInvoices.map((inv) => {
            const st = invoiceStatuses[inv.id];
            const isSelected = selectedInvoice?.id === inv.id;
            const badgeCls =
              st?.status === 'paid'
                ? 'bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]'
                : st?.status === 'overdue'
                  ? 'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]'
                  : 'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)]';
            return (
              <button
                key={inv.id}
                type="button"
                onClick={() => onSelectInvoiceId(inv.id)}
                className={`w-full text-left p-3 rounded-2xl border transition-colors cursor-pointer flex items-center justify-between gap-2.5 ${
                  isSelected
                    ? 'bg-[var(--brand-navy)] text-white border-[var(--brand-navy)]'
                    : 'bg-[var(--bg-surface-subtle)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-full text-[10.5px] font-bold flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-white/15 text-white'
                        : 'bg-[var(--bg-surface)] text-[var(--brand-navy)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    {inv.customerName.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12.5px] font-bold truncate">{inv.id}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[9.5px] font-bold capitalize ${
                          isSelected ? 'bg-white/20 text-white' : badgeCls
                        }`}
                      >
                        {st?.status ?? 'paid'}
                      </span>
                    </div>
                    <div
                      className={`text-[11px] truncate ${
                        isSelected ? 'text-slate-300' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {inv.customerName} · {inv.date}
                    </div>
                  </div>
                </div>

                <div className="text-right tabular-nums shrink-0">
                  <div className="text-[13px] font-bold">Rs {inv.subtotal.toLocaleString()}</div>
                  <div
                    className={`text-[10.5px] ${
                      isSelected ? 'text-slate-300' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {st && st.balanceDue > 0
                      ? `Due Rs ${st.balanceDue.toLocaleString()}`
                      : inv.paymentMethod}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Right Live Detail Sheet */}
      <section className="lg:col-span-7 cadra-card p-5 space-y-5">
        {!selectedInvoice ? (
          <div className="py-12 text-center text-[13px] text-[var(--text-muted)]">
            Select an invoice from the left queue or create a new invoice.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/brand/umair-autos-mark-192.png"
                  alt="Umair Autos"
                  width={36}
                  height={36}
                  className="w-9 h-9 rounded-xl object-contain bg-[var(--bg-surface-subtle)] p-1 border border-[var(--border-subtle)]"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-[16px] font-bold text-[var(--text-primary)]">
                      {selectedInvoice.customerName}
                    </h2>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold capitalize ${
                        selectedStatusMeta?.status === 'paid'
                          ? 'bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]'
                          : selectedStatusMeta?.status === 'overdue'
                            ? 'bg-[var(--brand-crimson-soft)] text-[var(--brand-crimson)]'
                            : 'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)]'
                      }`}
                    >
                      {selectedStatusMeta?.status ?? 'paid'}
                    </span>
                  </div>
                  <div className="text-[11.5px] text-[var(--text-muted)]">
                    {selectedCustomerObj?.city ?? 'Karachi'} · {selectedInvoice.paymentMethod} billing
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="text-[16px] font-bold text-[var(--text-primary)] tabular-nums">
                  {selectedInvoice.id}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  Issued {selectedInvoice.date}
                </div>
              </div>
            </div>

            {/* 5-Step Lifecycle Stepper */}
            <div className="py-3 px-4 rounded-2xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]">
              <div className="flex items-center justify-between gap-1">
                {LIFECYCLE_STEPS.map((step, idx) => {
                  const reached = idx <= lifecycleStepIndex;
                  return (
                    <React.Fragment key={step}>
                      <div className="flex flex-col items-center gap-1 min-w-[54px]">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                            reached
                              ? 'bg-[var(--brand-crimson)] text-white'
                              : 'bg-[var(--bg-surface-muted)] text-[var(--text-muted)]'
                          }`}
                        >
                          {reached ? <Check size={11} weight="bold" /> : idx + 1}
                        </span>
                        <span
                          className={`text-[10px] font-semibold ${
                            reached ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {step}
                        </span>
                      </div>
                      {idx < LIFECYCLE_STEPS.length - 1 && (
                        <div
                          className={`flex-1 h-0.5 mb-4 rounded-full ${
                            idx < lifecycleStepIndex
                              ? 'bg-[var(--brand-crimson)]'
                              : 'bg-[var(--bg-surface-muted)]'
                          }`}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11.5px] p-3.5 rounded-2xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                  Bill To
                </div>
                <div className="font-bold text-[var(--text-primary)] mt-0.5 truncate">
                  {selectedInvoice.customerName}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                  Godams Fulfilled
                </div>
                <div className="font-bold text-[var(--text-primary)] mt-0.5">
                  {[...new Set(selectedInvoice.lines.map((l) => l.godam))].join(', ')}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                  Issue Date
                </div>
                <div className="font-bold text-[var(--text-primary)] tabular-nums mt-0.5">
                  {selectedInvoice.date}
                  {selectedInvoice.dueDate && (
                    <span className="block text-[10px] font-medium text-[var(--accent-amber)]">
                      Due: {selectedInvoice.dueDate}
                    </span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                  Net Due
                </div>
                <div className="font-bold text-[var(--brand-crimson)] tabular-nums mt-0.5">
                  Rs {(selectedStatusMeta?.balanceDue ?? 0).toLocaleString()}
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[10.5px] uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-2 font-semibold">Item &amp; Spec</th>
                    <th className="py-2 font-semibold">Godam</th>
                    <th className="py-2 font-semibold text-right">Qty / Wt</th>
                    <th className="py-2 font-semibold text-right">Rate</th>
                    <th className="py-2 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                  {selectedInvoice.lines.map((l, i) => (
                    <tr key={`${l.productId}-${l.godam}-${i}`}>
                      <td className="py-2.5 pr-2">
                        <div className="font-semibold text-[var(--text-primary)]">
                          {l.brand} · {l.productName}
                        </div>
                        <div className="text-[10.5px] text-[var(--text-muted)]">
                          Size {l.size} · Cost basis Rs {l.avgCostSnapshot.toLocaleString()}
                        </div>
                      </td>
                      <td className="py-2.5">
                        <span className="px-2 py-0.5 rounded-full bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[10.5px] font-bold">
                          {l.godam}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        {l.qty} pcs {l.unitMode === 'kg' ? `(${l.weightKg} kg)` : ''}
                      </td>
                      <td className="py-2.5 text-right">
                        Rs {l.sellRate.toLocaleString()}/{l.unitMode}
                      </td>
                      <td className="py-2.5 text-right font-bold text-[var(--text-primary)]">
                        Rs {l.lineTotal.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="flex flex-col items-end space-y-1 text-[12.5px] tabular-nums pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex items-center justify-between w-60 text-[var(--text-muted)]">
                <span>Bill Subtotal</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  Rs {selectedInvoice.subtotal.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between w-60 text-[var(--accent-emerald)]">
                <span>Gross Trading Profit</span>
                <span className="font-semibold">
                  +Rs {selectedInvoice.totalProfit.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between w-60 pt-1 border-t border-[var(--border-subtle)] text-[14px] font-bold text-[var(--text-primary)]">
                <span>Balance due</span>
                <span className="text-[var(--brand-crimson)]">
                  Rs {(selectedStatusMeta?.balanceDue ?? 0).toLocaleString()}
                </span>
              </div>
            </div>

            {/* Quick Settle Form (inline drawer) */}
            {payingInvoiceId === selectedInvoice.id && (
              <form
                onSubmit={onQuickSettle}
                className="p-3.5 rounded-2xl bg-[var(--bg-surface-subtle)] border border-[var(--border-strong)] flex flex-wrap items-center gap-2.5 text-[12px]"
              >
                <input
                  autoFocus
                  type="number"
                  min={1}
                  required
                  value={quickPayAmount}
                  onChange={(e) => onChangeQuickPayAmount(e.target.value)}
                  placeholder="Amount received (Rs)"
                  className="flex-1 min-w-[140px] px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] tabular-nums"
                />
                <select
                  value={quickPayMethod}
                  onChange={(e) => onChangeQuickPayMethod(e.target.value as 'Cash' | 'Bank')}
                  className="px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                >
                  <option value="Cash">Cash Drawer</option>
                  <option value="Bank">Bank Transfer</option>
                </select>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-full bg-[var(--accent-emerald)] text-white font-semibold cursor-pointer btn-press"
                >
                  Post Installment
                </button>
                <button
                  type="button"
                  onClick={onCancelPay}
                  className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)] cursor-pointer"
                >
                  Cancel
                </button>
              </form>
            )}

            {/* Bottom Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)] no-print">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={buildWhatsAppUrl(
                    generateInvoiceWhatsAppText(selectedInvoice),
                    selectedCustomerObj?.phone
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--brand-whatsapp)]/15 border border-[var(--brand-whatsapp)]/40 text-[12px] font-semibold text-[var(--accent-emerald)] hover:bg-[var(--brand-whatsapp)]/25 cursor-pointer btn-press"
                >
                  <WhatsappLogo size={14} weight="fill" />
                  <span>WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => onOpenReceipt(selectedInvoice)}
                  title="Shortcut: R or Enter"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--bg-surface-subtle)] border border-[var(--border-strong)] text-[12px] font-semibold text-[var(--accent-blue)] hover:bg-[var(--bg-surface-muted)] cursor-pointer btn-press"
                >
                  <FilePdf size={14} weight="bold" />
                  <span>Receipt / PDF</span>
                  <span className="opacity-65 text-[9.5px] hidden sm:inline">[R]</span>
                </button>
              </div>

              {!selectedCustomerObj?.isWalking && (
                <button
                  type="button"
                  onClick={() => onStartPay(selectedInvoice)}
                  title="Shortcut: P"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--brand-crimson)] hover:bg-[var(--brand-crimson-hover)] text-white text-[12px] font-semibold cursor-pointer btn-press shadow-xs"
                >
                  <CurrencyDollar size={14} weight="bold" />
                  <span>Record payment</span>
                  <span className="opacity-75 text-[9.5px] hidden sm:inline">[P]</span>
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
};
