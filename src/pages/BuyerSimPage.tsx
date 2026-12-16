import { useMemo, type CSSProperties } from 'react';
import { ArrowRight, Download, Printer } from 'lucide-react';
import { formatCompactRp } from '../lib/ui/status';
import { BuyerSwarmCanvas } from '../components/BuyerSwarmCanvas';
import { MaterialShockPanel } from '../components/MaterialShockPanel';
import { compareEceranVsKloter } from '../lib/core/buyer-simulator';
import { formatRupiah } from '../lib/core/channel-fees';
import { applyKloterToSku } from '../lib/core/kloter-engine';
import type {
  BuyerSimulationResult,
  ChannelEvaluation,
  ChannelId,
  ChannelRule,
  KloterBatch,
  SkuInput,
  SkuPreset,
} from '../lib/core/types';
import { SKU_PRESETS } from '../lib/storage/demo-store';
import { PRICE_POS_MAX, priceSlider } from '../lib/ui/price-range';
import { CohortPictogram } from '../components/CohortPictogram';

interface BuyerSimPageProps {
  activePresetId: string;
  sku: SkuInput;
  baselineSku: SkuInput;
  referencePriceRp: number;
  channelRules: ChannelRule[];
  activeChannelRule: ChannelRule;
  kloters: KloterBatch[];
  evaluations: ChannelEvaluation[];
  selectedChannelId: ChannelId;
  simulation: BuyerSimulationResult;
  onSelectPreset: (preset: SkuPreset) => void;
  onUpdateSku: (patch: Partial<SkuInput>) => void;
  onSelectChannel: (channelId: ChannelId) => void;
  onOpenKloterPage: (kloterId?: string) => void;
  onExportCsv: () => void;
  onPrintReport: () => void;
  /** How long the 300-buyer + Monte Carlo run took (ms), shown as a speed proof. */
  simComputeMs?: number;
}

function sliderProgressStyle(
  value: number,
  min: number,
  max: number
): CSSProperties {
  const clamped = Math.min(max, Math.max(min, value));
  const pct = max > min ? ((clamped - min) / (max - min)) * 100 : 0;
  return { '--slider-progress': `${pct.toFixed(1)}%` } as CSSProperties;
}


export function BuyerSimPage({
  activePresetId,
  sku,
  baselineSku,
  referencePriceRp,
  channelRules,
  activeChannelRule,
  kloters,
  evaluations,
  selectedChannelId,
  simulation,
  onSelectPreset,
  onUpdateSku,
  onSelectChannel,
  onOpenKloterPage,
  onExportCsv,
  onPrintReport,
  simComputeMs,
}: BuyerSimPageProps) {
  const slider = priceSlider(referencePriceRp);
  const pricePos = slider.toPos(sku.hargaJual);

  const previewKloter = useMemo(() => {
    if (sku.activeKloterApplied) {
      return (
        kloters.find((k) => k.id === sku.activeKloterApplied?.batchId) ??
        kloters[0]
      );
    }
    return (
      kloters.find((k) => k.linkedPresetId === activePresetId) ?? kloters[0]
    );
  }, [kloters, activePresetId, sku.activeKloterApplied]);

  const eceranVsKloter = useMemo(() => {
    // Sync current price/promo/SAPA/bundling onto baselineSku so the ONLY difference is Eceran vs. Kloter HPP
    const syncedBaseline: SkuInput = {
      ...sku,
      hppBahan: baselineSku.hppBahan,
      biayaKemasan: baselineSku.biayaKemasan,
      activeKloterApplied: null,
    };
    const kloterComparedSku: SkuInput = sku.activeKloterApplied
      ? sku
      : previewKloter
        ? applyKloterToSku(syncedBaseline, previewKloter)
        : syncedBaseline;

    return compareEceranVsKloter(
      syncedBaseline,
      kloterComparedSku,
      activeChannelRule,
      300
    );
  }, [sku, baselineSku, previewKloter, activeChannelRule]);

  const { riskBand, optimalPricePoint } = simulation;

  const lift = eceranVsKloter.tambahanLabaBulanan;
  const bepNote =
    eceranVsKloter.bepUnitEceran === null && eceranVsKloter.bepUnitKloter !== null
      ? `Dari rugi jadi balik modal di ${eceranVsKloter.bepUnitKloter} unit per bulan.`
      : eceranVsKloter.bepUnitEceran !== null && eceranVsKloter.bepUnitKloter !== null
        ? `Balik modal ${eceranVsKloter.bepUnitEceran - eceranVsKloter.bepUnitKloter} unit lebih cepat tiap bulan.`
        : 'Harga grosir memangkas modal per unit secara permanen.';

  const risk = [
    { key: 'p10', label: 'Hari sepi', sub: 'P10', value: riskBand.p10NetProfitRp, buyers: riskBand.p10ConvertedBuyers },
    { key: 'p50', label: 'Hari normal', sub: 'P50', value: riskBand.p50NetProfitRp, buyers: riskBand.p50ConvertedBuyers },
    { key: 'p90', label: 'Hari ramai', sub: 'P90', value: riskBand.p90NetProfitRp, buyers: riskBand.p90ConvertedBuyers },
  ];

  const canImprove =
    optimalPricePoint.hargaJual !== sku.hargaJual &&
    optimalPricePoint.totalNetProfitRp > simulation.totalNetProfitRp;

  return (
    <main className="mx-auto max-w-6xl px-5 pb-28 pt-10 sm:px-8 sm:pt-14 md:pb-20">
      {/* Header */}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <p className="mono rise text-ink-muted">
            lab simulasi <span className="text-line-strong">/</span> {sku.name.toLowerCase()}
          </p>
          {canImprove ? (
            <>
              <p className="rise mt-4 text-sm font-medium text-ink-muted" style={{ '--d': '60ms' } as CSSProperties}>
                Harga sekarang → paling untung
              </p>
              <h1
                className="display rise mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-4xl text-ink sm:text-5xl"
                style={{ '--d': '80ms' } as CSSProperties}
              >
                <span className="text-ink-muted/70 line-through decoration-2">{formatRupiah(sku.hargaJual)}</span>
                <ArrowRight className="h-7 w-7 self-center text-ink-muted sm:h-9 sm:w-9" strokeWidth={2.25} aria-label="ke" />
                <span className="text-electric">{formatRupiah(optimalPricePoint.hargaJual)}</span>
              </h1>
              <p className="rise mt-4 flex flex-wrap items-center gap-2 text-base text-ink-muted" style={{ '--d': '160ms' } as CSSProperties}>
                <span className="rounded-full bg-safe-bg px-2.5 py-1 font-semibold text-safe-fg">
                  +{formatCompactRp(optimalPricePoint.totalNetProfitRp - simulation.totalNetProfitRp)} laba
                </span>
                dari 300 pembeli
              </p>
            </>
          ) : (
            <>
              <p className="rise mt-4 text-sm font-medium text-ink-muted" style={{ '--d': '60ms' } as CSSProperties}>
                Harga sekarang
              </p>
              <h1 className="display rise mt-2 text-4xl text-ink sm:text-5xl" style={{ '--d': '80ms' } as CSSProperties}>
                {formatRupiah(sku.hargaJual)}
              </h1>
              <p className="rise mt-4 flex flex-wrap items-center gap-2 text-base text-ink-muted" style={{ '--d': '160ms' } as CSSProperties}>
                <span className="rounded-full bg-safe-bg px-2.5 py-1 font-semibold text-safe-fg">Sudah paling untung</span>
                untuk 300 pembeli
              </p>
            </>
          )}
        </div>
        <div className="rise flex flex-col gap-3 sm:items-end" style={{ '--d': '240ms' } as CSSProperties}>
          <dl className="glass grid w-full grid-cols-3 gap-4 rounded-[24px] px-5 py-4 sm:w-auto sm:gap-6 sm:px-6 sm:py-5">
            <div>
              <dt className="mono text-ink-muted">beli</dt>
              <dd className="metric mt-2 text-xl sm:text-2xl text-ink">
                {simulation.beliCount}
                <span className="text-sm text-ink-muted">/300</span>
              </dd>
            </div>
            <div>
              <dt className="mono text-ink-muted">konversi</dt>
              <dd className="metric mt-2 text-xl sm:text-2xl text-ink">{simulation.conversionPct.toFixed(0)}%</dd>
            </div>
            <div>
              <dt className="mono text-ink-muted">laba</dt>
              <dd className={`metric mt-2 text-xl sm:text-2xl ${simulation.totalNetProfitRp < 0 ? 'text-danger-fg' : 'text-ink'}`}>
                {formatCompactRp(simulation.totalNetProfitRp)}
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-1">
          <button type="button" onClick={onExportCsv} className="btn btn-ghost btn-sm">
            <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Export CSV
          </button>
          <button type="button" onClick={onPrintReport} className="btn btn-ghost btn-sm">
            <Printer className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />            Cetak laporan
          </button>
          </div>
        </div>
      </div>

      {/* Controls */}
      <section aria-label="Produk dan harga yang diuji" className="glass mt-12 rounded-[28px] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Produk">
            {SKU_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                aria-pressed={activePresetId === preset.id}
                onClick={() => onSelectPreset(preset)}
                className="chip"
              >
                {preset.label}
              </button>
            ))}
          </div>
          <p className="font-mono-num text-sm text-ink-muted">
            {sku.bundleQty > 1 ? `${sku.bundleQty} pcs/paket · ` : ''}
            {sku.sapaUmkmVerified ? 'SAPA −50% · ' : ''}
            {activeChannelRule.shortName}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-2">
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="sim-slider-price" className="text-sm font-medium text-ink">
                Harga jual
              </label>
              <span className="metric text-2xl text-ink">{formatRupiah(sku.hargaJual)}</span>
            </div>
            <input
              id="sim-slider-price"
              name="simHargaJual"
              type="range"
              min={0}
              max={PRICE_POS_MAX}
              step={1}
              value={Math.round(pricePos)}
              aria-valuetext={formatRupiah(sku.hargaJual)}
              style={sliderProgressStyle(pricePos, 0, PRICE_POS_MAX)}
              onChange={(e) => onUpdateSku({ hargaJual: slider.toPrice(Number(e.target.value)) })}
              className="studio-slider"
            />
            <div className="font-mono-num mt-1 flex justify-between text-xs text-ink-muted">
              <span>{formatRupiah(slider.min)}</span>
              <span>{formatRupiah(slider.max)}</span>
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="sim-slider-promo" className="text-sm font-medium text-ink">
                Diskon promo
              </label>
              <span className="metric text-2xl text-ink">{sku.diskonPromoPct}%</span>
            </div>
            <input
              id="sim-slider-promo"
              name="simDiskonPromo"
              type="range"
              min={0}
              max={50}
              step={1}
              value={sku.diskonPromoPct}
              aria-valuetext={`${sku.diskonPromoPct} persen`}
              style={sliderProgressStyle(sku.diskonPromoPct, 0, 50)}
              onChange={(e) => onUpdateSku({ diskonPromoPct: Number(e.target.value) })}
              className="studio-slider"
            />
          </div>
        </div>
      </section>

      {/* Eceran vs Patungan */}
      <section aria-label="Beli eceran dibanding patungan grosir" className="glass mt-16 rounded-[32px] p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <h2 className="heading text-2xl text-ink">Eceran atau patungan?</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">              300 pesanan/bulan · {previewKloter?.namaBarang ?? 'kloter'}{' '}
              <span className="font-mono-num">
                ({formatRupiah(previewKloter?.hargaEceranUnit ?? 0)} → {formatRupiah(previewKloter?.hargaGrosirUnit ?? 0)})
              </span>
              .
            </p>
          </div>
          {!sku.activeKloterApplied && previewKloter && (
            <button type="button" onClick={() => onOpenKloterPage(previewKloter.id)} className="btn btn-secondary shrink-0">
              Gabung kloter
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="surface-ocean grain flex flex-col justify-between overflow-hidden rounded-[28px] p-7 lg:col-span-7">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-white/70">Tambahan laba / bulan</p>
              <span className="badge badge-on-dark">
                {sku.activeKloterApplied ? 'Kloter aktif' : `Simulasi Kec. ${previewKloter?.kecamatan ?? ''}`}
              </span>
            </div>
            <p className="metric mt-10 text-[2.5rem] text-white sm:text-6xl lg:text-7xl">
              {lift >= 0 ? '+' : ''}
              {formatRupiah(lift)}
            </p>
            <p className="mt-4 text-[15px] text-white/75">{bepNote}</p>
          </div>

          <dl className="grid grid-cols-2 gap-8 self-center lg:col-span-5">
            <div>
              <dt className="mono text-ink-muted">beli eceran</dt>
              <dd
                className={`metric mt-3 text-2xl ${eceranVsKloter.labaBulananEceran <= 0 ? 'text-danger-fg' : 'text-ink'}`}
              >
                {formatRupiah(eceranVsKloter.labaBulananEceran)}
              </dd>
              <dd className="font-mono-num mt-3 text-sm text-ink-muted">
                Margin {eceranVsKloter.marginPctEceran.toFixed(1)}%
              </dd>
              <dd className="font-mono-num mt-1 text-sm text-ink-muted">
                BEP {eceranVsKloter.bepUnitEceran !== null ? `${eceranVsKloter.bepUnitEceran} unit` : '—'}
              </dd>
            </div>
            <div>
              <dt className="mono text-electric">patungan grosir</dt>
              <dd className="metric mt-3 text-2xl text-ink">{formatRupiah(eceranVsKloter.labaBulananKloter)}</dd>
              <dd className="font-mono-num mt-3 text-sm text-ink-muted">
                Margin {eceranVsKloter.marginPctKloter.toFixed(1)}%{' '}
                <span className="text-safe-fg">+{eceranVsKloter.marginGainPct.toFixed(1)}</span>
              </dd>
              <dd className="font-mono-num mt-1 text-sm text-ink-muted">
                BEP {eceranVsKloter.bepUnitKloter !== null ? `${eceranVsKloter.bepUnitKloter} unit` : '—'}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 300-buyer canvas */}
      <div className="mt-20" data-tour="sim-swarm">
        <BuyerSwarmCanvas
          simulation={simulation}
          evaluations={evaluations}
          selectedChannelId={selectedChannelId}
          onSelectChannel={onSelectChannel}
        />
      </div>

      {/* Risk band + optimal price */}
      <section aria-label="Rentang risiko dan harga optimal" className="mt-16 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="glass rounded-[32px] p-6 sm:p-8 lg:col-span-7">
          <h2 className="heading text-2xl text-ink">Dari hari sepi sampai ramai</h2>
          <p className="mt-2 text-[15px] text-ink-muted">
            {riskBand.trials.toLocaleString('id-ID')} percobaan, trafik ±20%, harga{' '}
            <span className="font-mono-num text-ink">{formatRupiah(sku.hargaJual)}</span>
            {simComputeMs !== undefined && (
              <>
                {' '}· dihitung{' '}
                <span className="font-mono-num text-ink">
                  {simComputeMs < 1 ? '< 1 ms' : `${Math.ceil(simComputeMs)} ms`}
                </span>
              </>
            )}
            .
          </p>
          <dl className="mt-8 grid grid-cols-1 gap-6 border-t border-line pt-6 sm:grid-cols-3 sm:gap-4">
            {risk.map((r) => {
              const emph = r.key === 'p50';
              return (
                <div key={r.key}>
                  <dt className="text-sm text-ink-muted">
                    {r.label} <span className="font-mono-num text-xs">· {r.sub}</span>
                  </dt>
                  <dd
                    className={`metric mt-3 ${emph ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'} ${
                      r.value <= 0 ? 'text-danger-fg' : emph ? 'text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {formatRupiah(r.value)}
                  </dd>
                  <dd className="font-mono-num mt-2 text-xs text-ink-muted">~{r.buyers} pembeli</dd>
                </div>
              );
            })}
          </dl>
        </div>

        <div className="surface-frost lift rounded-[32px] border border-line p-7 lg:col-span-5">
          <p className="text-sm text-ink-muted">Harga paling untung</p>
          <p className="metric mt-3 text-5xl text-ink">{formatRupiah(optimalPricePoint.hargaJual)}</p>
          <dl className="mt-6">
            <div className="kv">
              <dt>Total laba bersih</dt>
              <dd>{formatRupiah(optimalPricePoint.totalNetProfitRp)}</dd>
            </div>
            <div className="kv">
              <dt>Pembeli</dt>
              <dd>
                {optimalPricePoint.convertedBuyers}/300 ({optimalPricePoint.conversionPct}%)
              </dd>
            </div>
          </dl>
          <button
            type="button"
            onClick={() => onUpdateSku({ hargaJual: optimalPricePoint.hargaJual })}
            disabled={sku.hargaJual === optimalPricePoint.hargaJual}
            className="btn btn-dark mt-6 w-full"
          >
            {sku.hargaJual === optimalPricePoint.hargaJual ? 'Harga ini sudah aktif' : 'Pakai harga ini'}
          </button>
        </div>
      </section>

      {/* Cohorts */}
      <section aria-label="Segmen pembeli" className="mt-20">
        <CohortPictogram cohorts={simulation.cohorts} priceLabel={formatRupiah(sku.hargaJual)} />
      </section>

      {/* Material shock */}
      <div className="mt-20" data-tour="sim-shock">
        <MaterialShockPanel channelRules={channelRules} kloters={kloters} onOpenKloterPage={onOpenKloterPage} />
      </div>

      <p className="mt-16 max-w-3xl text-xs leading-relaxed text-ink-muted">        <span className="font-semibold text-ink">Catatan.</span> 300 pembeli dan {riskBand.trials} percobaan Monte
        Carlo adalah simulasi ter-seed, bukan jaminan penjualan.
      </p>
    </main>
  );
}
