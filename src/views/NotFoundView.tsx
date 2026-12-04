import React from 'react';
import { MainNavId } from '../components/TopNav';

export const NotFoundView: React.FC<{
  onGoHome: () => void;
  onNavigate?: (nav: MainNavId) => void;
}> = ({ onGoHome, onNavigate }) => (
  <div className="cadra-card p-10 text-center max-w-md mx-auto my-12 space-y-4">
    <img
      src="/brand/umair-autos-mark-192.png"
      alt="Umair Autos"
      width={48}
      height={48}
      className="w-12 h-12 mx-auto rounded-xl object-contain"
    />
    <div className="text-[36px] font-semibold tracking-[-0.03em] text-[var(--text-primary)] tabular-nums leading-none">
      404
    </div>
    <h1 className="text-[17px] font-bold text-[var(--text-primary)]">
      Page Not Found — Umair Autos ERP
    </h1>
    <p className="text-[12.5px] text-[var(--text-muted)]">
      This screen path does not exist in the Umair Autos Karachi shop system. Choose a quick link below to return.
    </p>
    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
      <button
        type="button"
        onClick={onGoHome}
        className="px-4 py-2 rounded-full bg-[var(--bg-active-pill)] text-[var(--text-active-pill)] text-[12.5px] font-medium cursor-pointer btn-press"
      >
        Back to Home
      </button>
      {onNavigate && (
        <>
          <button
            type="button"
            onClick={() => onNavigate('invoices')}
            className="px-3.5 py-2 rounded-full bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[12px] font-medium cursor-pointer btn-press"
          >
            Bills &amp; Invoices
          </button>
          <button
            type="button"
            onClick={() => onNavigate('stock')}
            className="px-3.5 py-2 rounded-full bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] text-[12px] font-medium cursor-pointer btn-press"
          >
            Karachi Stock
          </button>
        </>
      )}
    </div>
  </div>
);
