import { useId } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatRupiah } from '../lib/core/channel-fees';
import { CHART } from '../lib/ui/chart-tokens';
import type {
  BuyerSimulationResult,
  ChannelEvaluation,
  ChannelId,
  PriceSweepPoint,
} from '../lib/core/types';

interface OptimalPriceChartProps {
  evaluations: ChannelEvaluation[];
  selectedChannelId: ChannelId;
  simulation: BuyerSimulationResult;
  currentPrice?: number;
  onSelectChannel: (channelId: ChannelId) => void;
  onApplyOptimalPrice: (optimalPrice: number) => void;
}

const INK_MUTED = CHART.inkMuted;
const GRID = CHART.grid;
// The curve is a sweep of options (blue); only the loss region uses red.
const SAFE = CHART.blue.electric;
const LOSS = CHART.loss;

function formatCompactRp(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1).replace('.', ',')}jt`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}rb`;
  return `${sign}${abs}`;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: PriceSweepPoint }>;
}

export function SweepTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  const loss = pt.totalNetProfitRp <= 0;

  return (
    <div className="min-w-[13rem] rounded-[10px] border border-line bg-surface/95 p-3 text-xs shadow-[0_8px_24px_-8px_rgb(8_15_30/0.2)] backdrop-blur">
      <p className="text-[11px] text-ink-muted">Harga jual</p>
      <p className="font-mono-num text-sm font-semibold text-ink">
        {formatRupiah(pt.hargaJual)}
      </p>
      <dl className="mt-2 space-y-1 border-t border-line pt-2">
        <div className="flex justify-between gap-4">
          <dt className="text-ink-muted">Pembeli</dt>
          <dd className="font-mono-num text-ink">
            {pt.convertedBuyers}/300 · {pt.conversionPct}%
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-muted">Laba / unit</dt>
          <dd className={`font-mono-num ${pt.labaBersihPerUnit <= 0 ? 'text-danger-fg' : 'text-ink'}`}>
            {formatRupiah(pt.labaBersihPerUnit)}
          </dd>
        </div>
        <div className="flex justify-between gap-4 pt-0.5">
          <dt className="font-medium text-ink">Total laba</dt>
          <dd className={`font-mono-num font-semibold ${loss ? 'text-danger-fg' : 'text-ink'}`}>
            {formatRupiah(pt.totalNetProfitRp)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

interface CalloutProps {
  viewBox?: { x?: number; y?: number };
  text: string;
}

/** Direct label on the optimum dot: no legend lookup needed. */
export function OptimumCallout({ viewBox, text }: CalloutProps) {
  const x = viewBox?.x ?? 0;
  const y = viewBox?.y ?? 0;
  const w = text.length * 7 + 20;
  return (
    <g transform={`translate(${x - w / 2}, ${y - 38})`} pointerEvents="none">
      <rect width={w} height={24} rx={6} fill={CHART.ink} />
      <path d={`M${w / 2 - 5} 24 L${w / 2} 29 L${w / 2 + 5} 24 Z`} fill={CHART.ink} />
      <text
        x={w / 2}
        y={16}
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize={11.5}
        fontWeight={600}
        fontFamily={CHART.font}
      >
        {text}
      </text>
    </g>
  );
}

export function OptimalPriceChart({
  evaluations,
  selectedChannelId,
  simulation,
  currentPrice,
  onSelectChannel,
  onApplyOptimalPrice,
}: OptimalPriceChartProps) {
  const optimal = simulation.optimalPricePoint;
  const gradId = useId().replace(/:/g, '');
  const data = simulation.priceSweep;

  // Split stroke/fill colour exactly at Rp 0 (profit above, loss below).
  const values = data.map((d) => d.totalNetProfitRp);
  const maxV = Math.max(...values, 0);
  const minV = Math.min(...values, 0);
  const zeroOffset = maxV === minV ? 1 : maxV / (maxV - minV);
  const minX = data[0]?.hargaJual ?? 0;
  const maxX = data[data.length - 1]?.hargaJual ?? 0;
  const showCurrent =
    currentPrice !== undefined && currentPrice >= minX && currentPrice <= maxX;

  return (
    <section
      aria-label="Kurva laba bersih terhadap harga jual"
      className="card p-5 sm:p-7"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="heading text-xl text-ink">Kurva harga optimal</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Laba 300 pembeli di 15 titik harga ·{' '}
            <span className="font-medium text-ink">{simulation.channelName}</span>.
          </p>
        </div>

        <div className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none]">
          <div className="seg" role="tablist" aria-label="Pilih kanal kurva">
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
      </div>

      <div className="mt-5 flex flex-col gap-4 border-y border-line py-4 sm:flex-row sm:items-center sm:justify-between">
        <dl className="flex flex-wrap gap-x-10 gap-y-4">
          <div>
            <dt className="text-xs text-ink-muted">Harga optimal</dt>
            <dd className="metric mt-1.5 text-2xl text-ink sm:text-3xl">
              {formatRupiah(optimal.hargaJual)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Laba maksimal · 300 pembeli</dt>
            <dd className="metric mt-1.5 text-xl text-ink sm:text-2xl">
              {formatRupiah(optimal.totalNetProfitRp)}
            </dd>
          </div>
        </dl>
        <button
          type="button"
          onClick={() => onApplyOptimalPrice(optimal.hargaJual)}
          disabled={currentPrice === optimal.hargaJual}
          className="btn btn-outline-accent"
        >
          {currentPrice === optimal.hargaJual ? 'Harga optimal aktif' : 'Terapkan harga optimal'}
        </button>
      </div>

      <div
        className="mt-4 h-64 w-full sm:h-80"
        role="img"
        aria-label={`Kurva laba. Harga optimal ${formatRupiah(optimal.hargaJual)} dengan total laba ${formatRupiah(optimal.totalNetProfitRp)}.`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 44, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={`${gradId}-stroke`} x1="0" y1="0" x2="0" y2="1">
                <stop offset={zeroOffset} stopColor={SAFE} />
                <stop offset={zeroOffset} stopColor={LOSS} />
              </linearGradient>
              <linearGradient id={`${gradId}-fill`} x1="0" y1="0" x2="0" y2="1">
                <stop offset={0} stopColor={SAFE} stopOpacity={0.22} />
                <stop offset={zeroOffset} stopColor={SAFE} stopOpacity={0.02} />
                <stop offset={zeroOffset} stopColor={LOSS} stopOpacity={0.04} />
                <stop offset={1} stopColor={LOSS} stopOpacity={0.14} />
              </linearGradient>
              {/* Adapted from Evil Charts (MIT) DottedPattern: dot texture used as a mask */}
              <pattern id={`${gradId}-dots`} x="0" y="0" width="6" height="6" patternUnits="userSpaceOnUse">
                <circle cx="3" cy="3" r="0.9" fill={CHART.ink} fillOpacity={0.16} />
              </pattern>
              {/* Adapted from Evil Charts (MIT) GlowFilter: blurred copy merged under the line */}
              <filter id={`${gradId}-glow`} x="-20%" y="-50%" width="140%" height="200%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
                <feColorMatrix
                  in="blur"
                  type="matrix"
                  values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.9 0"
                  result="glow"
                />
                <feMerge>
                  <feMergeNode in="glow" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis
              dataKey="hargaJual"
              type="number"
              domain={[minX, maxX]}
              tickFormatter={formatCompactRp}
              tick={{ fontSize: 11, fill: INK_MUTED, fontFamily: CHART.font }}
              axisLine={false}
              tickLine={false}
              tickMargin={10}
              minTickGap={24}
            />
            <YAxis
              tickFormatter={formatCompactRp}
              tick={{ fontSize: 11, fill: INK_MUTED, fontFamily: CHART.font }}
              axisLine={false}
              tickLine={false}
              width={52}
              tickCount={5}
            />
            <Tooltip
              content={<SweepTooltip />}
              cursor={{ stroke: CHART.cursor, strokeWidth: 1 }}
              isAnimationActive={false}
            />
            <ReferenceLine y={0} stroke={CHART.axis} />
            {showCurrent && (
              <ReferenceLine
                x={currentPrice}
                stroke={CHART.cursor}
                strokeDasharray="3 4"
                label={{
                  value: 'Hargamu',
                  position: 'insideTopRight',
                  fill: INK_MUTED,
                  fontSize: 11,
                  offset: 6,
                }}
              />
            )}
            {/* 1: colour wash (profit green / loss red) */}
            <Area
              type="monotone"
              dataKey="totalNetProfitRp"
              stroke="none"
              fill={`url(#${gradId}-fill)`}
              activeDot={false}
              isAnimationActive={false}
            />
            {/* 2: dotted texture on top of the wash */}
            <Area
              type="monotone"
              dataKey="totalNetProfitRp"
              stroke="none"
              fill={`url(#${gradId}-dots)`}
              activeDot={false}
              isAnimationActive={false}
            />
            {/* 3: glowing profit line */}
            <Area
              type="monotone"
              dataKey="totalNetProfitRp"
              stroke={`url(#${gradId}-stroke)`}
              strokeWidth={2.5}
              fill="none"
              activeDot={{ r: 4, stroke: CHART.surface, strokeWidth: 2, fill: CHART.ink }}
              isAnimationActive={false}
            />
            <ReferenceDot
              x={optimal.hargaJual}
              y={optimal.totalNetProfitRp}
              r={6}
              fill={CHART.ink}
              stroke={CHART.surface}
              strokeWidth={2.5}
              label={<OptimumCallout text={`Optimal ${formatCompactRp(optimal.hargaJual)}`} />}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
