import React from 'react';

export const NotFoundView: React.FC<{ onGoHome: () => void }> = ({ onGoHome }) => (
  <div className="cadra-card p-10 text-center max-w-md mx-auto my-12 space-y-3">
    <div className="text-[36px] font-semibold tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
      404
    </div>
    <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
      Route not found in Radiator Factory ERP
    </h2>
    <p className="text-[12.5px] text-[var(--text-muted)]">
      The requested module path does not exist. Return to the Operations Dashboard.
    </p>
    <button
      type="button"
      onClick={onGoHome}
      className="px-4 py-2 rounded-full bg-[var(--bg-active-pill)] text-[var(--text-active-pill)] text-[12.5px] font-medium cursor-pointer btn-press"
    >
      Back to Dashboard
    </button>
  </div>
);
