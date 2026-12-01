import React, { useState } from 'react';
import {
  Bell,
  MagnifyingGlass,
  Moon,
  Plus,
  Sun,
  Warning,
  CheckCircle,
} from '@phosphor-icons/react';
import { SlidingTabItem, SlidingTabs } from './SlidingTabs';

export type MainNavId =
  | 'dashboard'
  | 'invoices'
  | 'stock'
  | 'ledgers'
  | 'cash'
  | 'reporting'
  | 'setup';

interface TopNavProps {
  activeNav: MainNavId;
  onSelectNav: (id: MainNavId) => void;
  onQuickInvoice: () => void;
  lowStockCount: number;
  openReceivablesCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeNav,
  onSelectNav,
  onQuickInvoice,
  lowStockCount,
  openReceivablesCount,
  theme,
  onToggleTheme,
  onOpenSearch,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);

  const navItems: SlidingTabItem<MainNavId>[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'invoices', label: 'Invoices' },
    { id: 'stock', label: 'Stock', badge: lowStockCount },
    { id: 'ledgers', label: 'Ledgers', badge: openReceivablesCount },
    { id: 'cash', label: 'Cash & Expenses' },
    { id: 'reporting', label: 'Reporting' },
    { id: 'setup', label: 'Setup' },
  ];

  return (
    <header className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 pt-3.5 pb-2 flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={() => onSelectNav('dashboard')}
        className="flex items-center gap-2.5 text-left cursor-pointer group shrink-0"
        aria-label="Maxim Thermal Engineering Dashboard"
      >
        <img
          src={theme === 'dark' ? '/brand/maxim-logo-dark.png' : '/brand/maxim-logo-cutout.png'}
          alt="Maxim Thermal Engineering"
          width={168}
          height={38}
          className="h-8 sm:h-9 w-auto object-contain transition-transform duration-150 group-active:scale-95"
        />
      </button>

      <nav aria-label="Primary navigation" className="hidden lg:flex justify-center min-w-0">
        <SlidingTabs
          items={navItems}
          activeId={activeNav}
          onChange={onSelectNav}
          variant="top-nav"
        />
      </nav>

      <div className="flex items-center gap-2 shrink-0 relative">
        <button
          type="button"
          onClick={onQuickInvoice}
          className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--brand-crimson)] hover:bg-[var(--brand-crimson-hover)] text-white text-[12px] font-semibold shadow-[var(--shadow-pill)] cursor-pointer btn-press"
        >
          <Plus size={14} weight="bold" />
          <span>New Invoice</span>
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search (Ctrl+K)"
          className="xl:hidden w-9 h-9 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[var(--shadow-pill)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer btn-press"
        >
          <MagnifyingGlass size={16} />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          className="xl:hidden w-9 h-9 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[var(--shadow-pill)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer btn-press"
        >
          {theme === 'light' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <button
          type="button"
          onClick={() => setNotifOpen((v) => !v)}
          aria-label="Notifications"
          className="relative w-9 h-9 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[var(--shadow-pill)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer btn-press"
        >
          <Bell size={17} />
          {(lowStockCount > 0 || openReceivablesCount > 0) && (
            <span className="absolute top-2 right-2.5 w-1.5 h-1.5 rounded-full bg-[var(--brand-crimson)]" />
          )}
        </button>

        {notifOpen && (
          <div className="absolute right-0 top-11 z-40 w-80 cadra-card p-3.5 shadow-[var(--shadow-tooltip)]">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border-subtle)]">
              <span className="text-[12.5px] font-semibold text-[var(--text-primary)]">
                Maxim Plant &amp; Ledger Alerts
              </span>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="space-y-2 text-[12px]">
              <button
                type="button"
                onClick={() => {
                  onSelectNav('stock');
                  setNotifOpen(false);
                }}
                className="w-full text-left flex items-start gap-2.5 p-2 rounded-xl hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
              >
                <Warning size={15} weight="fill" className="text-[var(--brand-crimson)] mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium text-[var(--text-primary)]">
                    {lowStockCount} SKUs at or below reorder point
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Check Godams G1–G5 and intake batches
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectNav('ledgers');
                  setNotifOpen(false);
                }}
                className="w-full text-left flex items-start gap-2.5 p-2 rounded-xl hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
              >
                <CheckCircle size={15} weight="fill" className="text-[var(--accent-emerald)] mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium text-[var(--text-primary)]">
                    {openReceivablesCount} customer ledgers with receivable balance
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Update Cash, Bank receipts, or send WhatsApp reminder
                  </div>
                </div>
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => onSelectNav('setup')}
          title="Operator Role, Backup & System Setup"
          aria-label="Operator Role & System Setup"
          className="w-9 h-9 rounded-full bg-[var(--brand-navy)] text-white border border-[var(--border-subtle)] flex items-center justify-center text-[11.5px] font-bold cursor-pointer btn-press"
        >
          MT
        </button>
      </div>
    </header>
  );
};
