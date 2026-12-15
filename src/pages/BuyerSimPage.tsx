import { useMemo, type CSSProperties } from 'react';
import {
  ArrowRight,
  Download,
  PackageCheck,
  Printer,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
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

const COHORT_NOTES: Record<string, string> = {
  mahasiswa: '35% populasi · Daya beli 0,85×–1,02× harga acuan, peka promo.',
  pemburu_promo:
    '30% populasi · Konversi melonjak saat diskon promo ≥ 10%.',
  pelanggan_loyal:
    '20% populasi · Toleransi hingga 1,22× harga acuan, percaya kanal langsung.',
  pembeli_hadiah:
    '15% populasi · Toleransi hingga 1,35× harga acuan, sensitivitas promo rendah.',
};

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
}: BuyerSimPageProps) {
  const priceStep = referencePriceRp <= 40000 ? 500 : 1000;
  const minPrice = Math.max(
    5000,
    Math.round((referencePriceRp * 0.5) / priceStep) * priceStep
  );
  const maxPrice = Math.max(
    minPrice + 50000,
    Math.round((Math.max(referencePriceRp, sku.hargaJual) * 1.8) / priceStep) *
      priceStep
  );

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

  return (
    <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      {/* Header + Export Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            Lab Simulasi
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Uji efek domino kenaikan bahan baku, bandingkan dampak bulanan
            Eceran vs. Patungan Grosir, dan jalankan stress-test 300 pembeli.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:border-line-strong hover:bg-subtle"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV Strategi</span>
          </button>

          <button
            type="button"
            onClick={onPrintReport}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:border-line-strong hover:bg-subtle"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Cetak Laporan Margin</span>
          </button>
        </div>
      </div>

      {/* Material Cost-Shock Ripple Simulator */}
      <MaterialShockPanel
        channelRules={channelRules}
        kloters={kloters}
        onOpenKloterPage={onOpenKloterPage}
      />

      {/* Before-vs-After Real-Case Card: Beli Eceran vs. Patungan Kloter MOQ */}
      <section
        aria-label="Perbandingan nyata beli eceran vs patungan kloter MOQ"
        className="rounded-xl border border-accent/35 bg-surface p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <PackageCheck
                className="h-4 w-4 text-accent"
                aria-hidden="true"
              />
              <h2 className="text-base font-bold text-ink">
                Perbandingan Nyata: Beli Eceran vs. Patungan Kloter MOQ (300
                Order/Bulan)
              </h2>
              {sku.activeKloterApplied ? (
                <span className="rounded bg-safe-bg px-2 py-0.5 text-xs font-bold text-safe-fg">
                  Kloter Aktif
                </span>
              ) : (
                <span className="rounded bg-subtle px-2 py-0.5 text-xs font-semibold text-ink-muted">
                  Simulasi Kloter {previewKloter?.kecamatan}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Kanal: <strong>{eceranVsKloter.channelName}</strong> · Kloter:{' '}
              <strong>{previewKloter?.namaBarang}</strong> (
              <span className="font-mono-num">
                {formatRupiah(previewKloter?.hargaEceranUnit ?? 0)} →{' '}
                {formatRupiah(previewKloter?.hargaGrosirUnit ?? 0)}
              </span>
              )
            </p>
          </div>

          {!sku.activeKloterApplied && previewKloter && (
            <button
              type="button"
              onClick={() => onOpenKloterPage(previewKloter.id)}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-accent bg-surface px-3.5 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent-tint active:scale-[0.96]"
            >
              <span>Gabung Kloter Ini</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {/* Before: Eceran */}
          <div className="rounded-lg border border-line bg-ground p-3.5">
            <span className="block text-xs font-semibold text-ink-muted">
              Sebelum · Beli Eceran
            </span>
            <span
              className={`font-mono-num mt-1 block text-xl font-extrabold ${
                eceranVsKloter.labaBulananEceran <= 0
                  ? 'text-danger-fg'
                  : 'text-ink'
              }`}
            >
              {formatRupiah(eceranVsKloter.labaBulananEceran)}
              <span className="ml-1 text-xs font-medium text-ink-muted">
                /bln
              </span>
            </span>
            <dl className="font-mono-num mt-2 space-y-1 border-t border-line pt-2 text-xs text-ink-muted">
              <div className="flex justify-between">
                <dt>Margin bersih</dt>
                <dd className="font-semibold text-ink">
                  {eceranVsKloter.marginPctEceran.toFixed(1)}%
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>BEP operasional</dt>
                <dd className="font-semibold text-ink">
                  {eceranVsKloter.bepUnitEceran !== null
                    ? `${eceranVsKloter.bepUnitEceran} unit`
                    : 'Tidak balik modal'}
                </dd>
              </div>
            </dl>
          </div>

          {/* After: Kloter MOQ */}
          <div className="rounded-lg border border-accent bg-accent-tint/60 p-3.5">
            <span className="block text-xs font-semibold text-accent">
              Sesudah · Patungan Kloter MOQ
            </span>
            <span className="font-mono-num mt-1 block text-xl font-extrabold text-accent">
              {formatRupiah(eceranVsKloter.labaBulananKloter)}
              <span className="ml-1 text-xs font-medium text-ink-muted">
                /bln
              </span>
            </span>
            <dl className="font-mono-num mt-2 space-y-1 border-t border-accent/20 pt-2 text-xs text-ink-muted">
              <div className="flex justify-between">
                <dt>Margin bersih</dt>
                <dd className="font-bold text-accent">
                  {eceranVsKloter.marginPctKloter.toFixed(1)}% (+
                  {eceranVsKloter.marginGainPct.toFixed(1)}%)
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>BEP operasional</dt>
                <dd className="font-bold text-accent">
                  {eceranVsKloter.bepUnitKloter !== null
                    ? `${eceranVsKloter.bepUnitKloter} unit`
                    : 'Perlu naikkan harga'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Monthly Profit Lift */}
          <div className="flex flex-col justify-between rounded-lg border border-[#86EFAC] bg-safe-bg p-3.5 text-safe-fg">
            <div>
              <span className="block text-xs font-bold">
                Tambahan Laba Bersih / Bulan
              </span>
              <span className="font-mono-num mt-1 block text-2xl font-extrabold">
                +{formatRupiah(eceranVsKloter.tambahanLabaBulanan)}
              </span>
            </div>
            <p className="mt-2 text-xs opacity-90">
              {eceranVsKloter.bepUnitEceran === null &&
              eceranVsKloter.bepUnitKloter !== null
                ? `Berbalik dari rugi ke balik modal di ${eceranVsKloter.bepUnitKloter} unit/bulan.`
                : eceranVsKloter.bepUnitEceran !== null &&
                    eceranVsKloter.bepUnitKloter !== null
                  ? `Target balik modal turun ${eceranVsKloter.bepUnitEceran - eceranVsKloter.bepUnitKloter} unit lebih cepat tiap bulan.`
                  : 'HPP grosir memangkas beban modal per unit secara permanen.'}
            </p>
          </div>
        </div>
      </section>

      {/* Quick Preset + Price/Promo Stress Controls */}
      <section
        aria-label="Kontrol cepat simulasi pembeli"
        className="rounded-xl border border-line bg-surface p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {SKU_PRESETS.map((preset) => {
              const selected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectPreset(preset)}
                  className={`min-h-11 rounded-md border px-3 py-2 text-xs font-semibold transition-colors ${
                    selected
                      ? 'border-accent bg-accent-tint text-accent'
                      : 'border-line bg-surface text-ink hover:border-line-strong hover:bg-subtle'
                  }`}
                >
                  {preset.label} ({formatRupiah(preset.sku.hargaJual)})
                </button>
              );
            })}
          </div>

          <p className="text-xs text-ink-muted">
            Produk: <strong className="text-ink">{sku.name}</strong> ·{' '}
            <span className="font-mono-num">
              {sku.bundleQty}× pcs
              {sku.sapaUmkmVerified ? ' · SAPA -50%' : ''}
            </span>
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-line pt-4 md:grid-cols-2">
          <div>
            <div className="flex items-baseline justify-between">
              <label
                htmlFor="sim-slider-price"
                className="text-xs font-semibold text-ink"
              >
                Harga Jual / Unit
              </label>
              <span className="font-mono-num text-sm font-bold text-accent">
                {formatRupiah(sku.hargaJual)}
              </span>
            </div>
            <input
              id="sim-slider-price"
              name="simHargaJual"
              type="range"
              min={minPrice}
              max={maxPrice}
              step={priceStep}
              value={sku.hargaJual}
              aria-valuetext={formatRupiah(sku.hargaJual)}
              style={sliderProgressStyle(sku.hargaJual, minPrice, maxPrice)}
              onChange={(e) =>
                onUpdateSku({ hargaJual: Number(e.target.value) })
              }
              className="studio-slider"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <label
                htmlFor="sim-slider-promo"
                className="text-xs font-semibold text-ink"
              >
                Diskon Promo / Voucher
              </label>
              <span className="font-mono-num text-sm font-bold text-ink">
                {sku.diskonPromoPct}%
              </span>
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
              onChange={(e) =>
                onUpdateSku({ diskonPromoPct: Number(e.target.value) })
              }
              className="studio-slider"
            />
          </div>
        </div>
      </section>

      {/* Main 60-fps HTML5 Canvas */}
      <BuyerSwarmCanvas
        simulation={simulation}
        evaluations={evaluations}
        selectedChannelId={selectedChannelId}
        onSelectChannel={onSelectChannel}
      />

      {/* 25-Trial Monte Carlo Risk Band + Optimal Price Card */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section
          aria-label="Rentang risiko Monte Carlo 25 percobaan"
          className="rounded-xl border border-line bg-surface p-4 sm:p-5 lg:col-span-7"
        >
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="text-base font-bold text-ink">
              Rentang Risiko Laba ({riskBand.trials} Percobaan Monte Carlo)
            </h2>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Simulasi fluktuasi trafik harian (±20%) pada harga{' '}
            <span className="font-mono-num font-semibold text-ink">
              {formatRupiah(sku.hargaJual)}
            </span>{' '}
            di {simulation.channelName}.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-line bg-subtle p-3">
              <span className="block text-xs font-semibold text-ink-muted">
                P10 · Hari Sepi
              </span>
              <span
                className={`font-mono-num mt-1 block text-lg font-bold ${
                  riskBand.p10NetProfitRp <= 0 ? 'text-danger-fg' : 'text-ink'
                }`}
              >
                {formatRupiah(riskBand.p10NetProfitRp)}
              </span>
              <span className="font-mono-num mt-0.5 block text-[11px] text-ink-muted">
                ~{riskBand.p10ConvertedBuyers} pembeli beli
              </span>
            </div>

            <div className="rounded-lg border border-accent bg-accent-tint p-3">
              <span className="block text-xs font-semibold text-accent">
                P50 · Hari Normal
              </span>
              <span
                className={`font-mono-num mt-1 block text-lg font-bold ${
                  riskBand.p50NetProfitRp <= 0
                    ? 'text-danger-fg'
                    : 'text-accent'
                }`}
              >
                {formatRupiah(riskBand.p50NetProfitRp)}
              </span>
              <span className="font-mono-num mt-0.5 block text-[11px] text-ink-muted">
                ~{riskBand.p50ConvertedBuyers} pembeli beli
              </span>
            </div>

            <div className="rounded-lg border border-line bg-subtle p-3">
              <span className="block text-xs font-semibold text-ink-muted">
                P90 · Hari Ramai
              </span>
              <span
                className={`font-mono-num mt-1 block text-lg font-bold ${
                  riskBand.p90NetProfitRp <= 0 ? 'text-danger-fg' : 'text-ink'
                }`}
              >
                {formatRupiah(riskBand.p90NetProfitRp)}
              </span>
              <span className="font-mono-num mt-0.5 block text-[11px] text-ink-muted">
                ~{riskBand.p90ConvertedBuyers} pembeli beli
              </span>
            </div>
          </div>
        </section>

        <section
          aria-label="Rekomendasi harga optimal"
          className="flex flex-col justify-between rounded-xl border border-line bg-surface p-4 sm:p-5 lg:col-span-5"
        >
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
              <h2 className="text-base font-bold text-ink">
                Rekomendasi Harga Optimal
              </h2>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Titik harga yang memaksimalkan total laba bersih (bukan omzet
              kotor) di <strong>{simulation.channelName}</strong>.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-subtle p-3">
              <div>
                <span className="block text-xs text-ink-muted">
                  Harga Optimal
                </span>
                <span className="font-mono-num mt-0.5 block text-xl font-extrabold text-accent">
                  {formatRupiah(optimalPricePoint.hargaJual)}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-xs text-ink-muted">
                  Total Laba Bersih
                </span>
                <span className="font-mono-num mt-0.5 block text-xl font-extrabold text-ink">
                  {formatRupiah(optimalPricePoint.totalNetProfitRp)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="font-mono-num text-xs text-ink-muted">
              {optimalPricePoint.convertedBuyers}/300 beli (
              {optimalPricePoint.conversionPct}%)
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateSku({ hargaJual: optimalPricePoint.hargaJual })
              }
              className="min-h-11 rounded-md border border-accent bg-surface px-3.5 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent-tint"
            >
              Terapkan {formatRupiah(optimalPricePoint.hargaJual)}
            </button>
          </div>
        </section>
      </div>

      {/* 4 Indonesian Cohort Breakdown */}
      <section
        aria-label="Rincian 4 segmen pembeli Indonesia"
        className="rounded-xl border border-line bg-surface p-4 sm:p-5"
      >
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-accent" aria-hidden="true" />
          <h2 className="text-base font-bold text-ink">
            Rincian 4 Segmen Pembeli Indonesia (300 Persona)
          </h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {simulation.cohorts.map((cohort) => {
            const beliPct = (cohort.beli / cohort.total) * 100;
            const tungguPct = (cohort.tungguPromo / cohort.total) * 100;
            const batalPct = (cohort.batalMahal / cohort.total) * 100;

            return (
              <div
                key={cohort.cohort}
                className="rounded-lg border border-line bg-ground p-3.5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-bold text-ink">{cohort.label}</h3>
                  <span className="font-mono-num text-xs font-bold text-accent">
                    {cohort.conversionPct}% beli
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {COHORT_NOTES[cohort.cohort]}
                </p>

                <div
                  className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-subtle"
                  aria-hidden="true"
                >
                  <div className="bg-accent" style={{ width: `${beliPct}%` }} />
                  <div
                    className="bg-[#D97706]"
                    style={{ width: `${tungguPct}%` }}
                  />
                  <div
                    className="bg-[#DC2626]"
                    style={{ width: `${batalPct}%` }}
                  />
                </div>

                <dl className="font-mono-num mt-2.5 grid grid-cols-3 gap-2 text-xs">
                  <div className="text-safe-fg">
                    <dt className="text-[11px] opacity-80">Beli</dt>
                    <dd className="font-bold">
                      {cohort.beli}/{cohort.total}
                    </dd>
                  </div>
                  <div className="text-warn-fg">
                    <dt className="text-[11px] opacity-80">Tunggu</dt>
                    <dd className="font-bold">{cohort.tungguPromo}</dd>
                  </div>
                  <div className="text-danger-fg">
                    <dt className="text-[11px] opacity-80">Batal</dt>
                    <dd className="font-bold">{cohort.batalMahal}</dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="rounded-xl border border-line bg-subtle px-4 py-3 text-xs leading-relaxed text-ink-muted">
        <strong className="text-ink">Catatan Metodologi:</strong> Mesin 300
        pembeli dan 25 percobaan Monte Carlo (P10/P50/P90) adalah{' '}
        <em>deterministic sensitivity stress-test</em> menggunakan PRNG
        ter-seed (<code>mulberry32</code>) untuk menguji elastisitas harga dan
        risiko promo — bukan prediksi atau jaminan volume penjualan aktual.
      </footer>
    </main>
  );
}
