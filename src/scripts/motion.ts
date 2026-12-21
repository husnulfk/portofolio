// Motion primitives for Astro: Lenis smooth scroll, light GSAP entrances, and GPU-composited micro-interactions.
import Lenis from 'lenis';
import { gsap } from 'gsap';

export const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const EASE_UI = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isFinePointer = (): boolean =>
  typeof window !== 'undefined' &&
  window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/**
 * Smooth scrolling via Lenis (autoRaf + Astro View Transitions cleanup).
 */
export function initSmoothScroll(): () => void {
  if (typeof window === 'undefined' || prefersReducedMotion()) {
    return () => {};
  }

  const lenis = new Lenis({
    autoRaf: true,
    anchors: true,
    stopInertiaOnNavigate: true,
    duration: 1.05,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  });

  return () => {
    lenis.destroy();
  };
}

/**
 * Light GSAP page entrance inside <main>:
 * - GSAP-style masked word reveal on [data-hero-word] + crisp orange dot drop-in on [data-hero-dot]
 * - Staggered rise on [data-enter] blocks
 * Uses gsap.context() so Astro View Transitions tear down cleanly with zero leaked tweens.
 */
export function initPageEntrance(): () => void {
  if (typeof window === 'undefined' || prefersReducedMotion()) {
    return () => {};
  }

  const main = document.getElementById('main-content');
  if (!main) return () => {};

  const heroWords = Array.from(main.querySelectorAll<HTMLElement>('[data-hero-word]'));
  const heroDot = main.querySelector<HTMLElement>('[data-hero-dot]');
  const targets = Array.from(main.querySelectorAll<HTMLElement>('[data-enter]'));
  if (heroWords.length === 0 && !heroDot && targets.length === 0) return () => {};

  const ctx = gsap.context(() => {
    const tl = gsap.timeline();

    if (heroWords.length > 0) {
      tl.from(heroWords, {
        yPercent: 115,
        rotate: 2.2,
        opacity: 0.001,
        transformOrigin: 'left bottom',
        duration: 0.78,
        ease: 'power4.out',
        stagger: 0.055,
        clearProps: 'transform,opacity',
      });
    }

    if (heroDot) {
      tl.from(
        heroDot,
        {
          scale: 0,
          y: -12,
          opacity: 0,
          duration: 0.52,
          ease: 'back.out(2.2)',
          clearProps: 'y',
        },
        heroWords.length > 0 ? '-=0.52' : 0
      );

      // Smooth noticeable fade idle after the drop-in settles (kept separate from tl so tl stays finite)
      gsap.to(heroDot, {
        opacity: 0.12,
        duration: 1.35,
        delay: 0.95,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      });
    }

    if (targets.length > 0) {
      tl.from(
        targets,
        {
          y: 12,
          opacity: 0,
          duration: 0.48,
          ease: 'power3.out',
          stagger: 0.055,
          clearProps: 'transform,opacity',
        },
        heroWords.length > 0 ? '-=0.45' : 0
      );
    }
  }, main);

  return () => {
    ctx.revert();
  };
}

/**
 * 12. Interruptible WAAPI helper: cancels any running animation with the same
 * tag on the element, capturing its current visual state via getBoundingClientRect
 * before starting the next transition.
 */
const runningAnims = new WeakMap<Element, Map<string, Animation>>();

export function runInterruptible(
  el: HTMLElement,
  tag: string,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions
): Animation | null {
  if (prefersReducedMotion()) return null;

  let map = runningAnims.get(el);
  if (!map) {
    map = new Map();
    runningAnims.set(el, map);
  }
  const prev = map.get(tag);
  if (prev) {
    prev.cancel();
    map.delete(tag);
  }

  const anim = el.animate(keyframes, { fill: 'none', ...options });
  map.set(tag, anim);
  const cleanup = () => {
    if (map?.get(tag) === anim) map.delete(tag);
  };
  anim.addEventListener('finish', cleanup, { once: true });
  anim.addEventListener('cancel', cleanup, { once: true });
  return anim;
}

/**
 * 10 & 12. Interruptible FLIP (First, Last, Invert, Play).
 * Captures current live visual rects (even mid-flight), executes DOM mutation,
 * then animates each moved element from its visual delta back to 0.
 */
export function flipElements(
  elements: HTMLElement[],
  mutate: () => void,
  options: { duration?: number; easing?: string; scale?: boolean } = {}
): void {
  const { duration = 320, easing = EASE_OUT, scale = false } = options;

  if (prefersReducedMotion() || elements.length === 0) {
    mutate();
    return;
  }

  // First: measure live visual rects BEFORE cancelling any in-flight FLIP
  const firstRects = new Map<HTMLElement, DOMRect>();
  for (const el of elements) {
    if (el.offsetParent !== null) {
      firstRects.set(el, el.getBoundingClientRect());
    }
  }

  // Cancel existing FLIP animations so layout measurements after mutate are exact
  for (const el of elements) {
    runningAnims.get(el)?.get('flip')?.cancel();
  }

  mutate();

  // Last + Invert + Play
  for (const el of elements) {
    if (el.offsetParent === null) continue;
    const first = firstRects.get(el);
    if (!first) continue;
    const last = el.getBoundingClientRect();
    const dx = first.left - last.left;
    const dy = first.top - last.top;
    const sx = scale && last.width > 0 ? first.width / last.width : 1;
    const sy = scale && last.height > 0 ? first.height / last.height : 1;

    if (
      Math.abs(dx) < 0.5 &&
      Math.abs(dy) < 0.5 &&
      Math.abs(sx - 1) < 0.01 &&
      Math.abs(sy - 1) < 0.01
    ) {
      continue;
    }

    const fromTransform = scale
      ? `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`
      : `translate3d(${dx}px, ${dy}px, 0)`;

    runInterruptible(
      el,
      'flip',
      [{ transform: fromTransform }, { transform: 'translate3d(0, 0, 0) scale(1, 1)' }],
      { duration, easing }
    );
  }
}

/**
 * 09. Direction-aware slide entrance for filtered/switched content.
 */
export function animateSlideDirection(
  elements: HTMLElement[],
  direction: 1 | -1,
  options: { distance?: number; duration?: number; stagger?: number } = {}
): void {
  if (prefersReducedMotion()) return;
  const { distance = 16, duration = 260, stagger = 22 } = options;

  elements.forEach((el, idx) => {
    const delay = Math.min(idx * stagger, 140);
    runInterruptible(
      el,
      'slide',
      [
        { opacity: 0, transform: `translate3d(${direction * distance}px, 0, 0)` },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ],
      { duration, delay, easing: EASE_OUT, fill: 'backwards' }
    );
  });
}

/**
 * 02. GPU-composited sliding tab indicator (uses transform translateX + scaleX only).
 */
export function moveTabIndicator(
  indicator: HTMLElement,
  target: HTMLElement,
  container: HTMLElement,
  animate = true
): void {
  const cRect = container.getBoundingClientRect();
  const tRect = target.getBoundingClientRect();
  if (tRect.width === 0 || cRect.width === 0) return;

  const x = tRect.left - cRect.left + container.scrollLeft;
  const y = tRect.top - cRect.top + container.scrollTop;
  const w = tRect.width;
  const h = tRect.height;

  const prevX = parseFloat(indicator.dataset.indX ?? 'NaN');
  const prevY = parseFloat(indicator.dataset.indY ?? 'NaN');
  const prevW = parseFloat(indicator.dataset.indW ?? 'NaN');
  const prevH = parseFloat(indicator.dataset.indH ?? 'NaN');

  indicator.style.width = `${w}px`;
  indicator.style.height = `${h}px`;
  indicator.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  indicator.style.opacity = '1';

  indicator.dataset.indX = String(x);
  indicator.dataset.indY = String(y);
  indicator.dataset.indW = String(w);
  indicator.dataset.indH = String(h);

  if (!animate || prefersReducedMotion() || Number.isNaN(prevX) || prevW <= 0 || prevH <= 0) {
    return;
  }

  const dx = prevX - x;
  const dy = prevY - y;
  const sx = prevW / w;
  const sy = prevH / h;

  runInterruptible(
    indicator,
    'tab-ind',
    [
      { transform: `translate3d(${x + dx}px, ${y + dy}px, 0) scale(${sx}, ${sy})` },
      { transform: `translate3d(${x}px, ${y}px, 0) scale(1, 1)` },
    ],
    { duration: 240, easing: EASE_OUT }
  );
}

/**
 * 03. Lightweight rAF number counter (interruptible, tabular-nums).
 */
const activeCountRafs = new WeakMap<HTMLElement, number>();

export function animateCounter(
  el: HTMLElement,
  to: number,
  options: { from?: number; duration?: number; pad?: number; suffix?: string } = {}
): void {
  const { duration = 520, pad = 0, suffix = '' } = options;
  const currentText = el.dataset.countCurrent;
  const from = options.from ?? (currentText !== undefined ? Number(currentText) : 0);

  const prevRaf = activeCountRafs.get(el);
  if (prevRaf !== undefined) {
    cancelAnimationFrame(prevRaf);
    activeCountRafs.delete(el);
  }

  const format = (val: number) => {
    const rounded = Math.round(val);
    const str = pad > 0 ? String(rounded).padStart(pad, '0') : String(rounded);
    return suffix ? `${str}${suffix}` : str;
  };

  if (prefersReducedMotion() || from === to) {
    el.dataset.countCurrent = String(to);
    el.textContent = format(to);
    return;
  }

  const start = performance.now();
  const tick = (now: number) => {
    const t = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    const val = from + (to - from) * eased;
    el.dataset.countCurrent = String(val);
    el.textContent = format(val);
    if (t < 1) {
      activeCountRafs.set(el, requestAnimationFrame(tick));
    } else {
      el.dataset.countCurrent = String(to);
      el.textContent = format(to);
      activeCountRafs.delete(el);
    }
  };
  activeCountRafs.set(el, requestAnimationFrame(tick));
}

/**
 * 05. Subtle magnetic buttons (max ±4px, fine pointer only, rAF-throttled, interruptible).
 */
export function initMagnetic(): () => void {
  if (!isFinePointer() || prefersReducedMotion()) return () => {};

  const cleanups: Array<() => void> = [];
  const targets = document.querySelectorAll<HTMLElement>('[data-magnetic]');

  targets.forEach((el) => {
    const strength = Math.min(Number(el.dataset.magneticStrength ?? 4), 6);
    let rect: DOMRect | null = null;
    let rafId: number | null = null;
    let tx = 0;
    let ty = 0;

    const onEnter = () => {
      rect = el.getBoundingClientRect();
      runningAnims.get(el)?.get('magnetic')?.cancel();
    };

    const onMove = (e: PointerEvent) => {
      if (!rect) rect = el.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width - 0.5;
      const relY = (e.clientY - rect.top) / rect.height - 0.5;
      tx = Math.max(-strength, Math.min(strength, relX * strength * 2));
      ty = Math.max(-strength, Math.min(strength, relY * strength * 2));

      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
        rafId = null;
      });
    };

    const onLeave = () => {
      rect = null;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      const from = el.style.transform || 'translate3d(0, 0, 0)';
      el.style.transform = '';
      if (from !== 'translate3d(0, 0, 0)') {
        runInterruptible(
          el,
          'magnetic',
          [{ transform: from }, { transform: 'translate3d(0, 0, 0)' }],
          { duration: 280, easing: EASE_OUT }
        );
      }
    };

    el.addEventListener('pointerenter', onEnter, { passive: true });
    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave, { passive: true });

    cleanups.push(() => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      el.style.transform = '';
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    });
  });

  return () => cleanups.forEach((fn) => fn());
}

/**
 * 03. Auto-initialize static [data-count-to] counters on page load.
 */
export function initStaticCounters(): () => void {
  const els = document.querySelectorAll<HTMLElement>('[data-count-to]');
  els.forEach((el) => {
    const to = Number(el.dataset.countTo ?? '0');
    const pad = Number(el.dataset.countPad ?? '0');
    const suffix = el.dataset.countSuffix ?? '';
    animateCounter(el, to, { from: 0, duration: 540, pad, suffix });
  });

  return () => {
    els.forEach((el) => {
      const raf = activeCountRafs.get(el);
      if (raf !== undefined) {
        cancelAnimationFrame(raf);
        activeCountRafs.delete(el);
      }
    });
  };
}

/**
 * 04. Expanding cards (fixed grid width, click-to-toggle + Esc to collapse).
 */
export function initExpandableCards(): () => void {
  const cleanups: Array<() => void> = [];
  const grids = document.querySelectorAll<HTMLElement>('[data-expand-grid]');

  grids.forEach((grid) => {
    const cards = Array.from(grid.querySelectorAll<HTMLElement>('[data-expand-card]'));
    if (cards.length === 0) return;

    const setCardOpen = (card: HTMLElement, open: boolean) => {
      if (card.dataset.expanded === (open ? 'true' : 'false')) return;
      card.dataset.expanded = open ? 'true' : 'false';
      const btn = card.querySelector<HTMLButtonElement>('[data-expand-trigger]');
      const body = card.querySelector<HTMLElement>('[data-expand-body]');
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (body) {
        body.hidden = !open;
        if (open && !prefersReducedMotion()) {
          runInterruptible(
            body,
            'expand-fade',
            [
              { opacity: 0, transform: 'translate3d(0, 6px, 0)' },
              { opacity: 1, transform: 'translate3d(0, 0, 0)' },
            ],
            { duration: 220, easing: EASE_OUT }
          );
        }
      }
    };

    const toggleCard = (target: HTMLElement | null) => {
      const isAlreadyOpen = target?.dataset.expanded === 'true';
      const nextTarget = isAlreadyOpen ? null : target;
      cards.forEach((card) => setCardOpen(card, card === nextTarget));
    };

    cards.forEach((card) => {
      const trigger = card.querySelector<HTMLButtonElement>('[data-expand-trigger]');
      if (!trigger) return;
      const onClick = () => toggleCard(card);
      trigger.addEventListener('click', onClick);
      cleanups.push(() => trigger.removeEventListener('click', onClick));
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const hasOpen = cards.some((c) => c.dataset.expanded === 'true');
        if (hasOpen) toggleCard(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    cleanups.push(() => document.removeEventListener('keydown', onKeyDown));
  });

  return () => cleanups.forEach((fn) => fn());
}

/**
 * 07 & 08. Expanding button with SVG icon morphing (Copy Link -> Copied!).
 */
export function initExpandingCopyButtons(): () => void {
  const cleanups: Array<() => void> = [];
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-copy-btn]');

  buttons.forEach((btn) => {
    let resetTimer: number | null = null;
    const statusEl = btn.querySelector<HTMLElement>('[data-copy-status]');

    const setCopiedState = (copied: boolean) => {
      btn.dataset.copied = copied ? 'true' : 'false';
      if (statusEl) {
        statusEl.textContent = copied ? 'Link copied to clipboard' : '';
      }
    };

    const onClick = async () => {
      const url = btn.dataset.copyUrl || window.location.href;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // Fallback for restricted clipboard contexts
        const input = document.createElement('input');
        input.value = url;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }

      if (resetTimer !== null) {
        window.clearTimeout(resetTimer);
      }
      setCopiedState(true);
      resetTimer = window.setTimeout(() => {
        setCopiedState(false);
        resetTimer = null;
      }, 1900);
    };

    btn.addEventListener('click', onClick);
    cleanups.push(() => {
      if (resetTimer !== null) window.clearTimeout(resetTimer);
      btn.removeEventListener('click', onClick);
    });
  });

  return () => cleanups.forEach((fn) => fn());
}
