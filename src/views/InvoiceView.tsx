import React, { useMemo, useState } from 'react';
import {
  CheckCircle,
  FilePdf,
  Plus,
  Printer,
  Receipt,
  Trash,
  Warning,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { GODAM_IDS, GodamId, Invoice, UnitMode } from '../schemas/erpSchemas';
import { useErpStore } from '../store/useErpStore';
import { computeLineAmounts } from '../engine/costing';
import { planGodamFulfillment } from '../engine/inventory';
import { computeCustomerBalance } from '../engine/ledger';
import { ReceiptModal } from '../components/ReceiptModal';
import { buildWhatsAppUrl, generateInvoiceWhatsAppText } from '../utils/whatsapp';

interface DraftLine {
  key: string;
  productId: string;
  godam: GodamId;
  unitMode: UnitMode;
  qty: number;
  weightKg: number;
  sellRate: number;
}

export const InvoiceView: React.FC<{ onShowToast: (msg: string) => void }> = ({
  onShowToast,
}) => {
  const { products, customers, invoices, ledgerEntries, createInvoice } = useErpStore();
  const firstProd = products[0];

  const [activeReceipt, setActiveReceipt] = useState<Invoice | null>(null);
  const [customerId, setCustomerId] = useState(customers[1]?.id ?? customers[0]?.id ?? '');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Bank' | 'Credit'>('Cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [date, setDate] = useState('2026-11-30');
  const [lines, setLines] = useState<DraftLine[]>([
    {
      key: 'l-1',
      productId: firstProd?.id ?? '',
      godam: 'G1',
      unitMode: firstProd?.unitMode ?? 'pc',
      qty: 2,
      weightKg: firstProd ? firstProd.kgPerPc * 2 : 0,
      sellRate: firstProd?.sellPrice ?? 53000,
    },
  ]);

  const selectedCustomer = customers.find((c) => c.id === customerId);

  const lineCalculations = useMemo(
    () =>
      lines.map((line) => {
        const prod = products.find((p) => p.id === line.productId);
        const plan = prod ? planGodamFulfillment(prod, line.godam, line.qty) : null;
        const amounts = computeLineAmounts({
          unitMode: line.unitMode,
          qty: line.qty,
          weightKg: line.weightKg,
          sellRate: line.sellRate,
          avgCost: prod?.avgCost ?? 0,
        });
        return { line, prod, plan, amounts };
      }),
    [lines, products]
  );

  const invoiceSubtotal = lineCalculations.reduce((s, r) => s + r.amounts.lineTotal, 0);
  const invoiceProfit = lineCalculations.reduce((s, r) => s + r.amounts.lineProfit, 0);

  const addDraftLine = () => {
    const p = products[0];
    if (!p) return;
    setLines((prev) => [
      ...prev,
      {
        key: `l-${Date.now()}`,
        productId: p.id,
        godam: 'G1',
        unitMode: p.unitMode,
        qty: 1,
        weightKg: p.kgPerPc,
        sellRate: p.sellPrice,
      },
    ]);
  };

  const updateLine = (key: string, patch: Partial<DraftLine>) => {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPaid =
      paymentMethod === 'Credit'
        ? Number(paidAmount || 0)
        : Number(paidAmount || invoiceSubtotal);

    const res = createInvoice({
      customerId,
      paymentMethod: selectedCustomer?.isWalking && paymentMethod === 'Credit' ? 'Cash' : paymentMethod,
      paidAmount: numericPaid,
      date,
      lines: lines.map((l) => ({
        productId: l.productId,
        godam: l.godam,
        unitMode: l.unitMode,
        qty: l.qty,
        weightKg: l.weightKg,
        sellRate: l.sellRate,
      })),
    });

    if (res.ok) {
      onShowToast(res.message);
      setPaidAmount('');
      if (res.invoice) {
        setActiveReceipt(res.invoice);
      }
    } else {
      onShowToast(res.error);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left: Invoice Builder */}
      <form onSubmit={handleSubmit} className="lg:col-span-7 cadra-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
            <Receipt size={16} />
            <span>Create Invoice (Walking &amp; Party · Multi-Godam Fallback)</span>
          </div>
          <button
            type="button"
            onClick={addDraftLine}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[11.5px] font-medium cursor-pointer btn-press"
          >
            <Plus size={13} />
            <span>Add Line</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
          <label className="block">
            <span className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
              Customer / Walking
            </span>
            <select
              value={customerId}
              onChange={(e) => {
                const nextId = e.target.value;
                setCustomerId(nextId);
                const c = customers.find((x) => x.id === nextId);
                if (c?.isWalking && paymentMethod === 'Credit') {
                  setPaymentMethod('Cash');
                }
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.city})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
              Payment Mode
            </span>
            <select
              value={selectedCustomer?.isWalking && paymentMethod === 'Credit' ? 'Cash' : paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as 'Cash' | 'Bank' | 'Credit')}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            >
              <option value="Cash">Cash (Drawer)</option>
              <option value="Bank">Bank Transfer</option>
              {!selectedCustomer?.isWalking && <option value="Credit">Ledger Credit / Partial</option>}
            </select>
          </label>

          <label className="block">
            <span className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
              Invoice Date
            </span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
            />
          </label>
        </div>

        {/* Line Items */}
        <div className="space-y-3">
          {lineCalculations.map(({ line, prod, plan, amounts }) => {
            const availInSelected = prod?.stockByGodam[line.godam] ?? 0;
            return (
              <div
                key={line.key}
                className="p-3.5 rounded-2xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] space-y-2.5 text-[12px]"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <label className="sm:col-span-5 block">
                    <span className="block text-[10.5px] font-medium text-[var(--text-muted)] mb-1">
                      Product
                    </span>
                    <select
                      value={line.productId}
                      onChange={(e) => {
                        const nextProd = products.find((p) => p.id === e.target.value);
                        if (nextProd) {
                          updateLine(line.key, {
                            productId: nextProd.id,
                            unitMode: nextProd.unitMode,
                            sellRate: nextProd.sellPrice,
                            weightKg: nextProd.kgPerPc * line.qty,
                          });
                        }
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.brand} · {p.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="sm:col-span-2 block">
                    <span className="block text-[10.5px] font-medium text-[var(--text-muted)] mb-1">
                      Godam
                    </span>
                    <select
                      value={line.godam}
                      onChange={(e) => updateLine(line.key, { godam: e.target.value as GodamId })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    >
                      {GODAM_IDS.map((g) => (
                        <option key={g} value={g}>
                          {g} ({prod?.stockByGodam[g] ?? 0})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="sm:col-span-2 block">
                    <span className="block text-[10.5px] font-medium text-[var(--text-muted)] mb-1">
                      Unit
                    </span>
                    <select
                      value={line.unitMode}
                      onChange={(e) => updateLine(line.key, { unitMode: e.target.value as UnitMode })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    >
                      <option value="pc">Per Pc</option>
                      <option value="kg">Per Kg</option>
                    </select>
                  </label>

                  <label className="sm:col-span-2 block">
                    <span className="block text-[10.5px] font-medium text-[var(--text-muted)] mb-1">
                      Qty (pcs)
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={line.qty}
                      onChange={(e) => {
                        const q = Math.max(1, Number(e.target.value) || 1);
                        updateLine(line.key, {
                          qty: q,
                          weightKg: prod ? prod.kgPerPc * q : line.weightKg,
                        });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums"
                    />
                  </label>

                  <div className="sm:col-span-1 flex justify-end">
                    {lines.length > 1 && (
                      <button
                        type="button"
                        aria-label="Remove line"
                        onClick={() => setLines((prev) => prev.filter((l) => l.key !== line.key))}
                        className="p-2 rounded-lg text-[var(--accent-coral)] hover:bg-[var(--accent-coral-soft)] cursor-pointer"
                      >
                        <Trash size={14} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-center">
                  {line.unitMode === 'kg' && (
                    <label className="block">
                      <span className="block text-[10.5px] font-medium text-[var(--text-muted)] mb-1">
                        Total Weight (kg)
                      </span>
                      <input
                        type="number"
                        min={1}
                        step="0.5"
                        value={line.weightKg}
                        onChange={(e) => updateLine(line.key, { weightKg: Number(e.target.value) || 0 })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums"
                      />
                    </label>
                  )}

                  <label className="block">
                    <span className="block text-[10.5px] font-medium text-[var(--text-muted)] mb-1">
                      Sell Rate (Rs/{line.unitMode})
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={line.sellRate}
                      onChange={(e) => updateLine(line.key, { sellRate: Number(e.target.value) || 0 })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums"
                    />
                  </label>

                  <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                    Avg Cost: <strong className="text-[var(--text-primary)]">Rs {prod?.avgCost.toLocaleString()}</strong>
                  </div>

                  <div className="text-right tabular-nums">
                    <div className="font-semibold text-[var(--text-primary)]">
                      Rs {amounts.lineTotal.toLocaleString()}
                    </div>
                    <div className="text-[10.5px] text-[var(--accent-emerald)] font-medium">
                      Profit Rs {amounts.lineProfit.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Multi-Godam Fallback Alert */}
                {plan && !plan.canFulfill && (
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-coral)]">
                    <Warning size={13} weight="fill" />
                    <span>
                      Short by {plan.shortfall} pcs across all 5 godams (G1–G5).
                    </span>
                  </div>
                )}
                {plan && plan.canFulfill && plan.requiresFallback && (
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-amber)]">
                    <CheckCircle size={13} weight="fill" />
                    <span>
                      {line.godam} only has {availInSelected} pcs · Auto-splitting:{' '}
                      {plan.slices.map((s) => `${s.godam} (${s.qty})`).join(' + ')}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Invoice Footer Totals */}
        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-[12px] tabular-nums">
            <div>
              <span className="text-[var(--text-muted)]">Subtotal: </span>
              <strong className="text-[16px] text-[var(--text-primary)]">
                Rs {invoiceSubtotal.toLocaleString()}
              </strong>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">Est. Profit: </span>
              <strong className="text-[var(--accent-emerald)]">
                Rs {invoiceProfit.toLocaleString()}
              </strong>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {paymentMethod === 'Credit' && (
              <input
                type="number"
                min={0}
                max={invoiceSubtotal}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder="Advance paid (Rs)"
                aria-label="Advance paid amount"
                className="w-36 px-3 py-1.5 rounded-full bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[12px] tabular-nums"
              />
            )}
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[var(--brand-crimson)] hover:bg-[var(--brand-crimson-hover)] text-white text-[12.5px] font-semibold cursor-pointer btn-press shadow-xs"
            >
              Post Invoice &amp; Auto-Ledger
            </button>
          </div>
        </div>
      </form>

      {/* Right: Recent Invoices Feed */}
      <section className="lg:col-span-5 cadra-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="maxim-bar text-[14px] font-bold text-[var(--text-primary)]">
            Recent Bills ({invoices.length})
          </h3>
          <button
            type="button"
            onClick={() => {
              if (invoices[0]) setActiveReceipt(invoices[0]);
              else window.print();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer no-print"
          >
            <Printer size={12} />
            <span>Latest Bill</span>
          </button>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] max-h-[520px] overflow-y-auto">
          {invoices.map((inv) => {
            const billCust = customers.find((c) => c.id === inv.customerId);
            const waUrl = buildWhatsAppUrl(generateInvoiceWhatsAppText(inv), billCust?.phone);
            return (
              <div key={inv.id} className="py-3 space-y-1.5 text-[12px]">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-[var(--text-primary)]">
                    {inv.id} · {inv.customerName}
                  </div>
                  <div className="font-semibold text-[var(--text-primary)] tabular-nums">
                    Rs {inv.subtotal.toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] tabular-nums">
                  <span>
                    {inv.date} · {inv.paymentMethod} ·{' '}
                    {inv.lines.map((l) => `${l.brand} (${l.godam})`).join(', ')}
                  </span>
                  <span className="text-[var(--accent-emerald)] font-semibold">
                    +Rs {inv.totalProfit.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-2 pt-0.5 no-print">
                  <button
                    type="button"
                    onClick={() => setActiveReceipt(inv)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--accent-blue)] hover:bg-[var(--bg-surface-muted)] cursor-pointer btn-press"
                  >
                    <FilePdf size={12} weight="bold" />
                    <span>Receipt / PDF</span>
                  </button>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--brand-whatsapp)]/15 border border-[var(--brand-whatsapp)]/40 text-[11px] font-semibold text-[var(--accent-emerald)] hover:bg-[var(--brand-whatsapp)]/25 cursor-pointer btn-press"
                  >
                    <WhatsappLogo size={12} weight="fill" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <ReceiptModal
        invoice={activeReceipt}
        customerPhone={
          activeReceipt
            ? customers.find((x) => x.id === activeReceipt.customerId)?.phone
            : undefined
        }
        customerCity={
          activeReceipt
            ? customers.find((x) => x.id === activeReceipt.customerId)?.city
            : undefined
        }
        netLedgerDue={
          activeReceipt
            ? (() => {
                const c = customers.find((x) => x.id === activeReceipt.customerId);
                return c ? computeCustomerBalance(c, ledgerEntries).netReceivable : 0;
              })()
            : 0
        }
        onClose={() => setActiveReceipt(null)}
        onShowToast={onShowToast}
      />
    </div>
  );
};
