import React from 'react';
import { Globe, MagnifyingGlass, Moon, Phone, Plus, Sun } from '@phosphor-icons/react';

interface FloatingDockProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onQuickInvoice: () => void;
  onShowToast: (msg: string) => void;
}

export const FloatingDock: React.FC<FloatingDockProps> = ({
  theme,
  onToggleTheme,
  onOpenSearch,
  onQuickInvoice,
  onShowToast,
}) => {
  const buttons = [
    {
      id: 'search',
      label: 'Search (Ctrl+K)',
      icon: <MagnifyingGlass size={16} />,
      onClick: onOpenSearch,
    },
    {
      id: 'add',
      label: 'Quick Invoice',
      icon: <Plus size={16} />,
      onClick: onQuickInvoice,
    },
    {
      id: 'call',
      label: 'Godam Dispatch',
      icon: <Phone size={16} />,
      onClick: () => onShowToast('Godams G1–G5 dispatch desk online'),
    },
    {
      id: 'theme',
      label: 'Theme',
      icon: theme === 'light' ? <Sun size={16} /> : <Moon size={16} />,
      onClick: onToggleTheme,
    },
    {
      id: 'sites',
      label: '5 Godams (G1–G5)',
      icon: <Globe size={16} />,
      onClick: () => onShowToast('Active sites: G1 Main · G2 Heavy · G3 Tanks · G4 HP · G5 Dispatch'),
    },
  ];

  return (
    <aside
      aria-label="Quick utilities"
      className="fixed left-3.5 top-1/2 -translate-y-1/2 z-30 hidden xl:flex flex-col items-center gap-1.5 py-2 px-1.5 rounded-full bg-[var(--bg-dock)] border border-white/10 shadow-[var(--shadow-dock)]"
    >
      {buttons.map((btn) => (
        <div key={btn.id} className="relative group">
          <button
            type="button"
            onClick={btn.onClick}
            aria-label={btn.label}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-dock)] hover:text-[var(--text-dock-active)] hover:bg-[var(--bg-dock-hover)] cursor-pointer btn-press"
          >
            {btn.icon}
          </button>
          <span className="pointer-events-none opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 absolute left-11 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-[var(--bg-dock)] text-white text-[11.5px] font-medium whitespace-nowrap shadow-[var(--shadow-tooltip)] border border-white/10">
            {btn.label}
          </span>
        </div>
      ))}
    </aside>
  );
};
