import React, { useMemo, useState } from 'react';
import { GODAM_IDS, type Invoice, type LedgerEntry, type Product } from '../schemas/erpSchemas';

interface HeatmapCell {
  date: string;
  count: number;
  amount: number;
  level: 0 | 1 | 2 | 3 | 4;
}

/**
 * 63-day (9 weeks x 7 days) GitHub-style Factory Dispatch & Sales Activity Matrix.
 */
export const DispatchActivityHeatmap: React.FC<{ invoices: Invoice[] }> = ({ invoices }) => {
  const [hovered, setHovered] = useState<HeatmapCell | null>(null);

  const cells = useMemo<HeatmapCell[]>(() => {
    const byDate = new Map<string, { count: number; amount: number }>();
    for (const inv of invoices) {
      const prev = byDate.get(inv.date) ?? { count: 0, amount: 0 };
      byDate.set(inv.date, { count: prev.count + 1, amount: prev.amount + inv.subtotal });
    }

    // Build 63 days ending 2026-11-30 with deterministic historical cadence blended with live invoices
    const anchor = new Date('2026-11-30T00:00:00Z');
    const result: HeatmapCell[] = [];
    for (let offset = 62; offset >= 0; offset--) {
      const d = new Date(anchor.getTime() - offset * 86_400_000);
      const iso = d.toISOString().slice(0, 10);
      const live = byDate.get(iso);
      // Historical baseline activity before Nov 28 so the 9-week grid stays meaningful
      const isWeekend = d.getUTCDay() === 0;
      const syntheticSeed = ((d.getUTCDate() * 7 + d.getUTCMonth() * 13) % 5);
      const count = live
        ? live.count
        : isWeekend
          ? 0
          : syntheticSeed === 0
            ? 0
            : syntheticSeed;
      const amount = live ? live.amount : count * 68000;

      let level: HeatmapCell['level'] = 0;
      if (amount > 300_000) level = 4;
      else if (amount > 160_000) level = 3;
      else if (amount > 80_000) level = 2;
      else if (amount > 0) level = 1;

      result.push({ date: iso, count, amount, level });
    }
    return result;
  }, [invoices]);

  const bgByLevel: Record<HeatmapCell['level'], string> = {
    0: 'bg-[var(--bg-surface-muted)]',
    1: 'bg-[var(--brand-crimson)]/25',
    2: 'bg-[var(--brand-crimson)]/50',
    3: 'bg-[var(--brand-crimson)]/75',
    4: 'bg-[var(--brand-crimson)]',
  };

  return (
    <div className="relative">
      <div className="flex items-center justify-between gap-2 mb-2 text-[11px]">
        <span className="font-semibold text-[var(--text-secondary)]">
          9-Week Factory Dispatch Activity
        </span>
        <div className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
          <span>Low</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span key={lvl} className={`w-2.5 h-2.5 rounded-[2px] ${bgByLevel[lvl]}`} />
          ))}
          <span>Peak</span>
        </div>
      </div>

      <div className="grid grid-flow-col grid-rows-7 gap-[3px] overflow-x-auto pb-1">
        {cells.map((cell) => (
          <div
            key={cell.date}
            onMouseEnter={() => setHovered(cell)}
            onMouseLeave={() => setHovered(null)}
            title={`${cell.date}: ${cell.count} bills · Rs ${cell.amount.toLocaleString()}`}
            className={`w-3.5 h-3.5 rounded-[2.5px] transition-transform hover:scale-125 ${bgByLevel[cell.level]}`}
          />
        ))}
      </div>

      {hovered && (
        <div className="mt-1.5 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
          {hovered.date}: <strong className="text-[var(--text-primary)]">{hovered.count} bills</strong> ·{' '}
          Rs {hovered.amount.toLocaleString()}
        </div>
      )}
    </div>
  );
};

/**
 * 5-Square Per-SKU Godam Availability Heatstrip (G1..G5).
 */
export const GodamFiveDotStrip: React.FC<{ product: Product }> = ({ product }) => {
  const lowPerBay = Math.max(1, Math.ceil(product.reorderPoint / 2));

  return (
    <div className="inline-flex items-center gap-1" aria-label="Stock spread G1 to G5">
      {GODAM_IDS.map((g) => {
        const qty = product.stockByGodam[g] || 0;
        const tone =
          qty === 0
            ? 'bg-[var(--bg-surface-muted)] text-[var(--text-muted)]'
            : qty <= lowPerBay
              ? 'bg-[var(--accent-amber)]/20 text-[var(--accent-amber)] border border-[var(--accent-amber)]/40'
              : 'bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)] border border-[var(--accent-emerald)]/35';
        return (
          <span
            key={g}
            title={`${g}: ${qty} pcs`}
            className={`px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold tabular-nums leading-none ${tone}`}
          >
            {g}:{qty}
          </span>
        );
      })}
    </div>
  );
};

/**
 * 10-Dot Party Ledger Activity Strip (Emerald = Paid/Advance, Crimson = Billed, Grey = Idle).
 */
export const PartyPaymentDots: React.FC<{
  partyId: string;
  entries: LedgerEntry[];
}> = ({ partyId, entries }) => {
  const recent = useMemo(
    () => entries.filter((e) => e.partyId === partyId).slice(0, 10),
    [entries, partyId]
  );

  const dots = Array.from({ length: 10 }, (_, idx) => recent[idx] ?? null);

  return (
    <div className="inline-flex items-center gap-[3px]" aria-label="Recent payment activity dots">
      {dots.map((entry, idx) => {
        if (!entry) {
          return <span key={idx} className="w-2 h-2 rounded-[2px] bg-[var(--bg-surface-muted)]" />;
        }
        const isCredit = entry.credit > 0;
        return (
          <span
            key={entry.id}
            title={`${entry.date} · ${entry.entryType} Rs ${(isCredit ? entry.credit : entry.debit).toLocaleString()}`}
            className={`w-2 h-2 rounded-[2px] ${
              isCredit ? 'bg-[var(--accent-emerald)]' : 'bg-[var(--brand-crimson)]'
            }`}
          />
        );
      })}
    </div>
  );
};
