export interface PillEdges {
  l: number;
  t: number;
  r: number;
  b: number;
}

export interface PillElement extends HTMLDivElement {
  __st?: PillEdges;
}

/**
 * Slides an active tab pill layer clipped to the target tab bounds using GPU-accelerated
 * native CSS clip-path transitions — zero JS frame loops or heavy tweening dependencies.
 */
export function slidePill(
  pill: PillElement | null,
  box: HTMLElement | null,
  target: HTMLElement | null,
  animate = true,
  round = 999
): void {
  if (!pill || !box || !target) return;

  const w = box.scrollWidth;
  const h = box.scrollHeight;
  const to: PillEdges = {
    l: target.offsetLeft,
    t: target.offsetTop,
    r: w - (target.offsetLeft + target.offsetWidth),
    b: h - (target.offsetTop + target.offsetHeight),
  };

  const clip = `inset(${to.t}px ${to.r}px ${to.b}px ${to.l}px round ${round}px)`;
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  pill.style.transition =
    !animate || !pill.__st || reducedMotion
      ? 'none'
      : 'clip-path 320ms cubic-bezier(0.22, 1, 0.36, 1)';
  pill.__st = to;
  pill.style.clipPath = clip;
}
