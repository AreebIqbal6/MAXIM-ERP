import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useErpStore } from './store/useErpStore';
import { getTotalStock } from './engine/inventory';
import { computeCustomerBalance } from './engine/ledger';
import { MainNavId, TopNav } from './components/TopNav';
import { FloatingDock } from './components/FloatingDock';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { VersionGate } from './components/VersionGate';
import { PageHeader } from './components/PageHeader';
import { AppModals, ModalType } from './components/AppModals';

const DashboardView = lazy(() =>
  import('./views/DashboardView').then((m) => ({ default: m.DashboardView }))
);
const InventoryView = lazy(() =>
  import('./views/InventoryView').then((m) => ({ default: m.InventoryView }))
);
const InvoiceView = lazy(() =>
  import('./views/InvoiceView').then((m) => ({ default: m.InvoiceView }))
);
const LedgerView = lazy(() =>
  import('./views/LedgerView').then((m) => ({ default: m.LedgerView }))
);
const CashExpenseView = lazy(() =>
  import('./views/CashExpenseView').then((m) => ({ default: m.CashExpenseView }))
);
const ReportingView = lazy(() =>
  import('./views/ReportingView').then((m) => ({ default: m.ReportingView }))
);
const SetupOpeningView = lazy(() =>
  import('./views/SetupOpeningView').then((m) => ({ default: m.SetupOpeningView }))
);
const NotFoundView = lazy(() =>
  import('./views/NotFoundView').then((m) => ({ default: m.NotFoundView }))
);

const NAV_PATHS: Record<MainNavId, string> = {
  dashboard: '/',
  invoices: '/invoices',
  stock: '/stock',
  ledgers: '/ledgers',
  cash: '/cash',
  reporting: '/reporting',
  setup: '/setup',
};

function resolveNavFromPath(pathname: string): MainNavId | '404' {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const entry = (Object.entries(NAV_PATHS) as [MainNavId, string][]).find(([, p]) => p === clean);
  return entry ? entry[0] : '404';
}

export function App() {
  const { products, customers, ledgerEntries } = useErpStore();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('cadra_radiator_theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [routeState, setRouteState] = useState<MainNavId | '404'>(() =>
    resolveNavFromPath(window.location.pathname)
  );
  const [modal, setModal] = useState<ModalType>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('cadra_radiator_theme', theme);
    } catch {
      // ignore storage failure
    }
  }, [theme]);

  useEffect(() => {
    const onPop = () => setRouteState(resolveNavFromPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setModal('search');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigate = (nav: MainNavId) => {
    setRouteState(nav);
    const targetPath = NAV_PATHS[nav];
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3200);
  };

  const lowStockCount = useMemo(
    () => products.filter((p) => getTotalStock(p) <= p.reorderPoint).length,
    [products]
  );

  const totalUnits = useMemo(
    () => products.reduce((s, p) => s + getTotalStock(p), 0),
    [products]
  );

  const openReceivablesCount = useMemo(
    () =>
      customers.filter((c) => computeCustomerBalance(c, ledgerEntries).netReceivable > 0).length,
    [customers, ledgerEntries]
  );

  const activeNav: MainNavId = routeState === '404' ? 'dashboard' : routeState;

  const headerMap: Record<MainNavId, { breadcrumbs: string[]; title: string }> = {
    dashboard: { breadcrumbs: ['Maxim Thermal', 'Operations'], title: 'Dashboard' },
    invoices: { breadcrumbs: ['Maxim Thermal', 'Billing', 'Invoices'], title: 'Invoices & Dispatch' },
    stock: { breadcrumbs: ['Maxim Thermal', 'Inventory', 'Godams G1–G5'], title: 'Stock & Godams' },
    ledgers: { breadcrumbs: ['Maxim Thermal', 'Accounting', 'Ledgers'], title: 'Auto-Ledgers' },
    cash: { breadcrumbs: ['Maxim Thermal', 'Cash Drawer', 'Expenses'], title: 'Cash & Expenses' },
    reporting: { breadcrumbs: ['Maxim Thermal', 'Reporting', 'Analytics'], title: 'Reporting & Forecasting' },
    setup: { breadcrumbs: ['Maxim Thermal', 'System', 'Opening Setup'], title: 'Opening Setup' },
  };

  const mobileSecondaryItems: { id: MainNavId; label: string }[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'invoices', label: 'Invoices' },
    { id: 'stock', label: 'Godams' },
    { id: 'ledgers', label: 'Ledgers' },
    { id: 'cash', label: 'Cash' },
    { id: 'reporting', label: 'Reporting' },
    { id: 'setup', label: 'Setup' },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-24 lg:pb-14">
      <OfflineIndicator />

      <TopNav
        activeNav={activeNav}
        onSelectNav={navigate}
        onQuickInvoice={() => navigate('invoices')}
        lowStockCount={lowStockCount}
        openReceivablesCount={openReceivablesCount}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        onOpenSearch={() => setModal('search')}
      />

      {/* Secondary horizontal strip for quick access to Reporting & Setup on mobile */}
      <div className="lg:hidden px-4 py-1.5 overflow-x-auto no-scrollbar flex items-center gap-1.5 no-print">
        {mobileSecondaryItems.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => navigate(m.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors ${
              routeState === m.id
                ? 'bg-[var(--bg-active-pill)] text-[var(--text-active-pill)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <FloatingDock
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        onOpenSearch={() => setModal('search')}
        onQuickInvoice={() => navigate('invoices')}
        onShowToast={showToast}
      />

      <main id="main-content" className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 xl:pl-16 pt-2">
        <Suspense
          fallback={
            <div className="cadra-card p-6 text-[13px] text-[var(--text-muted)]">
              Loading module...
            </div>
          }
        >
          {routeState === '404' ? (
            <NotFoundView onGoHome={() => navigate('dashboard')} />
          ) : (
            <>
              <PageHeader
                breadcrumbs={headerMap[activeNav].breadcrumbs}
                title={headerMap[activeNav].title}
                lowStockCount={lowStockCount}
                totalUnits={totalUnits}
              />

              {routeState === 'dashboard' && (
                <DashboardView
                  onNavigate={navigate}
                  onOpenTransfer={() => setModal('transfer')}
                />
              )}
              {routeState === 'invoices' && <InvoiceView onShowToast={showToast} />}
              {routeState === 'stock' && (
                <InventoryView
                  onOpenTransfer={() => setModal('transfer')}
                  onShowToast={showToast}
                />
              )}
              {routeState === 'ledgers' && <LedgerView onShowToast={showToast} />}
              {routeState === 'cash' && <CashExpenseView onShowToast={showToast} />}
              {routeState === 'reporting' && <ReportingView onShowToast={showToast} />}
              {routeState === 'setup' && <SetupOpeningView onShowToast={showToast} />}
            </>
          )}
        </Suspense>
      </main>

      <MobileBottomNav activeNav={activeNav} onSelectNav={navigate} />
      <VersionGate />

      <AppModals
        modal={modal}
        onClose={() => setModal(null)}
        onNavigate={navigate}
        onShowToast={showToast}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-5 right-4 sm:right-5 z-50 px-4 py-2.5 rounded-full bg-[var(--brand-navy)] text-white text-[12px] font-semibold shadow-[var(--shadow-dock)] border border-white/15"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
