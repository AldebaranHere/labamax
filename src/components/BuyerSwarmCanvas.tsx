import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { formatRupiah } from '../lib/core/channel-fees';
import { CHART } from '../lib/ui/chart-tokens';
import type {
  BuyerDecision,
  BuyerPersona,
  BuyerSimulationResult,
  ChannelEvaluation,
  ChannelId,
} from '../lib/core/types';

interface BuyerSwarmCanvasProps {
  simulation: BuyerSimulationResult;
  evaluations: ChannelEvaluation[];
  selectedChannelId: ChannelId;
  onSelectChannel: (channelId: ChannelId) => void;
}

const DECISIONS: BuyerDecision[] = ['BELI', 'TUNGGU_PROMO', 'BATAL_MAHAL'];

const META: Record<BuyerDecision, { label: string; color: string; ink: string; wash: string; swatch: string }> = {
  BELI: { label: 'Beli', color: CHART.profit, ink: CHART.profitInk, wash: CHART.profitWash, swatch: 'bg-profit' },
  TUNGGU_PROMO: { label: 'Tunggu promo', color: CHART.caution, ink: CHART.cautionInk, wash: CHART.cautionWash, swatch: 'bg-caution' },
  BATAL_MAHAL: { label: 'Batal, kemahalan', color: CHART.loss, ink: CHART.lossInk, wash: CHART.lossWash, swatch: 'bg-loss' },
};

const NEUTRAL = '#A9C3DB';
const SPREAD_MS = 1700;
const TOTAL_MS = 3200;
const GOLDEN = Math.PI * (3 - Math.sqrt(5)); // phyllotaxis angle

const FONT = CHART.font;
const DISPLAY = CHART.fontDisplay;

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, t: number) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return `rgb(${Math.round(r1 + (r2 - r1) * t)} ${Math.round(g1 + (g2 - g1) * t)} ${Math.round(b1 + (b2 - b1) * t)})`;
}

/** Sunflower packing: organic, evenly filled disc grown from the centre. */
function phyllo(i: number, c: number) {
  const r = c * Math.sqrt(i + 0.5);
  const a = i * GOLDEN;
  return { x: r * Math.cos(a), y: r * Math.sin(a) };
}

interface Cluster {
  dec: BuyerDecision;
  x: number;
  y: number;
  r: number;
}

interface Layout {
  width: number;
  height: number;
  narrow: boolean;
  dot: number;
  c: number;
  source: { x: number; y: number; r: number };
  clusters: Record<BuyerDecision, Cluster>;
}

function computeLayout(width: number, counts: Record<BuyerDecision, number>, total: number): Layout {
  const narrow = width < 600;
  const dot = narrow ? 2 : 2.8;
  const c = narrow ? 3 : 4.4;
  const radius = (n: number) => (n > 0 ? c * Math.sqrt(n) + dot : 10);
  const sourceR = c * Math.sqrt(total) + dot;

  if (narrow) {
    // Source on top, three clusters in a row, labels underneath.
    const source = { x: width / 2, y: sourceR + 52, r: sourceR };
    const maxR = Math.max(...DECISIONS.map((d) => radius(counts[d])));
    const rowY = source.y + sourceR + 70 + maxR;
    const slot = width / 3;
    const clusters = Object.fromEntries(
      DECISIONS.map((d, i) => [d, { dec: d, x: slot * (i + 0.5), y: rowY, r: radius(counts[d]) }])
    ) as Record<BuyerDecision, Cluster>;
    return { width, height: rowY + maxR + 52, narrow, dot, c, source, clusters };
  }

  // Wide: source cloud on the left, clusters stacked on the right with labels beside them.
  const gap = 26;
  const sizes = DECISIONS.map((d) => Math.max(radius(counts[d]) * 2, 40));
  const stack = sizes.reduce((a, b) => a + b, 0) + gap * 2;
  const height = Math.max(sourceR * 2 + 64, stack + 32);
  const source = { x: Math.max(sourceR + 12, width * 0.17), y: height / 2 - 10, r: sourceR };
  const cx = Math.min(width * 0.6, width - 260);
  let y = (height - stack) / 2;
  const clusters = {} as Record<BuyerDecision, Cluster>;
  DECISIONS.forEach((d, i) => {
    clusters[d] = { dec: d, x: cx, y: y + sizes[i] / 2, r: radius(counts[d]) };
    y += sizes[i] + gap;
  });
  return { width, height, narrow, dot, c, source, clusters };
}

interface Particle {
  buyer: BuyerPersona;
  dec: BuyerDecision;
  srcIndex: number;
  slot: number;
  delay: number;
  duration: number;
  bend: number;
  phase: number;
}

export function BuyerSwarmCanvas({
  simulation,
  evaluations,
  selectedChannelId,
  onSelectChannel,
}: BuyerSwarmCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const hoverRef = useRef<number>(-1);
  const posRef = useRef<Float32Array>(new Float32Array(0));
  const [runNonce, setRunNonce] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [tip, setTip] = useState<{ x: number; y: number; p: Particle } | null>(null);
  const [counts, setCounts] = useState<Record<BuyerDecision, number>>({
    BELI: simulation.beliCount,
    TUNGGU_PROMO: simulation.tungguPromoCount,
    BATAL_MAHAL: simulation.batalMahalCount,
  });

  const total = simulation.totalBuyers;
  const finalCounts = useMemo<Record<BuyerDecision, number>>(
    () => ({
      BELI: simulation.beliCount,
      TUNGGU_PROMO: simulation.tungguPromoCount,
      BATAL_MAHAL: simulation.batalMahalCount,
    }),
    [simulation]
  );

  // Deterministic choreography from the seeded buyers (no Math.random).
  const particles = useMemo<Particle[]>(() => {
    const slots: Record<BuyerDecision, number> = { BELI: 0, TUNGGU_PROMO: 0, BATAL_MAHAL: 0 };
    const n = simulation.buyers.length;
    return simulation.buyers.map((buyer, idx) => {
      const order = (buyer.id * 7919 + idx * 31) % n;
      return {
        buyer,
        dec: buyer.decision,
        srcIndex: idx,
        slot: slots[buyer.decision]++,
        delay: (order / n) * SPREAD_MS,
        duration: 950 + ((buyer.id * 53) % 420),
        bend: (((buyer.id * 37) % 100) / 100 - 0.5) * 2,
        phase: (buyer.id * 2.399) % (Math.PI * 2),
      };
    });
  }, [simulation]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    if (!canvas || !box) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const still = reducedMotion();
    let layout = computeLayout(Math.max(300, box.clientWidth), finalCounts, total);
    posRef.current = new Float32Array(particles.length * 2);

    const resize = () => {
      layout = computeLayout(Math.max(300, box.clientWidth), finalCounts, total);
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(layout.width * dpr);
      canvas.height = Math.round(layout.height * dpr);
      canvas.style.height = `${layout.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const draw = (elapsed: number, now: number) => {
      const { width, height, dot, c, source, clusters, narrow } = layout;
      ctx.clearRect(0, 0, width, height);
      const arrived: Record<BuyerDecision, number> = { BELI: 0, TUNGGU_PROMO: 0, BATAL_MAHAL: 0 };
      let departed = 0;
      for (const p of particles) {
        const t = (elapsed - p.delay) / p.duration;
        if (t >= 1) arrived[p.dec] += 1;
        if (t > 0) departed += 1;
      }
      const waiting = total - departed;

      // Halos: soft washes where the crowd gathers
      const halo = (x: number, y: number, r: number, color: string, alpha: number) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = alpha;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      };
      halo(source.x, source.y, source.r + 26, CHART.blue.ice, waiting > 0 ? 0.9 : 0.35);
      for (const d of DECISIONS) {
        const k = clusters[d];
        const grow = finalCounts[d] ? arrived[d] / finalCounts[d] : 0;
        halo(k.x, k.y, k.r + 22, META[d].wash, 0.35 + grow * 0.65);
        if (finalCounts[d] === 0) {
          ctx.setLineDash([3, 4]);
          ctx.strokeStyle = CHART.axis;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(k.x, k.y, 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Flow ribbons (sankey-style): width = share of buyers, fade in as they arrive
      let offset = 0;
      for (const d of DECISIONS) {
        const n = finalCounts[d];
        if (!n) continue;
        const k = clusters[d];
        const share = n / total;
        const grow = arrived[d] / n;
        const srcSpan = source.r * 1.5;
        const a0 = -srcSpan / 2 + offset * srcSpan;
        const a1 = a0 + share * srcSpan;
        offset += share;
        const dstHalf = Math.max(k.r * 0.75, 3);
        ctx.beginPath();
        if (!narrow) {
          const sx = source.x + source.r * 0.55;
          const ex = k.x - k.r * 0.6;
          const mx = (sx + ex) / 2;
          ctx.moveTo(sx, source.y + a0);
          ctx.bezierCurveTo(mx, source.y + a0, mx, k.y - dstHalf, ex, k.y - dstHalf);
          ctx.lineTo(ex, k.y + dstHalf);
          ctx.bezierCurveTo(mx, k.y + dstHalf, mx, source.y + a1, sx, source.y + a1);
        } else {
          const sy = source.y + source.r * 0.55;
          const ey = k.y - k.r * 0.6;
          const my = (sy + ey) / 2;
          ctx.moveTo(source.x + a0, sy);
          ctx.bezierCurveTo(source.x + a0, my, k.x - dstHalf, my, k.x - dstHalf, ey);
          ctx.lineTo(k.x + dstHalf, ey);
          ctx.bezierCurveTo(k.x + dstHalf, my, source.x + a1, my, source.x + a1, sy);
        }
        ctx.closePath();
        const g = narrow
          ? ctx.createLinearGradient(0, source.y, 0, k.y)
          : ctx.createLinearGradient(source.x, 0, k.x, 0);
        g.addColorStop(0, 'rgba(169,195,219,0.10)');
        g.addColorStop(1, META[d].color);
        ctx.globalAlpha = 0.05 + grow * 0.13;
        ctx.fillStyle = g;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Ghost ring where the crowd stood
      if (waiting < total) {
        ctx.setLineDash([2, 5]);
        ctx.strokeStyle = NEUTRAL;
        ctx.globalAlpha = 0.7 * (1 - waiting / total);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(source.x, source.y, source.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      // Particles
      const pos = posRef.current;
      const hovered = hoverRef.current;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const k = clusters[p.dec];
        const s = phyllo(p.srcIndex, c);
        const e = phyllo(p.slot, c);
        const sx = source.x + s.x;
        const sy = source.y + s.y;
        const ex = k.x + e.x;
        const ey = k.y + e.y;
        // Gentle idle breathing so the crowd never looks frozen
        const wob = still ? 0 : 0.7;
        const bx = Math.sin(now / 900 + p.phase) * wob;
        const by = Math.cos(now / 1100 + p.phase * 1.3) * wob;

        const raw = (elapsed - p.delay) / p.duration;
        const t = Math.max(0, Math.min(1, raw));
        const q = easeInOut(t);
        // Curved path: control point pushed sideways by the buyer's own bend
        const mx = (sx + ex) / 2;
        const my = (sy + ey) / 2;
        const dx = ex - sx;
        const dy = ey - sy;
        const len = Math.hypot(dx, dy) || 1;
        const cxp = mx + (-dy / len) * p.bend * len * 0.28;
        const cyp = my + (dx / len) * p.bend * len * 0.28;
        const at = (u: number) => {
          const v = 1 - u;
          return [v * v * sx + 2 * v * u * cxp + u * u * ex, v * v * sy + 2 * v * u * cyp + u * u * ey];
        };
        const [x, y] = at(q);
        const px = x + bx;
        const py = y + by;
        pos[i * 2] = px;
        pos[i * 2 + 1] = py;

        const color = t <= 0 ? NEUTRAL : t >= 1 ? META[p.dec].color : mix(NEUTRAL, META[p.dec].color, Math.min(1, q * 1.4));

        // Motion streak while flying
        if (t > 0 && t < 1) {
          const [tx, ty] = at(Math.max(0, easeInOut(Math.max(0, t - 0.09))));
          ctx.strokeStyle = color;
          ctx.globalAlpha = 0.28;
          ctx.lineWidth = dot * 1.3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tx + bx, ty + by);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Landing ripple
        const since = elapsed - p.delay - p.duration;
        if (!still && since > 0 && since < 380) {
          const u = since / 380;
          ctx.strokeStyle = META[p.dec].color;
          ctx.globalAlpha = (1 - u) * 0.5;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, dot + u * 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        ctx.fillStyle = color;
        ctx.globalAlpha = hovered >= 0 && hovered !== i ? 0.55 : 1;
        ctx.beginPath();
        ctx.arc(px, py, hovered === i ? dot + 2.2 : dot, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        if (hovered === i) {
          ctx.strokeStyle = CHART.ink;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, dot + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Labels
      ctx.textBaseline = 'alphabetic';
      const srcLabelY = narrow ? 18 : source.y + source.r + 34;
      ctx.textAlign = 'center';
      ctx.fillStyle = CHART.ink;
      ctx.font = `800 ${narrow ? 15 : 17}px ${DISPLAY}`;
      ctx.fillText(waiting > 0 ? `${waiting} orang` : '300 orang', source.x, srcLabelY);
      ctx.fillStyle = CHART.inkMuted;
      ctx.font = `500 12px ${FONT}`;
      ctx.fillText(`lihat ${formatRupiah(simulation.hargaSetelahPromoPerUnit)}`, source.x, srcLabelY + 17);

      for (const d of DECISIONS) {
        const k = clusters[d];
        const pct = `${((arrived[d] / total) * 100).toFixed(0)}%`;
        if (narrow) {
          ctx.textAlign = 'center';
          ctx.fillStyle = arrived[d] ? META[d].ink : CHART.inkMuted;
          ctx.font = `800 18px ${DISPLAY}`;
          ctx.fillText(String(arrived[d]), k.x, k.y + Math.max(k.r, 10) + 26);
          ctx.fillStyle = CHART.inkMuted;
          ctx.font = `500 11px ${FONT}`;
          ctx.fillText(d === 'BATAL_MAHAL' ? 'Batal' : META[d].label, k.x, k.y + Math.max(k.r, 10) + 42);
        } else {
          const lx = k.x + Math.max(k.r, 10) + 22;
          ctx.textAlign = 'left';
          ctx.fillStyle = arrived[d] ? META[d].ink : CHART.inkMuted;
          ctx.font = `800 26px ${DISPLAY}`;
          ctx.fillText(String(arrived[d]), lx, k.y + 4);
          const w = ctx.measureText(String(arrived[d])).width;
          ctx.fillStyle = CHART.inkMuted;
          ctx.font = `500 12px ${FONT}`;
          ctx.fillText(pct, lx + w + 8, k.y + 4);
          ctx.font = `500 13px ${FONT}`;
          ctx.fillText(META[d].label, lx, k.y + 22);
        }
      }

      return arrived;
    };

    let raf = 0;
    let start = 0;
    let lastSync = 0;
    let visible = false;
    let done = still;

    const loop = (ts: number) => {
      raf = 0;
      if (!start && !visible) {
        draw(0, ts); // wait at the gate until the section scrolls into view
        return;
      }
      if (!start) start = ts;
      const elapsed = done ? TOTAL_MS + 1000 : ts - start;
      const arrived = draw(elapsed, ts);
      if (!done && ts - lastSync > 60) {
        lastSync = ts;
        setCounts(arrived);
      }
      if (!done && elapsed >= TOTAL_MS) {
        done = true;
        setCounts(finalCounts);
        setIsAnimating(false);
      }
      if (!still && (visible || !done)) raf = requestAnimationFrame(loop);
    };

    if (still) {
      draw(TOTAL_MS + 1000, 0);
      setCounts(finalCounts);
      setIsAnimating(false);
    } else {
      setIsAnimating(true);
      raf = requestAnimationFrame(loop);
    }

    // Keep the idle breathing only while on screen
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !still && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);

    const ro = new ResizeObserver(() => {
      resize();
      if (still) draw(TOTAL_MS + 1000, 0);
    });
    ro.observe(box);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, [particles, simulation, finalCounts, total, runNonce]);

  // Hover / tap: show who this buyer is
  const pick = (clientX: number, clientY: number) => {
    const box = boxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const pos = posRef.current;
    let best = -1;
    let bestD = 12 * 12;
    for (let i = 0; i < particles.length; i++) {
      const d = (pos[i * 2] - x) ** 2 + (pos[i * 2 + 1] - y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    hoverRef.current = best;
    setTip(best >= 0 ? { x: pos[best * 2], y: pos[best * 2 + 1], p: particles[best] } : null);
  };
  const clearPick = () => {
    hoverRef.current = -1;
    setTip(null);
  };

  const harga = simulation.hargaSetelahPromoPerUnit;

  return (
    <section aria-label="Simulasi 300 pembeli" className="card p-5 sm:p-7">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="heading text-xl text-ink">Corong 300 pembeli</h2>
          <p className="mt-1 text-sm text-ink-muted">Arahkan kursor ke titik untuk lihat siapa pembelinya.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="-mx-1 max-w-full overflow-x-auto px-1 [scrollbar-width:none]">
            <div className="seg" role="tablist" aria-label="Pilih kanal simulasi">
              {evaluations.map((ev) => (
                <button
                  key={ev.channelId}
                  type="button"
                  role="tab"
                  aria-selected={ev.channelId === selectedChannelId}
                  onClick={() => onSelectChannel(ev.channelId)}
                  className="seg-item"
                >
                  {ev.shortName}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRunNonce((n) => n + 1)}
            disabled={isAnimating}
            className="btn btn-secondary btn-sm"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Ulangi
          </button>
        </div>
      </div>

      {/* One proportional bar, like a "spent this week" breakdown */}
      <div className="mt-6">
        <div className="flex h-2.5 w-full gap-[3px] overflow-hidden rounded-full bg-subtle" aria-hidden="true">
          {DECISIONS.map((d) =>
            counts[d] > 0 ? (
              <div
                key={d}
                className={`h-full rounded-full transition-[width] duration-150 ease-out ${META[d].swatch}`}
                style={{ width: `${(counts[d] / total) * 100}%` }}
              />
            ) : null
          )}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {DECISIONS.map((d) => (
            <li key={d} className="flex items-center gap-2 text-ink-muted">
              <span className={`h-2 w-2 rounded-full ${META[d].swatch}`} aria-hidden="true" />
              {META[d].label}
              <span className="font-mono-num font-semibold text-ink">{counts[d]}</span>
            </li>
          ))}
        </ul>
      </div>

      <div
        ref={boxRef}
        className="relative mt-4"
        onPointerMove={(e) => pick(e.clientX, e.clientY)}
        onPointerDown={(e) => pick(e.clientX, e.clientY)}
        onPointerLeave={clearPick}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Simulasi 300 pembeli di ${simulation.channelName} pada harga ${formatRupiah(harga)}: ${simulation.beliCount} beli, ${simulation.tungguPromoCount} tunggu promo, ${simulation.batalMahalCount} batal karena kemahalan.`}
          className="block w-full cursor-crosshair"
        />
        {tip && (
          <div
            className="pointer-events-none absolute z-10 w-52 rounded-2xl bg-midnight px-3.5 py-3 text-xs text-white shadow-lg"
            style={{
              left: Math.min(Math.max(tip.x - 104, 0), (boxRef.current?.clientWidth ?? 300) - 208),
              top: tip.y > 120 ? tip.y - 96 : tip.y + 16,
            }}
          >
            <p className="font-semibold">{tip.p.buyer.cohortLabel}</p>
            <p className="mt-1 text-white/70">
              Mau bayar s.d. <span className="font-mono-num text-white">{formatRupiah(tip.p.buyer.wtpRp)}</span>
            </p>
            <p className="mt-1.5 flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${META[tip.p.dec].swatch}`} aria-hidden="true" />
              {tip.p.buyer.wtpRp >= harga || tip.p.dec === 'BELI'
                ? META[tip.p.dec].label
                : `${META[tip.p.dec].label} (−${formatRupiah(harga - tip.p.buyer.wtpRp)})`}
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-sm text-ink-muted">
        <span>
          {simulation.channelName} · harga {formatRupiah(harga)}
        </span>
        <span>
          Laba dari yang beli{' '}
          <strong
            className={`font-mono-num font-semibold ${simulation.totalNetProfitRp <= 0 ? 'text-danger-fg' : 'text-ink'}`}
          >
            {formatRupiah(simulation.totalNetProfitRp)}
          </strong>
        </span>
      </div>
    </section>
  );
}
