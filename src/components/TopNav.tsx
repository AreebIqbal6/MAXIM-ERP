import React, { useLayoutEffect, useRef, useState } from 'react';
import { PillElement, slidePill } from '../ui';
import {
  Bell,
  BookOpen,
  CalendarBlank,
  ChartLineUp,
  CheckCircle,
  CheckSquare,
  Coins,
  FileText,
  House,
  MagnifyingGlass,
  Moon,
  Package,
  Plus,
  Sun,
  Warning,
} from '@phosphor-icons/react';

export type MainNavId =
  | 'dashboard'
  | 'approvals'
  | 'calendar'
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
  pendingApprovalsCount: number;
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
  pendingApprovalsCount,
  theme,
  onToggleTheme,
  onOpenSearch,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const navBoxRef = useRef<HTMLDivElement>(null);
  const navPillRef = useRef<PillElement>(null);
  const navBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const isFirstNavRender = useRef(true);

  useLayoutEffect(() => {
    const target = navBtnRefs.current[activeNav];
    if (navPillRef.current && navBoxRef.current && target) {
      slidePill(navPillRef.current, navBoxRef.current, target, !isFirstNavRender.current, 999);
      isFirstNavRender.current = false;
    }
  }, [activeNav]);

  const navItems: {
    id: MainNavId;
    label: string;
    icon: (active: boolean) => React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: 'dashboard',
      label: 'Overview',
      icon: (active) => <House size={16} weight={active ? 'fill' : 'regular'} />,
    },
    {
      id: 'approvals',
      label: 'Approvals',
      icon: (active) => <CheckSquare size={16} weight={active ? 'fill' : 'regular'} />,
      badge: pendingApprovalsCount,
    },
    {
      id: 'calendar',
      label: 'Calendar',
      icon: (active) => <CalendarBlank size={16} weight={active ? 'fill' : 'regular'} />,
    },
    {
      id: 'invoices',
      label: 'Invoices',
      icon: (active) => <FileText size={16} weight={active ? 'fill' : 'regular'} />,
    },
    {
      id: 'stock',
      label: 'Godams',
      icon: (active) => <Package size={16} weight={active ? 'fill' : 'regular'} />,
      badge: lowStockCount,
    },
    {
      id: 'ledgers',
      label: 'Ledgers',
      icon: (active) => <BookOpen size={16} weight={active ? 'fill' : 'regular'} />,
      badge: openReceivablesCount,
    },
    {
      id: 'cash',
      label: 'Cash',
      icon: (active) => <Coins size={16} weight={active ? 'fill' : 'regular'} />,
    },
    {
      id: 'reporting',
      label: 'Reports',
      icon: (active) => <ChartLineUp size={16} weight={active ? 'fill' : 'regular'} />,
    },
  ];

  return (
    <header className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 pt-3.5 pb-2.5 flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={() => onSelectNav('dashboard')}
        className="flex items-center gap-2.5 text-left cursor-pointer group shrink-0"
        aria-label="Maxim Thermal Engineering Overview"
      >
        <img
          src={theme === 'dark' ? '/brand/maxim-logo-dark.png' : '/brand/maxim-logo-cutout.png'}
          alt="Maxim Thermal Engineering"
          width={168}
          height={38}
          className="h-8 sm:h-9 w-auto object-contain transition-transform duration-150 group-active:scale-95"
        />
      </button>

      {/* Invelo-inspired Dark Floating Capsule Bar with Sliding Crimson Active Pill */}
      <nav aria-label="Primary navigation" className="hidden lg:block">
        <div
          ref={navBoxRef}
          className="relative flex items-center gap-1 p-1.5 rounded-full bg-[var(--brand-navy)] dark:bg-[#191d27] border border-white/10 shadow-[var(--shadow-pill)]"
        >
          <div
            ref={navPillRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-[var(--brand-crimson)]"
            style={{ clipPath: 'inset(0 100% 0 0 round 999px)' }}
          />
          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  navBtnRefs.current[item.id] = el;
                }}
                type="button"
                onClick={() => onSelectNav(item.id)}
                title={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`relative z-10 h-8 rounded-full flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer transition-colors ${
                  isActive
                    ? 'px-3.5 text-white'
                    : 'px-2.5 text-slate-300 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  {item.icon(isActive)}
                  {isActive && <span>{item.label}</span>}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`min-w-[16px] h-[16px] px-1 rounded-full text-[9.5px] font-bold flex items-center justify-center tabular-nums leading-none ${
                      isActive
                        ? 'bg-white/25 text-white'
                        : 'bg-[var(--brand-crimson)] text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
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
          {(lowStockCount > 0 || openReceivablesCount > 0 || pendingApprovalsCount > 0) && (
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
                  onSelectNav('approvals');
                  setNotifOpen(false);
                }}
                className="w-full text-left flex items-start gap-2.5 p-2 rounded-xl hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
              >
                <CheckSquare size={15} weight="fill" className="text-[var(--accent-blue)] mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium text-[var(--text-primary)]">
                    {pendingApprovalsCount} pending owner approvals
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Review discounts, bilty vouchers &amp; stock write-offs
                  </div>
                </div>
              </button>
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
          className={`w-9 h-9 rounded-full border flex items-center justify-center text-[11.5px] font-bold cursor-pointer btn-press ${
            activeNav === 'setup'
              ? 'bg-[var(--brand-crimson)] text-white border-[var(--brand-crimson)]'
              : 'bg-[var(--brand-navy)] text-white border-[var(--border-subtle)]'
          }`}
        >
          MT
        </button>
      </div>
    </header>
  );
};
