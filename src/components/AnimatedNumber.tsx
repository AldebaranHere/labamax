import { useEffect, useRef, useState } from 'react';

/**
 * Adapted from beUI `AnimatedNumber` (MIT, github.com/starc007/ui-components,
 * components/motion/animated-number.tsx). Same API idea: counts from the last
 * shown value to the new one with an ease-out. Ported to requestAnimationFrame
 * so LABAMAX needs no `motion` dependency. Honours prefers-reduced-motion.
 */
export interface AnimatedNumberProps {
  value: number;
  /** Seconds per count. Default 0.6 (short: values change while dragging). */
  duration?: number;
  format?: (n: number) => string;
  className?: string;
  /** Count up from this value on first mount (entrance). */
  startFrom?: number;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

function reducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

export function AnimatedNumber({
  value,
  duration = 0.6,
  format = (n) => Math.round(n).toLocaleString('id-ID'),
  className,
  startFrom,
}: AnimatedNumberProps) {
  const initial = startFrom ?? value;
  const [display, setDisplay] = useState(initial);
  const fromRef = useRef(initial);
  const shownRef = useRef(initial);

  useEffect(() => {
    if (reducedMotion() || fromRef.current === value) {
      fromRef.current = value;
      shownRef.current = value;
      setDisplay(value);
      return;
    }
    // Start from what is on screen now, so a new value mid-count stays smooth.
    const from = shownRef.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / (duration * 1000));
      const v = from + (value - from) * easeOut(t);
      shownRef.current = v;
      setDisplay(v);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    fromRef.current = value;
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <span className={`tabular-nums ${className ?? ''}`}>{format(display)}</span>;
}
