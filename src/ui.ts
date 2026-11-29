import gsap from 'gsap';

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
 * Slides a full-size active tab layer clipped to the target tab bounds.
 * Leading edge moves ahead (0.36s power3.out) and trailing edge catches up (0.55s power3.inOut).
 */
export function slidePill(
  pill: PillElement | null,
  box: HTMLElement | null,
  target: HTMLElement | null,
  animate = true,
  round = 999
): void {
  if (!pill || !box || !target) return;

  const W = box.scrollWidth;
  const H = box.scrollHeight;
  const to: PillEdges = {
    l: target.offsetLeft,
    t: target.offsetTop,
    r: W - (target.offsetLeft + target.offsetWidth),
    b: H - (target.offsetTop + target.offsetHeight),
  };

  const clip = (e: PillEdges) =>
    `inset(${e.t}px ${e.r}px ${e.b}px ${e.l}px round ${round}px)`;

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!animate || !pill.__st || reducedMotion) {
    pill.__st = { ...to };
    gsap.set(pill, { clipPath: clip(pill.__st) });
    return;
  }

  const st = pill.__st;
  const fwd = to.l > st.l;
  const [lead, trail]: [keyof PillEdges, keyof PillEdges] = fwd ? ['r', 'l'] : ['l', 'r'];
  const draw = () => gsap.set(pill, { clipPath: clip(st) });

  gsap.killTweensOf(st);
  st.t = to.t;
  st.b = to.b;

  gsap.to(st, {
    [lead]: to[lead],
    duration: 0.36,
    ease: 'power3.out',
    onUpdate: draw,
  });
  gsap.to(st, {
    [trail]: to[trail],
    duration: 0.55,
    ease: 'power3.inOut',
    onUpdate: draw,
  });
}

export function countUp(
  el: HTMLElement | null,
  to: number,
  format: (val: number) => string,
  from?: number,
  duration = 0.55
): void {
  if (!el) return;
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reducedMotion) {
    el.textContent = format(to);
    return;
  }

  const startVal = from ?? to * 0.55;
  const state = { val: startVal };
  gsap.killTweensOf(state);
  gsap.to(state, {
    val: to,
    duration,
    ease: 'power3.out',
    onUpdate: () => {
      el.textContent = format(state.val);
    },
  });
}
