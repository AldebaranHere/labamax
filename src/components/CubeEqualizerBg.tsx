import { useEffect, useRef } from 'react';

const COLUMNS = 56;
const MAX_CUBES_PER_COL = 12;

/**
 * Full-viewport dark background with a fluid cube-equalizer wave
 * that animates in response to page scrolling / movement.
 */
export function CubeEqualizerBg() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const cols = Array.from(el.children) as HTMLElement[];
    let lastScrollY = window.scrollY;
    let velocity = 0.25;
    let phase = 0;
    let rafId = 0;

    const onScroll = () => {
      const currentY = window.scrollY;
      const delta = Math.abs(currentY - lastScrollY);
      lastScrollY = currentY;
      velocity = Math.min(1, velocity + delta * 0.02);
    };

    const tick = () => {
      velocity *= 0.93;
      if (velocity < 0.005) velocity = 0;

      phase += 0.025 + velocity * 0.16;

      const amplitude = 0.22 + velocity * 0.78;

      for (let i = 0; i < cols.length; i++) {
        const col = cols[i];
        const wave =
          Math.sin(phase + i * 0.36) * 0.55 +
          Math.cos(phase * 0.72 - i * 0.24) * 0.45;
        const normalized = Math.max(0.1, Math.min(1, (wave * 0.5 + 0.5) * amplitude));
        const activeCubes = Math.max(1, Math.round(normalized * MAX_CUBES_PER_COL));

        const cubes = col.children;
        for (let c = 0; c < cubes.length; c++) {
          const cube = cubes[c] as HTMLElement;
          const isActive = c < activeCubes;
          cube.style.opacity = isActive
            ? String(0.32 + (c / MAX_CUBES_PER_COL) * 0.48)
            : '0.07';
          cube.style.transform = isActive ? 'scale(1)' : 'scale(0.84)';
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#09090B]"
    >
      <div
        ref={containerRef}
        className="flex h-full w-full items-end justify-center gap-1.5 px-3 pb-4 pt-20"
      >
        {Array.from({ length: COLUMNS }).map((_, colIdx) => (
          <div
            key={colIdx}
            className="flex shrink-0 flex-col-reverse items-center gap-1.5"
          >
            {Array.from({ length: MAX_CUBES_PER_COL }).map((__, cubeIdx) => (
              <div
                key={cubeIdx}
                className="h-[22px] w-[22px] rounded-[5px] bg-emerald-400/35 transition-[opacity,transform] duration-150 ease-out"
                style={{ opacity: cubeIdx < 2 ? 0.32 : 0.07 }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
