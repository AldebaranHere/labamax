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
  onSelectChannel: (channelId: ChannelId) => void;
  onApplyOptimalPrice: (optimalPrice: number) => void;
}

function formatCompactRp(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(1)}jt`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)}rb`;
  }
  return `${sign}${abs}`;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: PriceSweepPoint }>;
}

function SweepTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;

  return (
    <div className="rounded-md border border-line bg-surface p-3 text-xs shadow-sm">
      <p className="font-mono-num font-bold text-ink">
        Harga Jual: {formatRupiah(pt.hargaJual)}
      </p>
      <dl className="mt-1.5 space-y-1">
        <div className="flex justify-between gap-4">
          <dt className="text-ink-muted">Pembeli konversi</dt>
          <dd className="font-mono-num font-semibold text-ink">
            {pt.convertedBuyers} / 300 ({pt.conversionPct}%)
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-muted">Laba / unit</dt>
          <dd
            className={`font-mono-num font-semibold ${
              pt.labaBersihPerUnit <= 0 ? 'text-danger-fg' : 'text-ink'
            }`}
          >
            {formatRupiah(pt.labaBersihPerUnit)}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-line pt-1">
          <dt className="font-medium text-ink">Total Laba Bersih</dt>
          <dd
            className={`font-mono-num font-bold ${
              pt.totalNetProfitRp <= 0 ? 'text-danger-fg' : 'text-accent'
            }`}
          >
            {formatRupiah(pt.totalNetProfitRp)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function OptimalPriceChart({
  evaluations,
  selectedChannelId,
  simulation,
  onSelectChannel,
  onApplyOptimalPrice,
}: OptimalPriceChartProps) {
  const optimal = simulation.optimalPricePoint;

  return (
    <section
      aria-label="Kurva laba bersih terhadap harga jual"
      className="rounded-lg border border-line bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-ink">
            Kurva Harga Optimal (Simulasi 300 Pembeli)
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Membandingkan total laba bersih (bukan omzet kotor) pada 15 titik
            harga di <strong>{simulation.channelName}</strong>.
          </p>
        </div>

        <div
          className="flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="Pilih kanal kurva"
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
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 rounded-md bg-subtle p-3 sm:grid-cols-3">
        <div>
          <span className="block text-xs text-ink-muted">
            Harga Optimal Rekomendasi
          </span>
          <span className="font-mono-num mt-0.5 block text-base font-bold text-accent">
            {formatRupiah(optimal.hargaJual)}
          </span>
        </div>
        <div>
          <span className="block text-xs text-ink-muted">
            Estimasi Laba Maksimal (300 Pembeli)
          </span>
          <span className="font-mono-num mt-0.5 block text-base font-bold text-ink">
            {formatRupiah(optimal.totalNetProfitRp)}
          </span>
        </div>
        <div className="flex items-center sm:justify-end">
          <button
            type="button"
            onClick={() => onApplyOptimalPrice(optimal.hargaJual)}
            className="min-h-11 rounded-md border border-accent bg-surface px-3.5 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent-tint active:scale-[0.96]"
          >
            Terapkan Harga Optimal
          </button>
        </div>
      </div>

      <div className="mt-4 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={simulation.priceSweep}
            margin={{ top: 12, right: 16, left: 4, bottom: 4 }}
          >
            <defs>
              <linearGradient
                id="labamaxProfitFill"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="5%" stopColor="#047857" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#047857" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis
              dataKey="hargaJual"
              tickFormatter={formatCompactRp}
              tick={{
                fontSize: 11,
                fill: '#475569',
                fontFamily: 'JetBrains Mono',
              }}
              stroke="#CBD5E1"
            />
            <YAxis
              tickFormatter={formatCompactRp}
              tick={{
                fontSize: 11,
                fill: '#475569',
                fontFamily: 'JetBrains Mono',
              }}
              stroke="#CBD5E1"
              width={56}
            />
            <Tooltip content={<SweepTooltip />} />
            <ReferenceLine y={0} stroke="#991B1B" strokeDasharray="4 4" />
            <ReferenceLine
              x={optimal.hargaJual}
              stroke="#047857"
              strokeDasharray="4 4"
            />
            <Area
              type="monotone"
              dataKey="totalNetProfitRp"
              stroke="#047857"
              strokeWidth={2.5}
              fill="url(#labamaxProfitFill)"
              isAnimationActive={false}
            />
            <ReferenceDot
              x={optimal.hargaJual}
              y={optimal.totalNetProfitRp}
              r={5}
              fill="#047857"
              stroke="#FFFFFF"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
