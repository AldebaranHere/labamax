import { ArrowRight, Check } from 'lucide-react';
import { formatRupiah } from '../lib/core/channel-fees';
import type { BuyerSimulationResult } from '../lib/core/types';
import { AnimatedNumber } from './AnimatedNumber';

interface ProjectionCardProps {
  simulation: BuyerSimulationResult;
  currentPrice: number;
  computeTimeMs?: number;
  onApplyPrice: (price: number) => void;
}

const rp = (n: number) => formatRupiah(n);

/**
 * One story instead of two noisy cards: "your price now" (daily range
 * P10–P90 from the Monte Carlo band) vs "the optimal price", drawn on one
 * shared profit axis so the gap is visible at a glance.
 */
export function ProjectionCard({
  simulation,
  currentPrice,
  computeTimeMs,
  onApplyPrice,
}: ProjectionCardProps) {
  const { riskBand, optimalPricePoint: opt } = simulation;
  const isOptimal = currentPrice === opt.hargaJual;
  const delta = opt.totalNetProfitRp - simulation.totalNetProfitRp;
  const latencyLabel =
    computeTimeMs !== undefined
      ? computeTimeMs < 1
        ? '<1 ms'
        : `${Math.ceil(computeTimeMs)} ms`
      : '<5 ms';

  // Shared axis from 0 (or the lowest loss) to the best value seen.
  const now = simulation.totalNetProfitRp;
  const lo = Math.min(0, riskBand.p10NetProfitRp, now, opt.totalNetProfitRp);
  const hi = Math.max(riskBand.p90NetProfitRp, now, opt.totalNetProfitRp, 1);
  const pos = (v: number) => `${(((v - lo) / (hi - lo)) * 100).toFixed(2)}%`;
  const bandLeft = pos(riskBand.p10NetProfitRp);
  const bandWidth = `${(((riskBand.p90NetProfitRp - riskBand.p10NetProfitRp) / (hi - lo)) * 100).toFixed(2)}%`;

  return (
    <section aria-label="Proyeksi laba 300 pembeli" className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="heading text-base text-ink">Proyeksi laba · 300 pembeli</h2>
          <p className="text-[13px] text-ink-muted">
            {simulation.channelName} · {riskBand.trialCount.toLocaleString('id-ID')} percobaan Monte Carlo trafik ±20%
          </p>
        </div>
        <span className="font-mono-num inline-flex items-center rounded-full border border-accent/30 bg-accent-tint px-3 py-1 text-[11px] font-bold text-accent">
          {riskBand.trialCount.toLocaleString('id-ID')} simulasi · {latencyLabel} · 0 Halusinasi AI
        </span>
      </div>

      {/* Shared axis */}
      <div className="mt-6" aria-hidden="true">
        <div className="relative mx-3 h-14">
          {/* track */}
          <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-subtle" />
          {/* current price: P10–P90 band */}
          <div
            className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-[#94A3B8]/70 transition-[left,width] duration-500 ease-out"
            style={{ left: bandLeft, width: bandWidth }}
          />
          {/* current price marker */}
          <div
            className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-ink shadow-[0_1px_4px_rgb(15_23_42/0.35)] transition-[left] duration-500 ease-out"
            style={{ left: pos(now) }}
          />
          <span
            className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold text-ink transition-[left] duration-500 ease-out"
            style={{ left: pos(now) }}
          >
            Hargamu
          </span>
          {/* optimal marker */}
          {!isOptimal && (
            <>
              <div
                className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-accent shadow-[0_0_0_4px_rgb(4_120_87/0.18)] transition-[left] duration-500 ease-out"
                style={{ left: pos(opt.totalNetProfitRp) }}
              />
              <span
                className="absolute bottom-0 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold text-accent transition-[left] duration-500 ease-out"
                style={{ left: pos(opt.totalNetProfitRp) }}
              >
                Optimal
              </span>
            </>
          )}
        </div>
        <div className="font-mono-num mx-3 mt-1 flex flex-wrap justify-between gap-y-1.5 text-[11px] text-ink-muted">
          <span>{rp(lo)}</span>
          <span className="inline-flex items-center gap-1.5 font-sans max-sm:order-last max-sm:w-full max-sm:justify-center">
            <span className="h-1.5 w-5 rounded-full bg-[#94A3B8]/70" aria-hidden="true" />
            rentang hari sepi–ramai di hargamu
          </span>
          <span>{rp(hi)}</span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Now */}
        <div className="rounded-[18px] bg-ground p-4 shadow-[0_0_0_1px_var(--border-subtle)]">
          <p className="flex items-center gap-2 text-xs font-medium text-ink-muted">
            <span className="h-2.5 w-2.5 rounded-full bg-ink" aria-hidden="true" />
            Hargamu sekarang · <span className="font-mono-num text-ink">{rp(currentPrice)}</span>
          </p>
          <p className="font-mono-num mt-2 whitespace-nowrap text-[1.75rem] font-semibold leading-none tracking-tight text-ink">
            <AnimatedNumber value={now} format={(n) => rp(n)} />
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {simulation.beliCount}/{simulation.totalBuyers} pembeli beli ({((simulation.beliCount / simulation.totalBuyers) * 100).toFixed(1)}%)
          </p>
          <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 text-xs">
            <div>
              <dt className="text-ink-muted">Hari sepi VaR (P10)</dt>
              <dd className={`font-mono-num font-semibold ${riskBand.p10NetProfitRp <= 0 ? 'text-danger-fg' : 'text-ink'}`}>
                {rp(riskBand.p10NetProfitRp)}
              </dd>
            </div>
            <div className="text-center">
              <dt className="text-ink-muted">Normal (P50)</dt>
              <dd className="font-mono-num font-semibold text-ink">{rp(riskBand.p50NetProfitRp)}</dd>
            </div>
            <div className="text-right">
              <dt className="text-ink-muted">Hari ramai (P90)</dt>
              <dd className="font-mono-num font-semibold text-ink">{rp(riskBand.p90NetProfitRp)}</dd>
            </div>
          </dl>
        </div>

        {/* Optimal */}
        <div className="flex flex-col rounded-[18px] bg-accent-tint p-4 shadow-[0_0_0_1px_rgb(4_120_87/0.2)]">
          <p className="flex items-center gap-2 text-xs font-medium text-safe-fg">
            <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
            Harga optimal · <span className="font-mono-num font-semibold">{rp(opt.hargaJual)}</span>
          </p>
          <p className="font-mono-num mt-2 whitespace-nowrap text-[1.75rem] font-semibold leading-none tracking-tight text-accent">
            <AnimatedNumber value={opt.totalNetProfitRp} format={(n) => rp(n)} />
          </p>
          <p className="mt-1 text-xs text-safe-fg">
            {opt.convertedBuyers}/300 pembeli beli ({opt.conversionPct}%)
            {!isOptimal && delta > 0 && (
              <>
                {' · '}
                <strong className="font-mono-num">+{rp(delta)}</strong> dari hargamu
              </>
            )}
          </p>
          <div className="mt-auto pt-3">
            <button
              type="button"
              onClick={() => onApplyPrice(opt.hargaJual)}
              disabled={isOptimal}
              className="btn btn-outline-accent w-full"
            >
              {isOptimal ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" /> Hargamu sudah optimal
                </>
              ) : (
                <>
                  Terapkan <span className="font-mono-num">{rp(opt.hargaJual)}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
