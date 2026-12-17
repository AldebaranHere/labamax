// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  smoothScrollToElement,
  supportsViewTransitions,
  withPageTransition,
} from '../ui/motion';

describe('ui/motion helpers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete (document as unknown as Record<string, unknown>).startViewTransition;
  });

  it('reports supportsViewTransitions accurately and runs update directly when unavailable', () => {
    expect(supportsViewTransitions()).toBe(false);
    const update = vi.fn();
    withPageTransition(true, update);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('invokes document.startViewTransition when supported and animate is true', () => {
    const startViewTransition = vi.fn((cb: () => void) => {
      cb();
      return {
        ready: Promise.resolve(),
        finished: Promise.resolve(),
        updateCallbackDone: Promise.resolve(),
      };
    });
    Object.defineProperty(document, 'startViewTransition', {
      value: startViewTransition,
      configurable: true,
      writable: true,
    });

    expect(supportsViewTransitions()).toBe(true);
    const update = vi.fn();
    withPageTransition(true, update);
    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(1);

    // animate = false bypasses view transition
    withPageTransition(false, update);
    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(2);
  });

  it('scrolls immediately when distance is tiny or cancels smoothly on wheel input', () => {
    const scrollTo = vi.fn();
    window.scrollTo = scrollTo;

    const el = document.createElement('div');
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
      top: 80,
      left: 0,
      right: 100,
      bottom: 120,
      width: 100,
      height: 40,
      x: 0,
      y: 80,
      toJSON: () => ({}),
    });

    // Target is at 80 - 80 = 0 (dist < 2) -> jumps immediately
    smoothScrollToElement(el, 80);
    expect(scrollTo).toHaveBeenCalledWith(0, 0);

    // Larger distance -> schedules rAF and cancels cleanly on wheel
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
      top: 600,
      left: 0,
      right: 100,
      bottom: 640,
      width: 100,
      height: 40,
      x: 0,
      y: 600,
      toJSON: () => ({}),
    });
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame');
    smoothScrollToElement(el, 80);
    window.dispatchEvent(new Event('wheel'));
    expect(cancelSpy).toHaveBeenCalled();
  });
});
