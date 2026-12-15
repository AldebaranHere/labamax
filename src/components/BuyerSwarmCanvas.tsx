import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { formatRupiah } from '../lib/core/channel-fees';
import type {
  BuyerDecision,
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

interface Particle {
  decision: BuyerDecision;
  /** Arrival order inside its bucket: the bucket fills bottom-up. */
  slot: number;
  delayMs: number;
  durationMs: number;
  jitter: number;
}

const DECISIONS: BuyerDecision[] = ['BELI', 'TUNGGU_PROMO', 'BATAL_MAHAL'];

const BUCKET_META: Record<
  BuyerDecision,
  { label: string; short: string; dot: string; tint: string; text: string; swatch: string }
> = {
  BELI: { label: 'Beli', short: 'Beli', dot: '#047857', tint: '#ECFDF5', text: '#166534', swatch: 'bg-[#047857]' },
  TUNGGU_PROMO: { label: 'Tunggu promo', short: 'Tunggu', dot: '#D97706', tint: '#FFFBEB', text: '#92400E', swatch: 'bg-[#D97706]' },
  BATAL_MAHAL: { label: 'Batal mahal', short: 'Batal', dot: '#E11D48', tint: '#FFF1F2', text: '#9F1239', swatch: 'bg-[#E11D48]' },
};

const FONT = '"Plus Jakarta Sans", system-ui, sans-serif';
const MONO = '"Plus Jakarta Sans", system-ui, sans-serif';
const SPREAD_MS = 1500;
const TOTAL_MS = 2500;
const TOP_ZONE = 96; // gate + flight path height (kept short: buckets sit close to the gate)
const LABEL_ZONE = 30;
const PAD = 12;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/** Width-aware dot grid so 300 dots never overlap, even at 375px. */
function computeLayout(width: number, counts: Record<BuyerDecision, number>) {
  const gap = width < 560 ? 8 : 12;
  const side = width < 560 ? 0 : 8;
  const bucketW = (width - side * 2 - gap * 2) / 3;
  const spacing = width < 560 ? 7.5 : 9.5;
  const radius = width < 560 ? 2.6 : 3.3;
  const cols = Math.max(4, Math.floor((bucketW - 16) / spacing));
  const maxCount = Math.max(...DECISIONS.map((d) => counts[d]), 1);
  const rows = Math.ceil(maxCount / cols);
  const bucketH = Math.max(118, LABEL_ZONE + rows * spacing + 18);
  const height = TOP_ZONE + bucketH + PAD;
  const buckets = DECISIONS.map((dec, i) => ({
    dec,
    x: side + i * (bucketW + gap),
    w: bucketW,
  }));
  return { bucketW, bucketH, spacing, radius, cols, height, buckets, bucketTop: TOP_ZONE };
}

export function BuyerSwarmCanvas({
  simulation,
  evaluations,
  selectedChannelId,
  onSelectChannel,
}: BuyerSwarmCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [runNonce, setRunNonce] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [counts, setCounts] = useState(() => ({
    beli: simulation.beliCount,
    tunggu: simulation.tungguPromoCount,
    batal: simulation.batalMahalCount,
    arrived: simulation.totalBuyers,
  }));

  const finalCounts = useMemo<Record<BuyerDecision, number>>(
    () => ({
      BELI: simulation.beliCount,
      TUNGGU_PROMO: simulation.tungguPromoCount,
      BATAL_MAHAL: simulation.batalMahalCount,
    }),
    [simulation]
  );

  // Deterministic: derived from simulation.buyers, zero Math.random.
  const particles = useMemo<Particle[]>(() => {
    const slotCounter: Record<BuyerDecision, number> = {
      BELI: 0,
      TUNGGU_PROMO: 0,
      BATAL_MAHAL: 0,
    };
    const n = simulation.buyers.length;
    return simulation.buyers.map((buyer, idx) => ({
      decision: buyer.decision,
      slot: slotCounter[buyer.decision]++,
      delayMs: (idx / n) * SPREAD_MS,
      durationMs: 620 + ((buyer.id * 19) % 260),
      jitter: ((buyer.id * 37) % 100) / 100 - 0.5,
    }));
  }, [simulation]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = Math.max(280, container.clientWidth);
    let layout = computeLayout(width, finalCounts);

    const resize = () => {
      width = Math.max(280, container.clientWidth);
      layout = computeLayout(width, finalCounts);
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(layout.height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${layout.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const drawFrame = (elapsed: number) => {
      const { buckets, bucketTop, bucketH, spacing, radius, cols, height } = layout;
      ctx.clearRect(0, 0, width, height);

      // Gate: dark ink pill, the one strong shape on the canvas.
      const gateText = `300 pembeli · ${formatRupiah(simulation.hargaSetelahPromoPerUnit)}`;
      ctx.font = `600 12px ${FONT}`;
      const gateW = Math.min(width - 24, ctx.measureText(gateText).width + 32);
      const gateH = 30;
      const gateX = (width - gateW) / 2;
      const gateY = 10;
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(gateX, gateY, gateW, gateH, 15);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(gateText, width / 2, gateY + gateH / 2 + 0.5);

      const startX = width / 2;
      const startY = gateY + gateH + 2;

      // Guide curves: bold, solid, tinted per bucket so the split reads instantly.
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = width < 560 ? 2.5 : 3.5;
      for (const b of buckets) {
        const cx = b.x + b.w / 2;
        ctx.strokeStyle = BUCKET_META[b.dec].dot;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(startX, startY + 24, cx, bucketTop - 30, cx, bucketTop - 3);
        ctx.stroke();
      }
      ctx.restore();

      // Running counts for in-canvas labels.
      const arrived: Record<BuyerDecision, number> = { BELI: 0, TUNGGU_PROMO: 0, BATAL_MAHAL: 0 };
      for (const p of particles) {
        if (elapsed - p.delayMs >= p.durationMs) arrived[p.decision] += 1;
      }

      // Buckets
      for (const b of buckets) {
        const meta = BUCKET_META[b.dec];
        ctx.fillStyle = meta.tint;
        ctx.beginPath();
        ctx.roundRect(b.x, bucketTop, b.w, bucketH, 12);
        ctx.fill();

        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';
        ctx.fillStyle = meta.text;
        ctx.font = `600 ${width < 560 ? 11 : 12}px ${FONT}`;
        ctx.fillText(width < 560 ? meta.short : meta.label, b.x + 10, bucketTop + 20);
        ctx.textAlign = 'right';
        ctx.font = `600 ${width < 560 ? 11 : 12}px ${MONO}`;
        ctx.fillText(String(arrived[b.dec]), b.x + b.w - 10, bucketTop + 20);
      }

      // Particles
      for (const p of particles) {
        const local = elapsed - p.delayMs;
        if (local < 0) continue;
        const t = Math.min(1, local / p.durationMs);
        const e = easeOutCubic(t);

        const b = buckets[DECISIONS.indexOf(p.decision)];
        const gridW = cols * spacing;
        const col = p.slot % cols;
        const row = Math.floor(p.slot / cols);
        const endX = b.x + (b.w - gridW) / 2 + spacing / 2 + col * spacing;
        const endY = bucketTop + bucketH - 10 - row * spacing;

        const sx = startX + p.jitter * 28;
        const cx = (sx + endX) / 2 + p.jitter * width * 0.06;
        const cy = startY + (endY - startY) * 0.3;
        const inv = 1 - e;
        const x = inv * inv * sx + 2 * inv * e * cx + e * e * endX;
        const y = inv * inv * startY + 2 * inv * e * cy + e * e * endY;

        ctx.globalAlpha = Math.min(1, 0.35 + t * 1.3);
        ctx.fillStyle = BUCKET_META[p.decision].dot;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      return {
        beli: arrived.BELI,
        tunggu: arrived.TUNGGU_PROMO,
        batal: arrived.BATAL_MAHAL,
        arrived: arrived.BELI + arrived.TUNGGU_PROMO + arrived.BATAL_MAHAL,
      };
    };

    const finalState = {
      beli: simulation.beliCount,
      tunggu: simulation.tungguPromoCount,
      batal: simulation.batalMahalCount,
      arrived: simulation.totalBuyers,
    };

    const ro = new ResizeObserver(() => {
      const prev = width;
      resize();
      if (Math.abs(prev - width) > 0.5 || !animating) drawFrame(TOTAL_MS + 1000);
    });

    let animating = false;

    if (prefersReducedMotion()) {
      drawFrame(TOTAL_MS + 1000);
      setCounts(finalState);
      setIsAnimating(false);
      ro.observe(container);
      return () => ro.disconnect();
    }

    let rafId = 0;
    let startTs = 0;
    let lastSync = 0;
    animating = true;
    setIsAnimating(true);

    const step = (ts: number) => {
      if (!startTs) startTs = ts;
      const elapsed = ts - startTs;
      const current = drawFrame(elapsed);
      if (ts - lastSync >= 50) {
        lastSync = ts;
        setCounts(current);
      }
      if (elapsed < TOTAL_MS) {
        rafId = window.requestAnimationFrame(step);
      } else {
        drawFrame(TOTAL_MS + 1000);
        animating = false;
        setCounts(finalState);
        setIsAnimating(false);
      }
    };
    rafId = window.requestAnimationFrame(step);
    ro.observe(container);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [particles, simulation, finalCounts, runNonce]);

  const total = simulation.totalBuyers;
  const stats: Array<{ dec: BuyerDecision; value: number }> = [
    { dec: 'BELI', value: counts.beli },
    { dec: 'TUNGGU_PROMO', value: counts.tunggu },
    { dec: 'BATAL_MAHAL', value: counts.batal },
  ];

  return (
    <section aria-label="Kanvas animasi stress-test 300 pembeli" className="card p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="heading text-base text-ink">Corong 300 pembeli</h2>
          <p className="mt-0.5 text-[13px] text-ink-muted">
            Satu titik = satu pembeli, masing-masing dengan daya beli dan
            kepekaan promo sendiri. Kanal:{' '}
            <span className="font-medium text-ink">{simulation.channelName}</span>.
          </p>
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
            className="btn btn-outline btn-sm"
          >
            {runNonce > 0 || !isAnimating ? (
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
            {isAnimating ? 'Mengalirkan…' : 'Ulangi simulasi'}
          </button>
        </div>
      </div>

      {/* Live counters: tabular figures, no jitter while counting */}
      <dl className="mt-5 grid grid-cols-3 divide-x divide-line border-y border-line">
        {stats.map(({ dec, value }) => {
          const meta = BUCKET_META[dec];
          return (
            <div key={dec} className="px-3 py-3 first:pl-0 sm:px-5">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <span aria-hidden="true" className={`h-2 w-2 rounded-full ${meta.swatch}`} />
                <span className="truncate">
                  <span className="sm:hidden">{meta.short}</span>
                  <span className="hidden sm:inline">{meta.label}</span>
                </span>
              </dt>
              <dd className="mt-1 flex flex-wrap items-baseline gap-x-2">
                <span
                  className="font-mono-num text-2xl font-semibold tracking-tight sm:text-3xl"
                  style={{ color: meta.text }}
                >
                  {value}
                </span>
                <span className="font-mono-num text-xs text-ink-muted">
                  {((value / total) * 100).toFixed(1)}%
                </span>
              </dd>
            </div>
          );
        })}
      </dl>

      <div ref={containerRef} className="mt-4">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Simulasi 300 pembeli di ${simulation.channelName}: ${simulation.beliCount} beli, ${simulation.tungguPromoCount} tunggu promo, ${simulation.batalMahalCount} batal karena kemahalan.`}
          className="block w-full"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-muted">
        <span className="font-mono-num" aria-live="off">
          {isAnimating ? `${counts.arrived}/300 pembeli tiba` : '300/300 pembeli selesai'}
        </span>
        <span>
          Laba bersih 300 pembeli{' '}
          <strong
            className={`font-mono-num font-semibold ${
              simulation.totalNetProfitRp <= 0 ? 'text-danger-fg' : 'text-accent'
            }`}
          >
            {formatRupiah(simulation.totalNetProfitRp)}
          </strong>
        </span>
      </div>
    </section>
  );
}
