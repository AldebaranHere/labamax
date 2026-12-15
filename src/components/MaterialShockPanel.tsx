import { useMemo, useState, type CSSProperties } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flame,
  PackagePlus,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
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
  if (status === 'RUGI_KRITIS') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-danger-bg px-2 py-0.5 text-xs font-bold text-danger-fg">
        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
        Rugi
      </span>
    );
  }
  if (status === 'MARGIN_TIPIS') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-warn-bg px-2 py-0.5 text-xs font-bold text-warn-fg">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        Tipis
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded bg-safe-bg px-2 py-0.5 text-xs font-bold text-safe-fg">
      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
      Aman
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

  return (
    <section
      aria-label="Simulator efek domino kenaikan bahan baku"
      className="rounded-xl border border-line bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
            <h2 className="text-base font-bold text-ink">
              Simulator Efek Domino Kenaikan Bahan Baku (5 Menu Terhubung)
            </h2>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Geser kenaikan harga 1 bahan baku bersama untuk melihat menu mana
            yang paling dulu jebol ke Kuning/Merah di{' '}
            <strong>{report.channelName}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['gofood', 'shopee', 'tokopedia'] as const).map((id) => {
            const rule = channelRules.find((r) => r.id === id);
            if (!rule) return null;
            const active = rule.id === activeRule.id;
            return (
              <button
                key={rule.id}
                type="button"
                aria-pressed={active}
                onClick={() => setChannelId(rule.id)}
                className={`min-h-11 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-accent bg-accent-tint text-accent'
                    : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink'
                }`}
              >
                {rule.shortName}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() =>
              setShocks({
                susu_uht: 0,
                biji_kopi: 0,
                cup_sablon: 0,
                gula_aren: 0,
              })
            }
            className="inline-flex min-h-11 items-center gap-1 rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset 0%</span>
          </button>
        </div>
      </div>

      {/* 4 Shared Ingredient Sliders */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SHARED_INGREDIENTS.map((ing) => {
          const val = shocks[ing.id];
          return (
            <div
              key={ing.id}
              className="rounded-lg border border-line bg-ground p-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor={`shock-${ing.id}`}
                  className="text-xs font-semibold text-ink"
                >
                  {ing.label}
                </label>
                <span
                  className={`font-mono-num text-xs font-bold ${
                    val > 0 ? 'text-danger-fg' : 'text-ink-muted'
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
                onChange={(e) =>
                  setShocks((prev) => ({
                    ...prev,
                    [ing.id]: Number(e.target.value),
                  }))
                }
                className="studio-slider"
              />
            </div>
          );
        })}
      </div>

      {/* Ripple Table */}
      <div className="mt-4 overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-line bg-subtle text-ink-muted">
              <th className="px-3 py-2 font-semibold">Menu Terhubung</th>
              <th className="px-3 py-2 text-right font-semibold">HPP Baru</th>
              <th className="px-3 py-2 text-right font-semibold">Laba Baru</th>
              <th className="px-3 py-2 text-right font-semibold">
                Margin (Sebelum → Sesudah)
              </th>
              <th className="px-3 py-2 font-semibold">Status</th>
              <th className="px-3 py-2 text-right font-semibold">
                Harga Aman Baru
              </th>
            </tr>
          </thead>
          <tbody>
            {report.items.map((item) => (
              <tr
                key={item.id}
                className="border-b border-line last:border-b-0 hover:bg-ground"
              >
                <td className="px-3 py-2.5 font-semibold text-ink">
                  {item.namaMenu}
                  {item.breached && (
                    <span className="ml-2 rounded bg-danger-bg px-1.5 py-0.5 text-[10px] font-bold text-danger-fg">
                      Jebol
                    </span>
                  )}
                </td>
                <td className="font-mono-num px-3 py-2.5 text-right text-ink">
                  {formatRupiah(item.shockedHpp)}
                  {item.hppDeltaRp > 0 && (
                    <span className="ml-1 text-[11px] text-danger-fg">
                      (+{formatRupiah(item.hppDeltaRp)})
                    </span>
                  )}
                </td>
                <td
                  className={`font-mono-num px-3 py-2.5 text-right font-bold ${
                    item.shockedLabaBersih <= 0 ? 'text-danger-fg' : 'text-ink'
                  }`}
                >
                  {formatRupiah(item.shockedLabaBersih)}
                </td>
                <td className="font-mono-num px-3 py-2.5 text-right">
                  <span className="text-ink-muted">
                    {item.baseMarginPct.toFixed(1)}%
                  </span>{' '}
                  →{' '}
                  <strong
                    className={
                      item.shockedMarginPct < item.baseMarginPct
                        ? 'text-danger-fg'
                        : 'text-ink'
                    }
                  >
                    {item.shockedMarginPct.toFixed(1)}%
                  </strong>
                </td>
                <td className="px-3 py-2.5">
                  <StatusChip status={item.shockedStatus} />
                </td>
                <td className="font-mono-num px-3 py-2.5 text-right font-semibold text-accent">
                  {formatRupiah(item.hargaAmanBaruRp)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Contextual CTA to Patungan Grosir */}
      {hasAnyShock && (
        <div className="mt-4 flex flex-col gap-3 rounded-lg border border-accent/35 bg-accent-tint/60 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs text-ink">
            <PackagePlus
              className="mt-0.5 h-4 w-4 shrink-0 text-accent"
              aria-hidden="true"
            />
            <p>
              <strong>{report.rugiCount} menu rugi</strong> &amp;{' '}
              <strong>{report.breachedCount} menu turun status</strong> akibat
              kenaikan bahan baku. Gabung <strong>Patungan Grosir MOQ</strong>{' '}
              untuk menahan HPP bahan/kemasan tanpa menaikkan harga jual.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenKloterPage(firstRecommendedKloterId)}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-bold text-white transition-transform hover:bg-accent-hover active:scale-[0.96]"
          >
            <span>Cek Patungan Grosir untuk Turunkan HPP</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
