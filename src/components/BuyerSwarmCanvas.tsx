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
  delayMs: number;
  durationMs: number;
  startXRatio: number;
  targetXRatio: number;
  targetYRatio: number;
  curveOffsetRatio: number;
  radius: number;
}

const BUCKET_META: Record<
  BuyerDecision,
  {
    label: string;
    dotColor: string;
    bucketBg: string;
    bucketBorder: string;
    textColor: string;
    xMin: number;
    xMax: number;
  }
> = {
  BELI: {
    label: 'Beli',
    dotColor: '#047857',
    bucketBg: '#ECFDF5',
    bucketBorder: '#86EFAC',
    textColor: '#166534',
    xMin: 0.04,
    xMax: 0.31,
  },
  TUNGGU_PROMO: {
    label: 'Tunggu Promo',
    dotColor: '#D97706',
    bucketBg: '#FEF3C7',
    bucketBorder: '#FCD34D',
    textColor: '#92400E',
    xMin: 0.365,
    xMax: 0.635,
  },
  BATAL_MAHAL: {
    label: 'Batal Mahal',
    dotColor: '#DC2626',
    bucketBg: '#FEE2E2',
    bucketBorder: '#FCA5A5',
    textColor: '#991B1B',
    xMin: 0.69,
    xMax: 0.96,
  },
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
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
  const [hasPlayedOnce, setHasPlayedOnce] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [counts, setCounts] = useState(() => ({
    beli: simulation.beliCount,
    tunggu: simulation.tungguPromoCount,
    batal: simulation.batalMahalCount,
    arrived: simulation.totalBuyers,
  }));

  // Deterministic particle layout derived from simulation.buyers
  const particles = useMemo<Particle[]>(() => {
    const bucketSlot: Record<BuyerDecision, number> = {
      BELI: 0,
      TUNGGU_PROMO: 0,
      BATAL_MAHAL: 0,
    };
    const colsPerBucket = 14;

    return simulation.buyers.map((buyer, idx) => {
      const meta = BUCKET_META[buyer.decision];
      const slot = bucketSlot[buyer.decision]++;
      const col = slot % colsPerBucket;
      const row = Math.floor(slot / colsPerBucket);
      const colFrac = (col + 0.5) / colsPerBucket;
      const targetXRatio = meta.xMin + 0.015 + colFrac * (meta.xMax - meta.xMin - 0.03);
      const targetYRatio = Math.min(0.93, 0.64 + row * 0.031);

      // Deterministic pseudo-jitter from buyer.id (zero Math.random)
      const jitter = ((buyer.id * 37) % 100) / 100 - 0.5;
      const startXRatio = 0.5 + jitter * 0.12;
      const curveOffsetRatio = jitter * 0.08;

      return {
        decision: buyer.decision,
        delayMs: (idx / simulation.buyers.length) * 1450,
        durationMs: 650 + ((buyer.id * 19) % 240),
        startXRatio,
        targetXRatio,
        targetYRatio,
        curveOffsetRatio,
        radius: 3.1,
      };
    });
  }, [simulation]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const logicalHeight = 320;
    let logicalWidth = Math.max(300, container.clientWidth);

    const resizeCanvas = () => {
      logicalWidth = Math.max(300, container.clientWidth);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(logicalWidth * dpr);
      canvas.height = Math.round(logicalHeight * dpr);
      canvas.style.width = `${logicalWidth}px`;
      canvas.style.height = `${logicalHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();

    const drawFrame = (elapsedMs: number) => {
      ctx.clearRect(0, 0, logicalWidth, logicalHeight);

      // Subtle warm canvas background
      ctx.fillStyle = '#FAF9F6';
      ctx.fillRect(0, 0, logicalWidth, logicalHeight);

      // Top entry gate pill
      const gateW = Math.min(230, logicalWidth * 0.68);
      const gateH = 28;
      const gateX = (logicalWidth - gateW) / 2;
      const gateY = 12;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(gateX, gateY, gateW, gateH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.font = '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `300 Pembeli • ${formatRupiah(simulation.hargaSetelahPromoPerUnit)}/unit`,
        logicalWidth / 2,
        gateY + gateH / 2
      );

      // Subtle funnel guide lines from gate to 3 buckets
      const bucketTopY = Math.round(logicalHeight * 0.56);
      const bucketBottomY = logicalHeight - 12;
      const bucketH = bucketBottomY - bucketTopY;
      const decisions: BuyerDecision[] = ['BELI', 'TUNGGU_PROMO', 'BATAL_MAHAL'];

      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 1;
      for (const dec of decisions) {
        const meta = BUCKET_META[dec];
        const centerX = ((meta.xMin + meta.xMax) / 2) * logicalWidth;
        ctx.beginPath();
        ctx.moveTo(logicalWidth / 2, gateY + gateH);
        ctx.quadraticCurveTo(
          (logicalWidth / 2 + centerX) / 2,
          bucketTopY * 0.58,
          centerX,
          bucketTopY
        );
        ctx.stroke();
      }

      // Draw 3 conversion buckets
      for (const dec of decisions) {
        const meta = BUCKET_META[dec];
        const bx = meta.xMin * logicalWidth;
        const bw = (meta.xMax - meta.xMin) * logicalWidth;

        ctx.fillStyle = meta.bucketBg;
        ctx.strokeStyle = meta.bucketBorder;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(bx, bucketTopY, bw, bucketH, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = meta.textColor;
        ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(meta.label, bx + bw / 2, bucketTopY + 7);
      }

      // Draw particles
      let beliArrived = 0;
      let tungguArrived = 0;
      let batalArrived = 0;

      const startY = gateY + gateH + 4;

      for (const p of particles) {
        const localTime = elapsedMs - p.delayMs;
        if (localTime < 0) continue;

        const rawT = Math.min(1, localTime / p.durationMs);
        const eased = easeOutCubic(rawT);

        const startX = p.startXRatio * logicalWidth;
        const endX = p.targetXRatio * logicalWidth;
        const endY = p.targetYRatio * logicalHeight;
        const ctrlX = (startX + endX) / 2 + p.curveOffsetRatio * logicalWidth;
        const ctrlY = startY + (endY - startY) * 0.35;

        const inv = 1 - eased;
        const x = inv * inv * startX + 2 * inv * eased * ctrlX + eased * eased * endX;
        const y = inv * inv * startY + 2 * inv * eased * ctrlY + eased * eased * endY;

        ctx.fillStyle = BUCKET_META[p.decision].dotColor;
        ctx.beginPath();
        ctx.arc(x, y, p.radius, 0, Math.PI * 2);
        ctx.fill();

        if (rawT >= 1) {
          if (p.decision === 'BELI') beliArrived += 1;
          else if (p.decision === 'TUNGGU_PROMO') tungguArrived += 1;
          else batalArrived += 1;
        }
      }

      return {
        beli: beliArrived,
        tunggu: tungguArrived,
        batal: batalArrived,
        arrived: beliArrived + tungguArrived + batalArrived,
      };
    };

    const reducedMotion = prefersReducedMotion();
    const totalAnimDurationMs = 2400;

    if (reducedMotion) {
      drawFrame(totalAnimDurationMs + 500);
      setCounts({
        beli: simulation.beliCount,
        tunggu: simulation.tungguPromoCount,
        batal: simulation.batalMahalCount,
        arrived: simulation.totalBuyers,
      });
      setIsAnimating(false);
      setHasPlayedOnce(true);

      const ro = new ResizeObserver(() => {
        resizeCanvas();
        drawFrame(totalAnimDurationMs + 500);
      });
      ro.observe(container);
      return () => ro.disconnect();
    }

    let rafId = 0;
    let startTs = 0;
    let lastCountSync = 0;
    setIsAnimating(true);

    const step = (ts: number) => {
      if (!startTs) startTs = ts;
      const elapsed = ts - startTs;
      const current = drawFrame(elapsed);

      if (ts - lastCountSync >= 45 || elapsed >= totalAnimDurationMs) {
        lastCountSync = ts;
        setCounts(current);
      }

      if (elapsed < totalAnimDurationMs) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setCounts({
          beli: simulation.beliCount,
          tunggu: simulation.tungguPromoCount,
          batal: simulation.batalMahalCount,
          arrived: simulation.totalBuyers,
        });
        setIsAnimating(false);
        setHasPlayedOnce(true);
      }
    };

    rafId = window.requestAnimationFrame(step);

    const ro = new ResizeObserver(() => {
      resizeCanvas();
      drawFrame(totalAnimDurationMs + 500);
    });
    ro.observe(container);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [particles, simulation, runNonce]);

  return (
    <section
      aria-label="Kanvas animasi stress-test 300 pembeli"
      className="rounded-lg border border-line bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-base font-bold text-ink">
            Corong Konversi 300 Pembeli ({simulation.channelName})
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Tiap titik mewakili 1 pembeli dengan daya beli (WTP) &amp;
            sensitivitas promo berbeda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex flex-wrap gap-1.5"
            role="tablist"
            aria-label="Pilih kanal simulasi 300 pembeli"
          >
            {evaluations.map((ev) => {
              const active = ev.channelId === selectedChannelId;
              return (
                <button
                  key={ev.channelId}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectChannel(ev.channelId)}
                  className={`min-h-11 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-accent bg-accent-tint text-accent'
                      : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink'
                  }`}
                >
                  {ev.shortName}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setRunNonce((n) => n + 1)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
          >
            {hasPlayedOnce ? (
              <>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Ulangi Simulasi</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Jalankan Simulasi 300 Pembeli</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Live tabular-nums counters */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-md border border-[#86EFAC] bg-safe-bg p-3 text-safe-fg">
          <span className="block text-xs font-semibold">Beli</span>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="font-mono-num text-xl font-extrabold sm:text-2xl">
              {counts.beli}
            </span>
            <span className="font-mono-num text-xs opacity-85">
              ({((counts.beli / simulation.totalBuyers) * 100).toFixed(1)}%)
            </span>
          </div>
        </div>

        <div className="rounded-md border border-[#FCD34D] bg-warn-bg p-3 text-warn-fg">
          <span className="block text-xs font-semibold">Tunggu Promo</span>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="font-mono-num text-xl font-extrabold sm:text-2xl">
              {counts.tunggu}
            </span>
            <span className="font-mono-num text-xs opacity-85">
              ({((counts.tunggu / simulation.totalBuyers) * 100).toFixed(1)}%)
            </span>
          </div>
        </div>

        <div className="rounded-md border border-[#FCA5A5] bg-danger-bg p-3 text-danger-fg">
          <span className="block text-xs font-semibold">Batal Mahal</span>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="font-mono-num text-xl font-extrabold sm:text-2xl">
              {counts.batal}
            </span>
            <span className="font-mono-num text-xs opacity-85">
              ({((counts.batal / simulation.totalBuyers) * 100).toFixed(1)}%)
            </span>
          </div>
        </div>
      </div>

      {/* 60-fps HTML5 Canvas */}
      <div
        ref={containerRef}
        className="mt-4 overflow-hidden rounded-lg border border-line bg-ground"
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Simulasi 300 pembeli di ${simulation.channelName}: ${simulation.beliCount} beli, ${simulation.tungguPromoCount} tunggu promo, ${simulation.batalMahalCount} batal mahal.`}
          className="block w-full"
        />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <span className="font-mono-num">
          Status: {isAnimating ? `Mengalirkan (${counts.arrived}/300)` : '300/300 pembeli selesai'}
        </span>
        <span>
          Estimasi Laba Bersih 300 Pembeli:{' '}
          <strong
            className={`font-mono-num ${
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
