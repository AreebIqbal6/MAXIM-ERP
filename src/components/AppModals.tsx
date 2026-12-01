import React, { useEffect, useState } from 'react';
import { MagnifyingGlass, X } from '@phosphor-icons/react';
import { GODAM_IDS, GodamId } from '../schemas/erpSchemas';
import { useErpStore } from '../store/useErpStore';
import { MainNavId } from './TopNav';

export type ModalType = null | 'search' | 'transfer';

interface AppModalsProps {
  modal: ModalType;
  transferProductId?: string;
  onClose: () => void;
  onNavigate: (nav: MainNavId) => void;
  onShowToast: (msg: string) => void;
}

export const AppModals: React.FC<AppModalsProps> = ({
  modal,
  transferProductId,
  onClose,
  onNavigate,
  onShowToast,
}) => {
  const { products, customers, invoices, transferStock } = useErpStore();
  const [query, setQuery] = useState('');
  const [selectedProdOverride, setSelectedProdOverride] = useState<string>('');
  const productId = selectedProdOverride || transferProductId || products[0]?.id || '';
  const selectedProd = products.find((p) => p.id === productId);
  const [fromGodam, setFromGodam] = useState<GodamId>('G3');
  const [toGodam, setToGodam] = useState<GodamId>('G1');
  const [qty, setQty] = useState('2');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modal) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, onClose]);

  if (!modal) return null;

  const quickLinks: { label: string; sub: string; nav: MainNavId }[] = [
    { label: 'Invoice Desk · Walking & Party Billing', sub: 'Multi-godam fallback, lifecycle stepper & PDF/Thermal', nav: 'invoices' },
    { label: 'Owner Approvals Queue', sub: 'Sign off discounts, bilty vouchers, transfers & write-offs', nav: 'approvals' },
    { label: 'Plant Calendar & Due Schedule', sub: 'Invoices due, G1–G5 inbound ETAs & FBR tax dates', nav: 'calendar' },
    { label: 'Godams G1–G5 & Stock Valuation', sub: 'Weighted avg cost, search & filter', nav: 'stock' },
    { label: 'Auto-Ledgers & Daily Receivable', sub: 'Naeem Quetta, Cash, Bank, Advance', nav: 'ledgers' },
    { label: 'Cash Drawer & Expense Sheet', sub: 'Live drawer balance & Shift Z-Report', nav: 'cash' },
    { label: 'Forecasting, Evaluation & Monthly Summary', sub: 'Customer-wise profit, Excel & activity dots', nav: 'reporting' },
  ];

  const qLower = query.trim().toLowerCase();
  const matchingProducts = qLower
    ? products.filter((p) =>
        `${p.sku} ${p.brand} ${p.name} ${p.size} ${p.category}`.toLowerCase().includes(qLower)
      )
    : [];
  const matchingCustomers = qLower
    ? customers.filter((c) => `${c.name} ${c.city} ${c.phone ?? ''}`.toLowerCase().includes(qLower))
    : [];
  const matchingInvoices = qLower
    ? invoices.filter((inv) =>
        `${inv.id} ${inv.customerName} ${inv.date}`.toLowerCase().includes(qLower)
      )
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg cadra-card p-5 shadow-[var(--shadow-dock)] animate-[modalIn_180ms_cubic-bezier(0.23,1,0.32,1)]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {modal === 'search' && (
          <div>
            <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
              <MagnifyingGlass size={17} className="text-[var(--text-muted)]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Brand, Size (26&quot; 2x25), 4 Row, Godam, or Module..."
                className="flex-1 bg-transparent text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] border-none outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="p-1 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-3 space-y-1 max-h-72 overflow-y-auto">
              {matchingProducts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onNavigate('stock');
                    onClose();
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[var(--bg-surface-subtle)] cursor-pointer flex justify-between items-center text-[12.5px]"
                >
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">
                      {p.brand} · {p.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {p.category} · {p.size} · Avg Rs {p.avgCost.toLocaleString()}
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-[var(--accent-blue)]">Stock</span>
                </button>
              ))}

              {matchingCustomers.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onNavigate('ledgers');
                    onClose();
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[var(--bg-surface-subtle)] cursor-pointer flex justify-between items-center text-[12.5px]"
                >
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">{c.name}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {c.city} {c.phone ? `· ${c.phone}` : ''}
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-[var(--accent-emerald)]">Ledger</span>
                </button>
              ))}

              {matchingInvoices.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => {
                    onNavigate('invoices');
                    onClose();
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[var(--bg-surface-subtle)] cursor-pointer flex justify-between items-center text-[12.5px]"
                >
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">
                      {inv.id} · {inv.customerName}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {inv.date} · Rs {inv.subtotal.toLocaleString()}
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-[var(--brand-crimson)]">Invoice</span>
                </button>
              ))}

              {quickLinks
                .filter(
                  (q) =>
                    !query.trim() ||
                    q.label.toLowerCase().includes(query.toLowerCase()) ||
                    q.sub.toLowerCase().includes(query.toLowerCase())
                )
                .map((link) => (
                  <button
                    key={link.label}
                    type="button"
                    onClick={() => {
                      onNavigate(link.nav);
                      onClose();
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                  >
                    <div className="text-[13px] font-medium text-[var(--text-primary)]">
                      {link.label}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">{link.sub}</div>
                  </button>
                ))}
            </div>
          </div>
        )}

        {modal === 'transfer' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = transferStock({
                productId,
                fromGodam,
                toGodam,
                qty: Number(qty),
              });
              if (res.ok) {
                onShowToast(res.message);
                onClose();
              } else {
                onShowToast(res.error);
              }
            }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                Transfer Stock Between Godams (G1–G5)
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close transfer"
                className="p-1 rounded-full text-[var(--text-muted)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3 text-[12.5px]">
              <label className="block">
                <span className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1">
                  Product
                </span>
                <select
                  value={productId}
                  onChange={(e) => setSelectedProdOverride(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.brand} · {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1">
                    From Godam
                  </span>
                  <select
                    value={fromGodam}
                    onChange={(e) => setFromGodam(e.target.value as GodamId)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
                  >
                    {GODAM_IDS.map((g) => (
                      <option key={g} value={g}>
                        {g} ({selectedProd?.stockByGodam[g] ?? 0} pcs)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1">
                    To Godam
                  </span>
                  <select
                    value={toGodam}
                    onChange={(e) => setToGodam(e.target.value as GodamId)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]"
                  >
                    {GODAM_IDS.map((g) => (
                      <option key={g} value={g}>
                        {g} ({selectedProd?.stockByGodam[g] ?? 0} pcs)
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="block text-[11.5px] font-medium text-[var(--text-secondary)] mb-1">
                  Quantity (pcs)
                </span>
                <input
                  type="number"
                  min={1}
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] tabular-nums"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-full border border-[var(--border-subtle)] text-[12px] font-medium text-[var(--text-secondary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-full bg-[var(--bg-active-pill)] text-[var(--text-active-pill)] text-[12px] font-medium cursor-pointer btn-press"
              >
                Confirm Transfer
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
