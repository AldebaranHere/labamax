import { flushSync } from 'react-dom';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
    updateCallbackDone: Promise<void>;
  };
};

export function supportsViewTransitions() {
  return typeof document !== 'undefined' && 'startViewTransition' in document;
}

/**
 * Run a route change inside a View Transition (old page fades/lifts out, new
 * page rises in; see `::view-transition-*(page)` in index.css). Browsers
 * without the API fall back to the `.page-enter` CSS animation on mount.
 */
export function withPageTransition(animate: boolean, update: () => void) {
  const doc = document as ViewTransitionDocument;
  if (!animate || !doc.startViewTransition || prefersReducedMotion()) {
    update();
    return;
  }
  const vt = doc.startViewTransition(() => flushSync(update));
  // A newer navigation skips the running transition; that rejection is expected.
  const ignore = () => {};
  vt.ready.catch(ignore);
  vt.finished.catch(ignore);
  vt.updateCallbackDone.catch(ignore);
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Animated scroll to an element (eased, ~0.6–1.1s depending on distance).
 * Any wheel/touch/key input cancels it so the user is never fought.
 */
export function smoothScrollToElement(el: HTMLElement, offset = 80) {
  const startY = window.scrollY;
  const targetY = Math.max(0, el.getBoundingClientRect().top + startY - offset);
  const dist = targetY - startY;
  if (prefersReducedMotion() || Math.abs(dist) < 2) {
    window.scrollTo(0, targetY);
    return;
  }
  const duration = Math.min(1100, Math.max(600, Math.abs(dist) * 0.9));
  const t0 = performance.now();
  let raf = 0;
  const cancel = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('wheel', cancel);
    window.removeEventListener('touchstart', cancel);
    window.removeEventListener('keydown', cancel);
  };
  window.addEventListener('wheel', cancel, { passive: true });
  window.addEventListener('touchstart', cancel, { passive: true });
  window.addEventListener('keydown', cancel);
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / duration);
    window.scrollTo(0, startY + dist * easeInOutCubic(p));
    if (p < 1) raf = requestAnimationFrame(step);
    else cancel();
  };
  raf = requestAnimationFrame(step);
}
