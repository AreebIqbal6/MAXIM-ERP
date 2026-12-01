import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Coins,
  CurrencyDollar,
  Factory,
  Funnel,
  Package,
  Receipt,
  TrendUp,
  Warehouse,
  ChartLineUp,
} from '@phosphor-icons/react';
import { useErpStore } from '../store/useErpStore';
import { getStockValuation } from '../engine/inventory';
import { computeCashDrawerSummary, computeCustomerBalance } from '../engine/ledger';
import { computeMonthlySummary } from '../engine/analytics';
import { YEARLY_REVENUE_SERIES, GODAMS_META } from '../data/seedData';
import { CashFlowBars, RevenueCostSpline, Sparkline } from '../components/Charts';
import { DispatchActivityHeatmap } from '../components/ActivityDotMatrix';
import { SlidingTabs } from '../components/SlidingTabs';
import { MainNavId } from '../components/TopNav';

interface DashboardViewProps {
  onNavigate: (nav: MainNavId) => void;
  onOpenTransfer: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenTransfer,
}) => {
  const { products, customers, suppliers, invoices, ledgerEntries, expenses, openingCash, openingBank, openingPayable } =
    useErpStore();
  const [chartMode, setChartMode] = useState<'revCost' | 'profit'>('revCost');

  const valuation = useMemo(() => getStockValuation(products), [products]);
  const drawer = useMemo(
    () => computeCashDrawerSummary(openingCash, openingBank, ledgerEntries, expenses),
    [openingCash, openingBank, ledgerEntries, expenses]
  );
  const totalReceivable = useMemo(
    () =>
      customers.reduce(
        (s, c) => s + computeCustomerBalance(c, ledgerEntries).netReceivable,
        0
      ),
    [customers, ledgerEntries]
  );
  const vendorPayable = useMemo(
    () => suppliers.reduce((s, v) => s + Math.max(0, v.totalBilled - v.totalPaid), 0),
    [suppliers]
  );
  const summary = useMemo(
    () =>
      computeMonthlySummary({
        invoices,
        products,
        customers,
        ledgerEntries,
        expenses,
        openingPayable: openingPayable + vendorPayable,
      }),
    [invoices, products, customers, ledgerEntries, expenses, openingPayable, vendorPayable]
  );

  const marginPct =
    summary.revenue > 0 ? ((summary.grossProfit / summary.revenue) * 100).toFixed(1) : '0.0';

  const chartSeries = useMemo(() => {
    if (chartMode === 'revCost') return YEARLY_REVENUE_SERIES;
    return YEARLY_REVENUE_SERIES.map((m) => ({
      month: m.month,
      rev: m.rev - m.cost,
      cost: Math.round((m.rev - m.cost) * 0.4),
    }));
  }, [chartMode]);

  return (
    <div className="space-y-4">
      {/* Row 1: Operations Hero + Cash Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-8 cadra-card relative overflow-hidden p-5 sm:p-6 flex flex-col justify-between min-h-[212px]">
          <img
            src="/brand/maxim-map-texture.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute -right-10 -bottom-8 w-80 opacity-[0.06] object-contain"
          />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="max-w-lg">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--brand-crimson)] mb-1.5">
                MAXIM THERMAL ENGINEERING · GODAMS G1–G5
              </div>
              <h2 className="maxim-bar text-[22px] sm:text-[26px] leading-[1.15] font-bold tracking-[-0.025em] text-[var(--text-primary)] mb-2">
                Radiator, Tank &amp; Heat Exchanger Control
              </h2>
              <p className="text-[13px] leading-relaxed text-[var(--text-secondary)] m-0">
                <strong className="font-semibold text-[var(--text-primary)]">
                  {invoices.length} invoices
                </strong>{' '}
                processed,{' '}
                <strong className="font-semibold text-[var(--text-primary)]">
                  {valuation.totalSkus} SKUs
                </strong>{' '}
                stocked across 5 godams.{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('ledgers')}
                  className="font-semibold text-[var(--brand-crimson)] hover:underline cursor-pointer"
                >
                  Rs {totalReceivable.toLocaleString()} open receivable.
                </button>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('invoices')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--brand-crimson)] hover:bg-[var(--brand-crimson-hover)] text-white text-[12px] font-semibold cursor-pointer btn-press shadow-xs"
              >
                <Receipt size={14} weight="bold" />
                <span>New Invoice</span>
              </button>
              <button
                type="button"
                onClick={onOpenTransfer}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--bg-surface)] text-[var(--accent-blue)] border border-[var(--border-strong)] text-[12px] font-semibold hover:bg-[var(--bg-surface-subtle)] cursor-pointer btn-press"
              >
                <Warehouse size={14} />
                <span>Transfer Godam</span>
              </button>
            </div>
          </div>

          {/* Godam Snapshot Bar */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-5 gap-2 pt-6">
            {valuation.byGodam.map((g) => {
              const meta = GODAMS_META.find((m) => m.id === g.godam);
              const shortLoc = meta?.name.split('·')[1]?.trim() ?? g.godam;
              return (
                <button
                  key={g.godam}
                  type="button"
                  onClick={() => onNavigate('stock')}
                  className="text-left p-2.5 rounded-xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-1 text-[10.5px] font-semibold text-[var(--text-muted)]">
                    <span>{g.godam}</span>
                    <span className="truncate font-normal text-[9.5px] opacity-80">{shortLoc}</span>
                  </div>
                  <div className="text-[14px] font-semibold text-[var(--text-primary)] tabular-nums mt-0.5">
                    {g.units} pcs
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)] tabular-nums truncate">
                    Rs {(g.amount / 1000).toFixed(0)}k
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-4 cadra-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[var(--text-secondary)]">
                <Coins size={15} />
                <span>Cash in Drawer</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('cash')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer btn-press"
              >
                <span>Drawer</span>
                <ArrowRight size={11} />
              </button>
            </div>

            <div className="flex flex-wrap items-baseline gap-2.5">
              <div className="text-[27px] leading-none font-semibold tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
                Rs {drawer.cashInDrawer.toLocaleString()}
              </div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-[10.5px] font-semibold tabular-nums">
                Bank Rs {drawer.bankBalance.toLocaleString()}
              </span>
            </div>
          </div>

          <CashFlowBars />
        </section>
      </div>

      {/* Row 2: 4 KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <article className="cadra-kpi-hero p-5 flex flex-col justify-between min-h-[132px]">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--text-kpi-hero-muted)]">
            <span className="w-5 h-5 rounded-full bg-[var(--bg-kpi-hero-chip)] flex items-center justify-center">
              <CurrencyDollar size={12} weight="bold" />
            </span>
            <span>Total Sales Revenue</span>
          </div>
          <div className="flex items-end justify-between gap-2 my-2">
            <div className="text-[22px] xl:text-[24px] leading-none font-semibold tracking-[-0.03em] tabular-nums whitespace-nowrap">
              Rs {summary.revenue.toLocaleString()}
            </div>
            <Sparkline points={[420, 510, 480, 620, 740, 890, 1003]} stroke="currentColor" />
          </div>
          <div className="text-[11px] font-medium text-[var(--text-kpi-hero-muted)] tabular-nums">
            Gross profit Rs {summary.grossProfit.toLocaleString()} ({marginPct}%)
          </div>
        </article>

        <article className="cadra-kpi-accent p-5 flex flex-col justify-between min-h-[132px]">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--text-kpi-accent-muted)]">
            <span className="w-5 h-5 rounded-full bg-[var(--bg-kpi-accent-chip)] flex items-center justify-center">
              <Package size={12} weight="bold" />
            </span>
            <span>Stock Evaluation</span>
          </div>
          <div className="flex items-end justify-between gap-2 my-2">
            <div className="text-[26px] leading-none font-semibold tracking-[-0.03em] tabular-nums">
              Rs {(valuation.totalAmount / 100000).toFixed(2)}L
            </div>
            <Sparkline points={[28, 30, 31, 33, 32, 34, 35]} stroke="var(--text-kpi-accent)" />
          </div>
          <div className="text-[11px] font-medium text-[var(--text-kpi-accent-muted)] tabular-nums">
            {valuation.totalUnits} units across G1–G5
          </div>
        </article>

        <article className="cadra-card p-5 flex flex-col justify-between min-h-[132px]">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--text-secondary)]">
            <span className="w-5 h-5 rounded-full bg-[var(--accent-coral-soft)] text-[var(--accent-coral)] flex items-center justify-center">
              <Factory size={12} weight="bold" />
            </span>
            <span>Accounts Receivable</span>
          </div>
          <div className="flex items-end justify-between gap-2 my-2">
            <div className="text-[26px] leading-none font-semibold tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
              Rs {totalReceivable.toLocaleString()}
            </div>
            <Sparkline points={[480, 520, 460, 410, 390, 350, 310]} stroke="var(--accent-coral)" />
          </div>
          <div className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
            Payables: Rs {summary.totalPayables.toLocaleString()}
          </div>
        </article>

        <article className="cadra-card p-5 flex flex-col justify-between min-h-[132px]">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--text-secondary)]">
            <span className="w-5 h-5 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] flex items-center justify-center">
              <TrendUp size={12} weight="bold" />
            </span>
            <span>Expenses &amp; Net</span>
          </div>
          <div className="flex items-end justify-between gap-2 my-2">
            <div className="text-[26px] leading-none font-semibold tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
              Rs {summary.expenses.toLocaleString()}
            </div>
            <Sparkline points={[22, 24, 21, 26, 25, 29, 31]} stroke="var(--accent-emerald)" />
          </div>
          <div className="text-[11px] font-medium text-[var(--accent-emerald)] tabular-nums">
            {expenses.length} recorded entries
          </div>
        </article>
      </div>

      {/* Row 3: Revenue Curve + Hot Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-8 cadra-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--text-primary)]">
              <ChartLineUp size={15} className="text-[var(--text-secondary)]" />
              <span>Annual Sales &amp; Cost Trend (PKR)</span>
            </div>

            <SlidingTabs
              variant="segment"
              activeId={chartMode}
              onChange={setChartMode}
              items={[
                { id: 'revCost', label: 'Sales & Cost' },
                { id: 'profit', label: 'Net Margin' },
              ]}
            />
          </div>
          <RevenueCostSpline data={chartSeries} height={195} maxY={1400} />
          <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)]">
            <DispatchActivityHeatmap invoices={invoices} />
          </div>
        </section>

        <section className="lg:col-span-4 cadra-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--text-primary)]">
                <Funnel size={15} className="text-[var(--text-secondary)]" />
                <span>Hot Products</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reporting')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer btn-press"
              >
                <span>Forecast</span>
                <ArrowRight size={11} />
              </button>
            </div>

            <div className="space-y-3.5">
              {summary.hotProducts.slice(0, 4).map((item, idx) => {
                const maxRev = summary.hotProducts[0]?.revenue || 1;
                const pct = Math.max(18, Math.round((item.revenue / maxRev) * 100));
                return (
                  <div key={item.productId}>
                    <div className="flex items-center justify-between gap-2 text-[12px] mb-1">
                      <div className="truncate font-medium text-[var(--text-primary)]">
                        {item.label}
                      </div>
                      <div className="font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                        {item.unitsSold} pcs
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: idx === 0 ? 'var(--accent-blue)' : 'var(--accent-emerald)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 mt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11.5px] text-[var(--text-muted)] tabular-nums">
            <span>Valuation Total</span>
            <span className="font-semibold text-[var(--text-primary)]">
              Rs {valuation.totalAmount.toLocaleString()}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
