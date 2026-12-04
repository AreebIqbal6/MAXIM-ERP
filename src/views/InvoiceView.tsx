import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  CurrencyDollar,
  DownloadSimple,
  FilePdf,
  MagnifyingGlass,
  Plus,
  Receipt,
  Trash,
  Warning,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { GODAM_IDS, GodamId, Invoice, UnitMode } from '../schemas/erpSchemas';
import { useErpStore } from '../store/useErpStore';
import { computeLineAmounts } from '../engine/costing';
import { checkGodamStockAvailability } from '../engine/inventory';
import { computeCustomerBalance } from '../engine/ledger';
import { computeInvoiceAgingSummary } from '../engine/analytics';
import { SlidingTabs } from '../components/SlidingTabs';
import { ReceiptModal } from '../components/ReceiptModal';
import { buildWhatsAppUrl, generateInvoiceWhatsAppText } from '../utils/whatsapp';
import { isEditableTarget } from '../utils/keyboard';
import { addDaysToIso, getKarachiTodayIso } from '../utils/date';

type InvoiceTab = 'desk' | 'builder' | 'aging' | 'reminders';
type DeskFilter = 'all' | 'overdue' | 'partial' | 'paid';

interface DraftLine {
  key: string;
  productId: string;
  godam: GodamId;
  unitMode: UnitMode;
  qty: number;
  weightKg: number;
  sellRate: number;
}

export const InvoiceView: React.FC<{
  initialTab?: InvoiceTab;
  initialInvoiceId?: string;
  onShowToast: (msg: string) => void;
}> = ({ initialTab = 'desk', initialInvoiceId, onShowToast }) => {
  const {
    products,
    customers,
    suppliers,
    invoices,
    ledgerEntries,
    expenses,
    openingPayable,
    createInvoice,
    recordPayment,
  } = useErpStore();

  const [activeTab, setActiveTab] = useState<InvoiceTab>(initialTab);
  const [deskFilter, setDeskFilter] = useState<DeskFilter>('all');
  const [deskSearch, setDeskSearch] = useState('');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(
    initialInvoiceId || invoices[0]?.id || ''
  );
  const [activeReceipt, setActiveReceipt] = useState<Invoice | null>(null);
  const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null);
  const [quickPayAmount, setQuickPayAmount] = useState('');
  const [quickPayMethod, setQuickPayMethod] = useState<'Cash' | 'Bank'>('Cash');

  const deskSearchRef = useRef<HTMLInputElement>(null);
  const builderFormRef = useRef<HTMLFormElement>(null);
  const builderCustomerRef = useRef<HTMLSelectElement>(null);

  // New Invoice Builder State
  const firstProd = products[0];
  const [customerId, setCustomerId] = useState(customers[1]?.id ?? customers[0]?.id ?? '');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Bank' | 'Credit'>('Cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [date, setDate] = useState(() => getKarachiTodayIso());
  const [dueDate, setDueDate] = useState(() => addDaysToIso(getKarachiTodayIso(), 14));
  const [skuScanInput, setSkuScanInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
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

  const aging = useMemo(
    () => computeInvoiceAgingSummary({ invoices, customers, ledgerEntries }),
    [invoices, customers, ledgerEntries]
  );

  const filteredDeskInvoices = useMemo(() => {
    const q = deskSearch.trim().toLowerCase();
    return invoices.filter((inv) => {
      const meta = aging.invoiceStatuses[inv.id];
      if (deskFilter === 'overdue' && meta?.status !== 'overdue') return false;
      if (deskFilter === 'partial' && meta?.status !== 'partial') return false;
      if (deskFilter === 'paid' && meta?.status !== 'paid') return false;
      if (!q) return true;
      return `${inv.id} ${inv.customerName} ${inv.date}`.toLowerCase().includes(q);
    });
  }, [invoices, aging.invoiceStatuses, deskFilter, deskSearch]);

  const selectedInvoice =
    filteredDeskInvoices.find((i) => i.id === selectedInvoiceId) ??
    invoices.find((i) => i.id === selectedInvoiceId) ??
    filteredDeskInvoices[0] ??
    invoices[0] ??
    null;

  const selectedStatusMeta = selectedInvoice ? aging.invoiceStatuses[selectedInvoice.id] : undefined;
  const selectedCustomerObj = selectedInvoice
    ? customers.find((c) => c.id === selectedInvoice.customerId)
    : undefined;

  // Builder calculations
  const selectedBuilderCustomer = customers.find((c) => c.id === customerId);
  const lineCalculations = useMemo(
    () =>
      lines.map((line) => {
        const prod = products.find((p) => p.id === line.productId);
        const availability = prod ? checkGodamStockAvailability(prod, line.godam, line.qty) : null;
        const amounts = computeLineAmounts({
          unitMode: line.unitMode,
          qty: line.qty,
          weightKg: line.weightKg,
          sellRate: line.sellRate,
          avgCost: prod?.avgCost ?? 0,
        });
        return { line, prod, availability, amounts };
      }),
    [lines, products]
  );

  const hasInsufficientGodamLine = lineCalculations.some(
    (c) => c.availability && !c.availability.canFulfillFromSelected
  );

  const invoiceSubtotal = lineCalculations.reduce((s, r) => s + r.amounts.lineTotal, 0);
  const invoiceProfit = lineCalculations.reduce((s, r) => s + r.amounts.lineProfit, 0);

  // Warn before accidentally refreshing or closing mid-bill when lines were customized
  const hasUnsavedBuilderDraft =
    activeTab === 'builder' &&
    (lines.length > 1 ||
      lines[0]?.qty !== 2 ||
      lines[0]?.productId !== (firstProd?.id ?? '') ||
      Boolean(paidAmount));

  useEffect(() => {
    if (!hasUnsavedBuilderDraft) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasUnsavedBuilderDraft]);

  const addDraftLine = useCallback(() => {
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
  }, [products]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeReceipt) return;

      if (activeTab === 'builder') {
        if (e.key === 'F2') {
          e.preventDefault();
          addDraftLine();
          return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          builderFormRef.current?.requestSubmit();
          return;
        }
      }

      if (e.key === 'Escape' && document.activeElement === deskSearchRef.current) {
        deskSearchRef.current?.blur();
        return;
      }

      if (isEditableTarget(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;

      if (activeTab === 'desk') {
        const lower = e.key.toLowerCase();
        if (e.key === '/') {
          e.preventDefault();
          e.stopPropagation();
          window.requestAnimationFrame(() => deskSearchRef.current?.focus());
          return;
        }
        if (lower === 'n') {
          e.preventDefault();
          setActiveTab('builder');
          window.setTimeout(() => builderCustomerRef.current?.focus(), 40);
          return;
        }
        if (filteredDeskInvoices.length > 0) {
          const curIdx = filteredDeskInvoices.findIndex((i) => i.id === selectedInvoice?.id);
          if (e.key === 'ArrowDown' || lower === 'j') {
            e.preventDefault();
            const next = filteredDeskInvoices[(Math.max(0, curIdx) + 1) % filteredDeskInvoices.length];
            if (next) setSelectedInvoiceId(next.id);
            return;
          }
          if (e.key === 'ArrowUp' || lower === 'k') {
            e.preventDefault();
            const prev =
              filteredDeskInvoices[
                (Math.max(0, curIdx) - 1 + filteredDeskInvoices.length) % filteredDeskInvoices.length
              ];
            if (prev) setSelectedInvoiceId(prev.id);
            return;
          }
          if ((lower === 'r' || e.key === 'Enter') && selectedInvoice) {
            e.preventDefault();
            setActiveReceipt(selectedInvoice);
            return;
          }
          if (lower === 'p' && selectedInvoice && !selectedCustomerObj?.isWalking) {
            e.preventDefault();
            setPayingInvoiceId(selectedInvoice.id);
            setQuickPayAmount(String(selectedStatusMeta?.balanceDue || 25000));
            return;
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    activeReceipt,
    activeTab,
    addDraftLine,
    filteredDeskInvoices,
    selectedInvoice,
    selectedCustomerObj,
    selectedStatusMeta,
  ]);

  const updateLine = (key: string, patch: Partial<DraftLine>) => {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  };

  const handleQuickSkuScan = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    e.stopPropagation();
    const q = skuScanInput.trim().toLowerCase();
    if (!q) return;
    const match =
      products.find((p) => p.sku.toLowerCase() === q) ??
      products.find((p) => `${p.sku} ${p.brand} ${p.name} ${p.size}`.toLowerCase().includes(q));
    if (!match) {
      onShowToast(`No SKU found matching "${skuScanInput}"`);
      return;
    }
    const existing = lines.find((l) => l.productId === match.id);
    if (existing) {
      const nextQty = existing.qty + 1;
      updateLine(existing.key, {
        qty: nextQty,
        weightKg: match.unitMode === 'kg' ? match.kgPerPc * nextQty : existing.weightKg,
      });
    } else {
      setLines((prev) => [
        ...prev,
        {
          key: `l-${Date.now()}`,
          productId: match.id,
          godam: 'G1',
          unitMode: match.unitMode,
          qty: 1,
          weightKg: match.kgPerPc,
          sellRate: match.sellPrice,
        },
      ]);
    }
    setSkuScanInput('');
    onShowToast(`Added ${match.brand} ${match.name} (${match.sku})`);
  };

  const handleBuilderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (document.activeElement?.getAttribute('data-sku-scanner') === 'true') {
      return;
    }
    setIsSubmitting(true);
    try {
      const numericPaid =
        paymentMethod === 'Credit'
          ? Number(paidAmount || 0)
          : Number(paidAmount || invoiceSubtotal);

      const res = createInvoice({
        customerId,
        paymentMethod:
          selectedBuilderCustomer?.isWalking && paymentMethod === 'Credit' ? 'Cash' : paymentMethod,
        paidAmount: numericPaid,
        date,
        dueDate: paymentMethod === 'Credit' ? dueDate : undefined,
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
          setSelectedInvoiceId(res.invoice.id);
          setActiveTab('desk');
          setActiveReceipt(res.invoice);
        }
      } else {
        onShowToast(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportExcel = async () => {
    const { exportErpWorkbookExcel } = await import('../utils/exportExcel');
    await exportErpWorkbookExcel({
      products,
      customers,
      suppliers,
      invoices,
      ledgerEntries,
      expenses,
      openingPayable,
    });
    onShowToast('Exported Umair Autos Bills & Stock Workbook (.xlsx)');
  };

  const handleQuickSettle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    const amt = Math.max(0, Number(quickPayAmount) || 0);
    const res = recordPayment({
      customerId: selectedInvoice.customerId,
      amount: amt,
      method: quickPayMethod,
      entryType: 'Payment',
      date: getKarachiTodayIso(),
      note: `Settlement against ${selectedInvoice.id}`,
    });
    if (res.ok) {
      onShowToast(res.message);
      setPayingInvoiceId(null);
      setQuickPayAmount('');
    } else {
      onShowToast(res.error);
    }
  };

  const lifecycleStepIndex = useMemo(() => {
    if (!selectedStatusMeta) return 1;
    if (selectedStatusMeta.status === 'paid') return 4;
    if (selectedStatusMeta.status === 'overdue') return 3;
    return 2;
  }, [selectedStatusMeta]);

  const lifecycleSteps = ['Created', 'Dispatched', 'Delivered', 'Due', 'Paid'];

  return (
    <div className="space-y-4">
      {/* Header matching Invelo Invoices Screen */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="maxim-bar text-[26px] sm:text-[30px] font-bold tracking-[-0.025em] text-[var(--text-primary)] leading-tight">
            Bills &amp; Invoices
          </h1>
          <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
            Fast counter billing (per piece or per kg), Karachi G1–G5 stock checks &amp; customer credit
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[12px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer btn-press shadow-xs"
          >
            <DownloadSimple size={14} weight="bold" />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('builder')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--brand-crimson)] hover:bg-[var(--brand-crimson-hover)] text-white text-[12px] font-semibold cursor-pointer btn-press shadow-[var(--shadow-pill)]"
          >
            <Plus size={14} weight="bold" />
            <span>New invoice</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs matching Invelo */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SlidingTabs
          variant="segment"
          activeId={activeTab}
          onChange={setActiveTab}
          items={[
            { id: 'desk', label: 'Invoice desk', badge: invoices.length },
            { id: 'builder', label: 'New Invoice Builder' },
            { id: 'aging', label: 'Aging (AR)', badge: aging.overdueCount },
            { id: 'reminders', label: 'Reminders' },
          ]}
        />
      </div>

      {/* Top Invelo Total Unpaid Summary Bento Card */}
      <section className="cadra-card p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
          <div>
            <div className="text-[11.5px] font-medium text-[var(--text-muted)]">Total unpaid</div>
            <div className="text-[28px] sm:text-[32px] font-bold text-[var(--text-primary)] tabular-nums leading-tight mt-0.5">
              Rs {aging.totalUnpaid.toLocaleString()}
            </div>
          </div>

          {/* 4-segment proportional bar */}
          <div className="flex-1 max-w-xl space-y-2">
            <div className="h-2.5 w-full rounded-full bg-[var(--bg-surface-muted)] overflow-hidden flex">
              <div
                className="h-full bg-[var(--accent-emerald)]"
                style={{ width: `${aging.segments.paidPct}%` }}
                title={`Settled ${aging.segments.paidPct}%`}
              />
              <div
                className="h-full bg-[var(--brand-navy)]"
                style={{ width: `${aging.segments.currentPct}%` }}
                title={`Current Khata ${aging.segments.currentPct}%`}
              />
              <div
                className="h-full bg-[var(--accent-amber)]"
                style={{ width: `${aging.segments.aging8to15Pct}%` }}
                title={`8–15d ${aging.segments.aging8to15Pct}%`}
              />
              <div
                className="h-full bg-[var(--brand-crimson)]"
                style={{ width: `${aging.segments.overdue16PlusPct}%` }}
                title={`16d+ Overdue ${aging.segments.overdue16PlusPct}%`}
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-muted)] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[var(--accent-emerald)]" />
                Settled ({aging.segments.paidPct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[var(--brand-navy)]" />
                Current ({aging.segments.currentPct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[var(--accent-amber)]" />
                8–15d ({aging.segments.aging8to15Pct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[var(--brand-crimson)]" />
                16d+ ({aging.segments.overdue16PlusPct}%)
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[12px] tabular-nums">
          <div>
            <div className="text-[var(--text-muted)]">Overdue khata</div>
            <div className="text-[20px] font-bold text-[var(--brand-crimson)] mt-0.5">
              Rs {aging.overdueAmount.toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">{aging.overdueCount} invoices</div>
          </div>
          <div>
            <div className="text-[var(--text-muted)]">Open current bills</div>
            <div className="text-[20px] font-bold text-[var(--text-primary)] mt-0.5">
              Rs {aging.currentDueAmount.toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">{aging.currentDueCount} current</div>
          </div>
          <div>
            <div className="text-[var(--text-muted)]">Avg days to settle</div>
            <div className="text-[20px] font-bold text-[var(--text-primary)] mt-0.5">
              {aging.avgDaysToPay} days
            </div>
            <div className="text-[11px] text-[var(--accent-emerald)]">Karachi shop average turnaround</div>
          </div>
        </div>
      </section>

      {/* TAB 1: Invelo Master-Detail Invoice Desk */}
      {activeTab === 'desk' && (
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
                    onClick={() => setDeskFilter(f)}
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
                onChange={(e) => setDeskSearch(e.target.value)}
                placeholder="Search INV #, party, date (↑↓ browse · R receipt)..."
                className="w-full bg-transparent text-[12px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
              />
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[9.5px] font-mono text-[var(--text-muted)]">
                /
              </kbd>
            </div>

            <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
              {filteredDeskInvoices.map((inv) => {
                const st = aging.invoiceStatuses[inv.id];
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
                    onClick={() => setSelectedInvoiceId(inv.id)}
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
                      <div className="text-[13px] font-bold">
                        Rs {inv.subtotal.toLocaleString()}
                      </div>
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

                {/* Invelo 5-Step Lifecycle Stepper */}
                <div className="py-3 px-4 rounded-2xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between gap-1">
                    {lifecycleSteps.map((step, idx) => {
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
                          {idx < lifecycleSteps.length - 1 && (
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
                    onSubmit={handleQuickSettle}
                    className="p-3.5 rounded-2xl bg-[var(--bg-surface-subtle)] border border-[var(--border-strong)] flex flex-wrap items-center gap-2.5 text-[12px]"
                  >
                    <input
                      autoFocus
                      type="number"
                      min={1}
                      required
                      value={quickPayAmount}
                      onChange={(e) => setQuickPayAmount(e.target.value)}
                      placeholder="Amount received (Rs)"
                      className="flex-1 min-w-[140px] px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] tabular-nums"
                    />
                    <select
                      value={quickPayMethod}
                      onChange={(e) => setQuickPayMethod(e.target.value as 'Cash' | 'Bank')}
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
                      onClick={() => setPayingInvoiceId(null)}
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
                      onClick={() => setActiveReceipt(selectedInvoice)}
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
                      onClick={() => {
                        setPayingInvoiceId(selectedInvoice.id);
                        setQuickPayAmount(String(selectedStatusMeta?.balanceDue || 25000));
                      }}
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
      )}

      {/* TAB 2: Dual-Unit (pc/kg) Multi-Godam Fallback Invoice Builder */}
      {activeTab === 'builder' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form ref={builderFormRef} onSubmit={handleBuilderSubmit} className="lg:col-span-8 cadra-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--text-primary)]">
                <Receipt size={16} />
                <span>Create New Bill (Karachi Stock Check &amp; Per-Pc / Per-Kg)</span>
              </div>
              <button
                type="button"
                onClick={addDraftLine}
                title="Shortcut: F2"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[11.5px] font-medium cursor-pointer btn-press"
              >
                <Plus size={13} />
                <span>Add Line [F2]</span>
              </button>
            </div>

            {/* 1-Click Fast Party & Mode Presets + Hardware SKU Scanner */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-[var(--text-muted)] mr-1">1-Click Preset:</span>
                {customers.slice(0, 4).map((c) => {
                  const isCur = customerId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setCustomerId(c.id);
                        setPaymentMethod(c.isWalking ? 'Cash' : 'Credit');
                      }}
                      className={`px-2.5 py-1 rounded-full font-semibold cursor-pointer transition-colors ${
                        isCur
                          ? 'bg-[var(--brand-navy)] text-white'
                          : 'bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {c.isWalking ? 'Walking (Cash)' : `${c.name} (Khata)`}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] min-w-[200px]">
                <MagnifyingGlass size={13} className="text-[var(--text-muted)] shrink-0" />
                <input
                  type="text"
                  data-sku-scanner="true"
                  value={skuScanInput}
                  onChange={(e) => setSkuScanInput(e.target.value)}
                  onKeyDown={handleQuickSkuScan}
                  placeholder="Scan SKU / type code + Enter..."
                  aria-label="Quick scan or type SKU"
                  className="w-full bg-transparent text-[11.5px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
              <label className="block">
                <span className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                  Customer / Walking
                </span>
                <select
                  ref={builderCustomerRef}
                  autoFocus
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
                  value={
                    selectedBuilderCustomer?.isWalking && paymentMethod === 'Credit'
                      ? 'Cash'
                      : paymentMethod
                  }
                  onChange={(e) => setPaymentMethod(e.target.value as 'Cash' | 'Bank' | 'Credit')}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                >
                  <option value="Cash">Cash (Drawer)</option>
                  <option value="Bank">Bank Transfer</option>
                  {!selectedBuilderCustomer?.isWalking && (
                    <option value="Credit">Ledger Credit / Partial</option>
                  )}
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

              {paymentMethod === 'Credit' && !selectedBuilderCustomer?.isWalking && (
                <label className="block">
                  <span className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Agreed Due Date
                  </span>
                  <input
                    type="date"
                    value={dueDate}
                    min={date}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  />
                </label>
              )}
            </div>

            <div className="space-y-3">
              {lineCalculations.map(({ line, prod, availability, amounts }) => {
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
                        Avg Cost:{' '}
                        <strong className="text-[var(--text-primary)]">
                          Rs {prod?.avgCost.toLocaleString()}
                        </strong>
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

                    {availability && !availability.canFulfillFromSelected && (
                      <div className="p-2.5 rounded-xl bg-[var(--brand-crimson-soft)] border border-[var(--brand-crimson)]/35 space-y-2 text-[11.5px]">
                        <div className="flex items-start gap-1.5 font-semibold text-[var(--brand-crimson)]">
                          <Warning size={14} weight="fill" className="mt-0.5 shrink-0" />
                          <span>
                            Insufficient stock in {line.godam}: only {availability.availableInSelected} pcs available ({line.qty} requested, short by {availability.shortfall} pcs). Select another Godam below:
                          </span>
                        </div>
                        {availability.alternateGodams.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5 pl-5">
                            {availability.alternateGodams.map((alt) => (
                              <button
                                key={alt.godam}
                                type="button"
                                onClick={() => updateLine(line.key, { godam: alt.godam })}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer btn-press ${
                                  alt.available >= line.qty
                                    ? 'bg-[var(--brand-navy)] text-white'
                                    : 'bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)]'
                                }`}
                              >
                                Switch to {alt.godam} ({alt.available} pcs)
                              </button>
                            ))}
                            {availability.availableInSelected > 0 &&
                              availability.alternateGodams[0] &&
                              availability.alternateGodams[0].available >= availability.shortfall && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const alt = availability.alternateGodams[0];
                                    const keepQty = availability.availableInSelected;
                                    const remQty = line.qty - keepQty;
                                    const ratioKeep = keepQty / line.qty;
                                    setLines((prev) =>
                                      prev.flatMap((l) =>
                                        l.key === line.key
                                          ? [
                                              {
                                                ...l,
                                                qty: keepQty,
                                                weightKg:
                                                  l.unitMode === 'kg'
                                                    ? Number((l.weightKg * ratioKeep).toFixed(2))
                                                    : l.weightKg,
                                              },
                                              {
                                                ...l,
                                                key: `l-${Date.now()}-split`,
                                                godam: alt.godam,
                                                qty: remQty,
                                                weightKg:
                                                  l.unitMode === 'kg'
                                                    ? Number((l.weightKg * (1 - ratioKeep)).toFixed(2))
                                                    : l.weightKg,
                                              },
                                            ]
                                          : [l]
                                      )
                                    );
                                  }}
                                  className="px-2.5 py-1 rounded-full bg-[var(--accent-emerald)] text-white text-[11px] font-semibold cursor-pointer btn-press"
                                >
                                  Split: {availability.availableInSelected} ({line.godam}) + {availability.shortfall} ({availability.alternateGodams[0].godam})
                                </button>
                              )}
                          </div>
                        ) : (
                          <div className="pl-5 text-[11px] text-[var(--brand-crimson)]">
                            Zero stock remaining across G1–G5 for this SKU. Reduce quantity or record a stock intake batch first.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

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
                  disabled={hasInsufficientGodamLine || isSubmitting}
                  title="Shortcut: Ctrl+Enter"
                  className="px-4 py-2 rounded-full bg-[var(--brand-crimson)] hover:bg-[var(--brand-crimson-hover)] disabled:opacity-45 disabled:cursor-not-allowed text-white text-[12.5px] font-semibold cursor-pointer btn-press shadow-xs"
                >
                  {isSubmitting ? 'Saving...' : 'Post Invoice [Ctrl+Enter]'}
                </button>
              </div>
            </div>
          </form>

          <aside className="lg:col-span-4 cadra-card p-5 space-y-3">
            <h3 className="maxim-bar text-[14px] font-bold text-[var(--text-primary)]">
              Karachi Godam Stock Summary
            </h3>
            <p className="text-[12px] text-[var(--text-muted)] leading-relaxed">
              Every bill locks live Weighted Average Cost automatically and checks your selected
              Karachi store (G1–G5), offering 1-click switch or split if stock is in another godam.
            </p>
            <div className="space-y-2 text-[12px] pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Selected Account</span>
                <strong className="text-[var(--text-primary)]">{selectedBuilderCustomer?.name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">City / Route</span>
                <strong className="text-[var(--text-primary)]">{selectedBuilderCustomer?.city}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Total Lines</span>
                <strong className="text-[var(--text-primary)] tabular-nums">{lines.length}</strong>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 3: Accounts Receivable Aging */}
      {activeTab === 'aging' && (
        <section className="cadra-card p-5 space-y-3">
          <h2 className="maxim-bar text-[15px] font-bold text-[var(--text-primary)]">
            Party Khata Aging Exposure
          </h2>
          <div className="divide-y divide-[var(--border-subtle)]">
            {customers
              .filter((c) => !c.isWalking)
              .map((c) => {
                const bal = computeCustomerBalance(c, ledgerEntries);
                return (
                  <div
                    key={c.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px]"
                  >
                    <div>
                      <div className="font-bold text-[var(--text-primary)]">
                        {c.name} <span className="font-normal text-[var(--text-muted)]">· {c.city}</span>
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        Total billed Rs {bal.totalBilled.toLocaleString()} · Collected Rs{' '}
                        {bal.totalPaid.toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`font-bold tabular-nums ${
                          bal.netReceivable > 0
                            ? 'text-[var(--brand-crimson)]'
                            : 'text-[var(--accent-emerald)]'
                        }`}
                      >
                        Rs {bal.netReceivable.toLocaleString()}
                      </span>
                      {bal.netReceivable > 0 && (
                        <a
                          href={buildWhatsAppUrl(
                            `Umair Autos (Karachi) Account Update (${c.name}): Open balance due is Rs ${bal.netReceivable.toLocaleString()}. Kindly arrange payment. — S.M. Waleed: 0333-3018956`,
                            c.phone
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--brand-whatsapp)]/15 text-[11px] font-semibold text-[var(--accent-emerald)]"
                        >
                          <WhatsappLogo size={13} weight="fill" />
                          <span>Follow up</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* TAB 4: Khata & Payment Reminders */}
      {activeTab === 'reminders' && (
        <section className="cadra-card p-5 space-y-3">
          <h2 className="maxim-bar text-[15px] font-bold text-[var(--text-primary)]">
            Automated WhatsApp Khata Reminders
          </h2>
          <div className="divide-y divide-[var(--border-subtle)]">
            {invoices
              .filter((inv) => (aging.invoiceStatuses[inv.id]?.balanceDue ?? 0) > 0)
              .map((inv) => {
                const st = aging.invoiceStatuses[inv.id];
                const c = customers.find((x) => x.id === inv.customerId);
                return (
                  <div
                    key={inv.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px]"
                  >
                    <div className="flex items-center gap-2.5">
                      <Bell size={15} className="text-[var(--brand-crimson)] shrink-0" />
                      <div>
                        <div className="font-bold text-[var(--text-primary)]">
                          {inv.id} · {inv.customerName}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {st.ageDays} days old · Due Rs {st.balanceDue.toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <a
                      href={buildWhatsAppUrl(generateInvoiceWhatsAppText(inv), c?.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onShowToast(`Opened WhatsApp reminder for ${inv.id}`)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--brand-whatsapp)]/15 border border-[var(--brand-whatsapp)]/40 text-[11.5px] font-semibold text-[var(--accent-emerald)] self-start sm:self-auto"
                    >
                      <WhatsappLogo size={13} weight="fill" />
                      <span>Send Khata Reminder</span>
                    </a>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      <ReceiptModal
        invoice={activeReceipt}
        customerPhone={
          activeReceipt ? customers.find((x) => x.id === activeReceipt.customerId)?.phone : undefined
        }
        customerCity={
          activeReceipt ? customers.find((x) => x.id === activeReceipt.customerId)?.city : undefined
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
