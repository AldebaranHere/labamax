import { useMemo, useState, type CSSProperties } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { formatRupiah } from '../lib/core/channel-fees';
import { statusMeta } from '../lib/ui/status';
import {
  SHARED_INGREDIENTS,
  simulateMaterialShock,
} from '../lib/core/material-shock';
import type {
  ChannelId,
  ChannelRule,
  IngredientId,
  KloterBatch,
} from '../lib/core/types';

interface MaterialShockPanelProps {
  channelRules: ChannelRule[];
  kloters: KloterBatch[];
  onOpenKloterPage: (kloterId?: string) => void;
}

function sliderProgressStyle(value: number, max: number): CSSProperties {
  const pct = max > 0 ? (Math.min(max, Math.max(0, value)) / max) * 100 : 0;
  return { '--slider-progress': `${pct.toFixed(1)}%` } as CSSProperties;
}

export function MaterialShockPanel({
  channelRules,
  kloters,
  onOpenKloterPage,
}: MaterialShockPanelProps) {
  const [channelId, setChannelId] = useState<ChannelId>('gofood');
  const [shocks, setShocks] = useState<Record<IngredientId, number>>({
    susu_uht: 15,
    biji_kopi: 0,
    cup_sablon: 15,
    gula_aren: 0,
  });

  const activeRule = useMemo(
    () => channelRules.find((r) => r.id === channelId) ?? channelRules[0],
    [channelRules, channelId]
  );

  const report = useMemo(
    () =>
      simulateMaterialShock(shocks, activeRule, {
        targetMarginPct: 20,
        kloters,
      }),
    [shocks, activeRule, kloters]
  );

  const hasAnyShock = Object.values(shocks).some((v) => v > 0);
  const firstRecommendedKloterId =
    report.recommendedKloterIds[0] ?? 'kloter-cup-sablon-tembalang';

  const maxMargin = Math.max(40, ...report.items.map((i) => i.baseMarginPct));
  const marginW = (v: number) => `${Math.max(0, Math.min(100, (v / maxMargin) * 100))}%`;

  return (
    <section aria-label="Simulator efek domino kenaikan bahan baku" className="card p-5 sm:p-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-xl">
          <h2 className="heading text-2xl text-ink">Kalau harga bahan naik</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
            Satu bahan dipakai banyak menu. Geser, lihat menu mana yang kena duluan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="seg" role="group" aria-label="Kanal">
            {(['gofood', 'shopee', 'tokopedia'] as const).map((id) => {
              const rule = channelRules.find((r) => r.id === id);
              if (!rule) return null;
              return (
                <button
                  key={rule.id}
                  type="button"
                  aria-pressed={rule.id === activeRule.id}
                  onClick={() => setChannelId(rule.id)}
                  className="seg-item"
                >
                  {rule.shortName}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setShocks({ susu_uht: 0, biji_kopi: 0, cup_sablon: 0, gula_aren: 0 })}
            className="btn btn-ghost btn-sm"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left: what got more expensive */}
        <div className="lg:col-span-4">
          <p className="mono text-ink-muted">bahan yang naik</p>
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-subtle/60">
            {SHARED_INGREDIENTS.map((ing) => {
              const val = shocks[ing.id];
              return (
                <li key={ing.id} className="px-4 pb-1 pt-3.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <label htmlFor={`shock-${ing.id}`} className="text-sm font-semibold text-ink">
                      {ing.label}
                    </label>
                    <span
                      className={`font-mono-num rounded-full px-2 py-0.5 text-xs font-bold ${
                        val > 0 ? 'bg-warn-bg text-warn-fg' : 'bg-white text-ink-muted'
                      }`}
                    >
                      +{val}%
                    </span>
                  </div>
                  <input
                    id={`shock-${ing.id}`}
                    name={`shock_${ing.id}`}
                    type="range"
                    min={0}
                    max={40}
                    step={5}
                    value={val}
                    aria-valuetext={`naik ${val} persen`}
                    style={sliderProgressStyle(val, 40)}
                    onChange={(e) => setShocks((prev) => ({ ...prev, [ing.id]: Number(e.target.value) }))}
                    className="studio-slider"
                  />
                </li>
              );
            })}
          </ul>

          <div className="mt-4 rounded-2xl bg-midnight p-5 text-white">
            <div className="flex gap-6">
              <div>
                <p className="metric text-3xl">{report.rugiCount}</p>
                <p className="mt-1 text-xs text-white/65">menu rugi</p>
              </div>
              <div>
                <p className="metric text-3xl">{report.breachedCount}</p>
                <p className="mt-1 text-xs text-white/65">turun status</p>
              </div>
            </div>
            {hasAnyShock && (
              <button
                type="button"
                onClick={() => onOpenKloterPage(firstRecommendedKloterId)}
                className="btn btn-light btn-sm mt-4 w-full"
              >
                Tahan modal lewat patungan
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Right: every menu, one readable row each */}
        <div className="lg:col-span-8">
          <div className="flex items-baseline justify-between gap-3">
            <p className="mono text-ink-muted">menu di {report.channelName.split(' /')[0].toLowerCase()}</p>
            <p className="flex items-center gap-3 text-xs text-ink-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-4 rounded-full bg-line-strong" aria-hidden="true" /> sebelum
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-4 rounded-full bg-electric" aria-hidden="true" /> sesudah
              </span>
            </p>
          </div>
          <ul className="mt-3 space-y-2">
            {report.items.map((item) => {
              const meta = statusMeta(item.shockedStatus);
              const down = item.shockedMarginPct < item.baseMarginPct - 0.05;
              const barCls =
                item.shockedStatus === 'RUGI_KRITIS'
                  ? 'bg-loss'
                  : item.shockedStatus === 'MARGIN_TIPIS'
                    ? 'bg-caution'
                    : 'bg-electric';
              return (
                <li key={item.id} className="row-hover rounded-2xl border border-line bg-white px-4 py-4 sm:px-5">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-semibold text-ink">
                        {item.namaMenu}
                        <span className={`badge ${meta.badge}`}>{meta.label}</span>
                      </p>
                      <p className="font-mono-num mt-1 text-xs text-ink-muted">
                        modal {formatRupiah(item.shockedHpp)}
                        {item.hppDeltaRp > 0 && <span className="text-warn-fg"> (+{formatRupiah(item.hppDeltaRp)})</span>}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`metric text-xl ${item.shockedLabaBersih <= 0 ? 'text-danger-fg' : 'text-ink'}`}
                      >
                        {formatRupiah(item.shockedLabaBersih)}
                      </p>
                      <p className="mt-1 text-xs text-ink-muted">laba / unit</p>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1">
                    <div className="space-y-1" aria-hidden="true">
                      <div className="h-1.5 rounded-full bg-subtle">
                        <div className="h-full rounded-full bg-line-strong" style={{ width: marginW(item.baseMarginPct) }} />
                      </div>
                      <div className="h-1.5 rounded-full bg-subtle">
                        <div
                          className={`h-full rounded-full transition-[width] duration-300 ${barCls}`}
                          style={{ width: marginW(item.shockedMarginPct) }}
                        />
                      </div>
                    </div>
                    <p className="font-mono-num whitespace-nowrap text-sm">
                      <span className="text-ink-muted">{item.baseMarginPct.toFixed(1)}%</span>
                      <span className="text-ink-muted"> → </span>
                      <span className={`font-bold ${down ? 'text-danger-fg' : 'text-ink'}`}>
                        {item.shockedMarginPct.toFixed(1)}%
                      </span>
                    </p>
                  </div>

                  <p className="mt-2 text-xs text-ink-muted">
                    Harga aman baru{' '}
                    <span className="font-mono-num font-bold text-ink">{formatRupiah(item.hargaAmanBaruRp)}</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
