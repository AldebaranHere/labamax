import { useEffect, useRef } from 'react';

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Page-wide living background + pointer micro-interactions, one rAF loop:
 *  - soft brand-colour blobs that drift against the cursor (parallax),
 *  - a cursor glow and a dot grid revealed around the pointer,
 *  - `[data-depth]` elements float with the cursor (hero pills etc.),
 *  - `.card` / `.spot` get a spotlight at the pointer (--sx/--sy),
 *  - `.magnetic` elements lean a few px toward the pointer.
 * Touch devices get a slow idle drift (CSS); reduced motion stays still.
 */
export function AmbientBackground() {
  const rootRef = useRef<HTMLDivElement>(null);
  const blobA = useRef<HTMLDivElement>(null);
  const blobB = useRef<HTMLDivElement>(null);
  const blobC = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion()) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;

    // Normalised cursor (-0.5..0.5) and absolute px, target vs current
    const target = { nx: 0, ny: 0, x: window.innerWidth / 2, y: window.innerHeight * 0.3 };
    const cur = { ...target };
    let raf = 0;
    let magnet: HTMLElement | null = null;

    const frame = () => {
      raf = 0;
      cur.nx = lerp(cur.nx, target.nx, 0.06);
      cur.ny = lerp(cur.ny, target.ny, 0.06);
      cur.x = lerp(cur.x, target.x, 0.14);
      cur.y = lerp(cur.y, target.y, 0.14);

      blobA.current?.style.setProperty('translate', `${cur.nx * 120}px ${cur.ny * 90}px`);
      blobB.current?.style.setProperty('translate', `${cur.nx * -160}px ${cur.ny * -110}px`);
      blobC.current?.style.setProperty('translate', `${cur.nx * 70}px ${cur.ny * -140}px`);
      glow.current?.style.setProperty('translate', `${cur.x - 260}px ${cur.y - 260}px`);
      rootRef.current?.style.setProperty('--cx', `${cur.x}px`);
      rootRef.current?.style.setProperty('--cy', `${cur.y}px`);

      document.querySelectorAll<HTMLElement>('[data-depth]').forEach((el) => {
        const d = Number(el.dataset.depth) || 0;
        el.style.translate = `${(cur.nx * d).toFixed(2)}px ${(cur.ny * d).toFixed(2)}px`;
      });

      const settled =
        Math.abs(cur.nx - target.nx) < 0.0005 &&
        Math.abs(cur.ny - target.ny) < 0.0005 &&
        Math.abs(cur.x - target.x) < 0.3 &&
        Math.abs(cur.y - target.y) < 0.3;
      if (!settled) raf = requestAnimationFrame(frame);
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      target.nx = e.clientX / window.innerWidth - 0.5;
      target.ny = e.clientY / window.innerHeight - 0.5;
      target.x = e.clientX;
      target.y = e.clientY;
      kick();

      const el = e.target instanceof Element ? e.target : null;

      // Spotlight on the card under the pointer
      const spot = el?.closest<HTMLElement>('.card, .spot');
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty('--sx', `${e.clientX - r.left}px`);
        spot.style.setProperty('--sy', `${e.clientY - r.top}px`);
      }

      // Magnetic buttons
      const m = el?.closest<HTMLElement>('.magnetic') ?? null;
      if (magnet && magnet !== m) magnet.style.translate = '';
      magnet = m;
      if (m) {
        const r = m.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        m.style.translate = `${(dx * 8).toFixed(1)}px ${(dy * 6).toFixed(1)}px`;
      }
    };

    const onLeave = () => {
      target.nx = 0;
      target.ny = 0;
      if (magnet) magnet.style.translate = '';
      magnet = null;
      kick();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    rootRef.current?.classList.add('is-tracking');
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={rootRef} className="ambient" aria-hidden="true">
      <div ref={blobA} className="ambient-blob ambient-a" />
      <div ref={blobB} className="ambient-blob ambient-b" />
      <div ref={blobC} className="ambient-blob ambient-c" />
      <div ref={glow} className="ambient-glow" />
      <div className="ambient-dots" />
      <div className="ambient-dots ambient-dots-lit" />
    </div>
  );
}
