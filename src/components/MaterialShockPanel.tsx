import { useMemo, useState, type CSSProperties } from 'react';
import { ArrowRight, PackagePlus, RotateCcw } from 'lucide-react';
import { formatRupiah } from '../lib/core/channel-fees';
import {
  SHARED_INGREDIENTS,
  simulateMaterialShock,
} from '../lib/core/material-shock';
import type {
  ChannelId,
  ChannelRule,
  GuardrailStatus,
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

function StatusChip({ status }: { status: GuardrailStatus }) {
  const [dot, label, tone] =
    status === 'RUGI_KRITIS'
      ? ['dot-danger', 'Rugi', 'text-danger-fg']
      : status === 'MARGIN_TIPIS'
        ? ['dot-warn', 'Tipis', 'text-warn-fg']
        : ['dot-safe', 'Aman', 'text-safe-fg'];
  return (
    <span className={`inline-flex items-center gap-2 text-xs font-semibold ${tone}`}>
      <span className={`dot ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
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

  // The weakest menu after the shock: lowest margin, ties broken by lowest laba.
  const weakest = [...report.items].sort(
    (x, y) => x.shockedMarginPct - y.shockedMarginPct || x.shockedLabaBersih - y.shockedLabaBersih
  )[0];
  const weakestKloter = kloters.find((k) => k.id === firstRecommendedKloterId);
  const SCALE = 40; // margin bar scale, %
  const toneOf = (st: GuardrailStatus) =>
    st === 'RUGI_KRITIS' ? 'text-danger-fg' : st === 'MARGIN_TIPIS' ? 'text-warn-fg' : 'text-safe-fg';
  const barOf = (st: GuardrailStatus) =>
    st === 'RUGI_KRITIS' ? '#DC2626' : st === 'MARGIN_TIPIS' ? '#D97706' : '#16A34A';

  return (
    <section aria-label="Simulator efek domino kenaikan bahan baku" className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="sec-title text-xl">Efek domino bahan baku</h2>
          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-ink-muted">
            Satu bahan naik, lima menu ikut terdampak. Geser kenaikannya dan lihat menu mana yang
            jebol duluan di <span className="font-medium text-ink">{report.channelName}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="seg" role="group" aria-label="Kanal simulasi bahan baku">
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
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {/* Ingredient shocks: four columns on one hairline */}
      <div className="grid grid-cols-1 border-y border-(--hair) sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-(--hair)">
        {SHARED_INGREDIENTS.map((ing) => {
          const val = shocks[ing.id];
          return (
            <div key={ing.id} className="py-4 lg:px-5 lg:first:pl-0 lg:last:pr-0">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={`shock-${ing.id}`} className="text-sm font-medium text-ink">
                  {ing.label}
                </label>
                <span
                  className={`font-mono-num rounded-md px-1.5 py-0.5 text-sm font-semibold ${
                    val > 0 ? 'bg-danger-bg text-danger-fg' : 'bg-subtle text-ink-muted'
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
            </div>
          );
        })}
      </div>

      {/* Spotlight: the weakest menu, with the bridge to Patungan Grosir */}
      {weakest && (
        <div
          className={`check-in flex flex-col gap-4 rounded-[18px] p-5 transition-colors duration-200 sm:flex-row sm:items-center sm:justify-between ${
            weakest.shockedStatus === 'AMAN' ? 'bg-surface ring-1 ring-(--hair)' : 'bg-[#181A20] text-white ring-1 ring-white/15'
          }`}
        >
          <div key={`${weakest.id}-${weakest.shockedHpp}`} className="check-in min-w-0">
            <p className={`label-xs ${weakest.shockedStatus === 'AMAN' ? '' : '!text-[#94A3B8]'}`}>Menu terlemah</p>
            <p className="mt-1 text-lg font-semibold">{weakest.namaMenu}</p>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono-num text-sm opacity-70">{weakest.baseMarginPct.toFixed(1)}%</span>
              <ArrowRight className="h-4 w-4 opacity-60" aria-hidden="true" />
              <span
                className={`figure text-4xl ${
                  weakest.shockedStatus === 'AMAN' ? 'text-safe-fg' : weakest.shockedStatus === 'RUGI_KRITIS' ? 'text-[#FCA5A5]' : 'text-[#FCD34D]'
                }`}
              >
                {weakest.shockedMarginPct.toFixed(1)}%
              </span>
              <span className="text-sm opacity-80">
                laba <span className="font-mono-num font-semibold">{formatRupiah(weakest.shockedLabaBersih)}</span>/porsi
              </span>
            </p>
          </div>
          {hasAnyShock && (
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <p className={`text-xs ${weakest.shockedStatus === 'AMAN' ? 'text-ink-muted' : 'text-[#CBD5E1]'}`}>
                {report.rugiCount} menu rugi · {report.breachedCount} menu turun status
              </p>
              <button
                type="button"
                onClick={() => onOpenKloterPage(firstRecommendedKloterId)}
                className={`btn ${weakest.shockedStatus === 'AMAN' ? 'btn-primary' : 'bg-white text-ink hover:bg-[#F1F5F9]'}`}
              >
                <PackagePlus className="h-4 w-4" aria-hidden="true" />
                {weakestKloter ? `Tahan HPP: kloter ${weakestKloter.kecamatan}` : 'Cek Patungan Grosir'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Ripple ledger: rows whose HPP changed flash, one after another */}
      <div className="overflow-x-auto rounded-2xl border border-ink/90">
        <table className="ledger min-w-180">
          <thead>
            <tr>
              <th className="text-left">Menu</th>
              <th className="text-right">HPP baru</th>
              <th className="text-right">Laba / porsi</th>
              <th className="w-[30%] text-left">Margin sebelum → sesudah</th>
              <th className="text-left">Status</th>
              <th className="text-right">Harga aman</th>
            </tr>
          </thead>
          <tbody>
            {report.items.map((item, i) => (
              <tr
                key={`${item.id}-${item.shockedHpp}`}
                data-status={item.shockedStatus}
                className={item.hppDeltaRp > 0 ? 'ripple-flash' : ''}
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <td className="font-medium text-ink">
                  {item.namaMenu}
                  {item.breached && (
                    <span className="ml-2 rounded-sm border border-[#DC2626] px-1 text-[10px] font-bold uppercase tracking-[0.08em] text-danger-fg">
                      Jebol
                    </span>
                  )}
                </td>
                <td className="num text-ink">
                  {formatRupiah(item.shockedHpp)}
                  {item.hppDeltaRp > 0 && (
                    <span className="block text-[11px] text-danger-fg">+{formatRupiah(item.hppDeltaRp)}</span>
                  )}
                </td>
                <td className={`num font-semibold ${item.shockedLabaBersih <= 0 ? 'text-danger-fg' : 'text-ink'}`}>
                  {formatRupiah(item.shockedLabaBersih)}
                </td>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="relative h-2 flex-1 rounded-full bg-subtle" aria-hidden="true">
                      <span
                        className="absolute inset-y-0 left-0 rounded-full bg-[#CBD5E1]"
                        style={{ width: `${Math.max(0, Math.min(100, (item.baseMarginPct / SCALE) * 100))}%` }}
                      />
                      <span
                        className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-500 ease-out"
                        style={{
                          width: `${Math.max(0, Math.min(100, (item.shockedMarginPct / SCALE) * 100))}%`,
                          backgroundColor: barOf(item.shockedStatus),
                        }}
                      />
                    </div>
                    <span className="font-mono-num w-[7.5rem] shrink-0 text-right text-xs">
                      <span className="text-ink-muted">{item.baseMarginPct.toFixed(1)}</span>
                      {' → '}
                      <strong className={toneOf(item.shockedStatus)}>{item.shockedMarginPct.toFixed(1)}%</strong>
                    </span>
                  </div>
                </td>
                <td>
                  <StatusChip status={item.shockedStatus} />
                </td>
                <td className="num font-semibold text-accent">{formatRupiah(item.hargaAmanBaruRp)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
