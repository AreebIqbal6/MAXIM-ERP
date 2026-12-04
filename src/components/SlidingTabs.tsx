import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { PillElement, slidePill } from '../utils/pillMotion';

export interface SlidingTabItem<T extends string = string> {
  id: T;
  label: string;
  badge?: number;
}

interface SlidingTabsProps<T extends string> {
  items: SlidingTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  variant?: 'top-nav' | 'sub-tabs' | 'segment';
  className?: string;
}

export function SlidingTabs<T extends string>({
  items,
  activeId,
  onChange,
  variant = 'sub-tabs',
  className = '',
}: SlidingTabsProps<T>) {
  const boxRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<PillElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const isFirstRender = useRef(true);

  const syncPill = useCallback(
    (animate: boolean) => {
      const target = btnRefs.current[activeId];
      if (pillRef.current && boxRef.current && target) {
        slidePill(pillRef.current, boxRef.current, target, animate, 999);
      }
    },
    [activeId]
  );

  useLayoutEffect(() => {
    syncPill(!isFirstRender.current);
    isFirstRender.current = false;
  }, [syncPill, items.length]);

  useEffect(() => {
    const onResize = () => syncPill(false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [syncPill]);

  const trackClass =
    variant === 'top-nav'
      ? 'bg-[var(--bg-pill-track)] border border-[var(--border-subtle)] shadow-[var(--shadow-pill)] p-1'
      : 'bg-[var(--bg-subpill-track)] border border-[var(--border-subtle)] p-1';

  const pillLayerClass =
    variant === 'top-nav'
      ? 'bg-[var(--bg-active-pill)] text-[var(--text-active-pill)]'
      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-pill)]';

  const itemPadding =
    variant === 'top-nav'
      ? 'px-3.5 py-1.5 text-[13px]'
      : variant === 'segment'
        ? 'px-3 py-1 text-[12px]'
        : 'px-3.5 py-1.5 text-[12.5px]';

  const renderContent = (item: SlidingTabItem<T>) => (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span>{item.label}</span>
      {typeof item.badge === 'number' && item.badge > 0 && (
        <span className="inline-flex items-center justify-center min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-semibold tabular-nums leading-none bg-[var(--accent-coral)] text-white">
          {item.badge}
        </span>
      )}
    </span>
  );

  return (
    <div className={`max-w-full overflow-x-auto no-scrollbar rounded-full ${className}`}>
      <div
        ref={boxRef}
        role="tablist"
        className={`relative inline-flex items-center rounded-full select-none w-max ${trackClass}`}
      >
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              ref={(el) => {
                btnRefs.current[item.id] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(item.id)}
              className={`relative z-[1] rounded-full font-medium cursor-pointer transition-colors duration-150 whitespace-nowrap ${itemPadding} ${
                isActive
                  ? 'text-transparent'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {renderContent(item)}
            </button>
          );
        })}

        <div
          ref={pillRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-[2] inline-flex items-center rounded-full p-1 ${pillLayerClass}`}
        >
          {items.map((item) => (
            <div key={item.id} className={`rounded-full font-semibold shrink-0 ${itemPadding}`}>
              {renderContent(item)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
