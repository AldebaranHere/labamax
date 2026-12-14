import { Download, Gift, GraduationCap, Heart, Printer, Tag, type LucideIcon } from 'lucide-react';
import { BuyerSwarmCanvas } from '../components/BuyerSwarmCanvas';
import { priceRange } from '../components/ControlPanel';
import { SliderField } from '../components/SliderField';
import { formatRupiah } from '../lib/core/channel-fees';
import type {
  BuyerSimulationResult,
  ChannelEvaluation,
  ChannelId,
  SkuInput,
  SkuPreset,
} from '../lib/core/types';
import { SKU_PRESETS } from '../lib/storage/demo-store';

interface BuyerSimPageProps {
  activePresetId: string;
  sku: SkuInput;
  referencePriceRp: number;
  evaluations: ChannelEvaluation[];
  selectedChannelId: ChannelId;
  simulation: BuyerSimulationResult;
  onSelectPreset: (preset: SkuPreset) => void;
  onUpdateSku: (patch: Partial<SkuInput>) => void;
  onSelectChannel: (channelId: ChannelId) => void;
  onExportCsv: () => void;
  onPrintReport: () => void;
}

const COHORT_PERSONA: Record<string, { Icon: LucideIcon; color: string; tint: string }> = {
  mahasiswa: { Icon: GraduationCap, color: '#4338CA', tint: '#EEF2FF' },
  pemburu_promo: { Icon: Tag, color: '#C2410C', tint: '#FFF7ED' },
  pelanggan_loyal: { Icon: Heart, color: '#BE123C', tint: '#FFF1F2' },
  pembeli_hadiah: { Icon: Gift, color: '#047857', tint: '#ECFDF5' },
};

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
  referencePriceRp,
  evaluations,
  selectedChannelId,
  simulation,
  onSelectPreset,
  onUpdateSku,
  onSelectChannel,
  onExportCsv,
  onPrintReport,
}: BuyerSimPageProps) {
  const { priceStep, minPrice, maxPrice } = priceRange(
    referencePriceRp,
    sku.hargaJual
  );

  const { riskBand, optimalPricePoint } = simulation;

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 pb-12 pt-6 sm:px-6 sm:pt-10 lg:px-10">
      {/* Header + Export Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="display text-3xl text-ink sm:text-4xl">
            Simulasi 300 pembeli
          </h1>
          <p className="mt-2 max-w-xl text-[15px] text-ink-muted">
            Lihat bagaimana 300 calon pembeli bereaksi pada hargamu, sebelum
            promo benar-benar tayang.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="btn btn-ghost btn-sm"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onPrintReport}
            className="btn btn-ghost btn-sm"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Cetak Laporan</span>
          </button>
        </div>
      </div>

      {/* Quick preset + price/promo stress controls */}
      <section aria-label="Kontrol cepat simulasi pembeli" className="card p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="-mx-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
            <div className="seg" role="group" aria-label="Preset produk">
              {SKU_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={activePresetId === preset.id}
                  onClick={() => onSelectPreset(preset)}
                  className="seg-item min-h-12 items-start px-3.5 text-left"
                >
                  <span className="leading-tight">{preset.label}</span>
                  <span className="font-mono-num text-xs font-medium opacity-70">
                    {formatRupiah(preset.sku.hargaJual)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <p className="text-[13px] text-ink-muted">
            <span className="font-medium text-ink">{sku.name}</span>
            {' · '}
            <span className="font-mono-num">{sku.bundleQty}× pcs</span>
            {sku.sapaUmkmVerified ? ' · SAPA −50%' : ''}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-4 border-t border-line pt-5 md:grid-cols-2">
          <SliderField
            id="sim-slider-price"
            label="Harga jual / unit"
            value={sku.hargaJual}
            min={minPrice}
            max={maxPrice}
            step={priceStep}
            display={formatRupiah(sku.hargaJual)}
            valueText={formatRupiah(sku.hargaJual)}
            minLabel={formatRupiah(minPrice)}
            maxLabel={formatRupiah(maxPrice)}
            accent
            onChange={(v) => onUpdateSku({ hargaJual: v })}
          />
          <SliderField
            id="sim-slider-promo"
            label="Diskon promo / voucher"
            value={sku.diskonPromoPct}
            min={0}
            max={50}
            step={1}
            display={`${sku.diskonPromoPct}%`}
            valueText={`${sku.diskonPromoPct} persen`}
            minLabel="0%"
            maxLabel="50%"
            onChange={(v) => onUpdateSku({ diskonPromoPct: v })}
          />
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
          className="card p-5 lg:col-span-7"
        >
          <div>
            <h2 className="heading text-base text-ink">
              Rentang risiko laba · {riskBand.trials} percobaan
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
            <div className="well p-3.5">
              <span className="block text-xs font-semibold text-ink-muted">
                P10 · Hari Sepi
              </span>
              <span
                className={`font-mono-num mt-1 block text-xl font-semibold tracking-tight ${
                  riskBand.p10NetProfitRp <= 0 ? 'text-danger-fg' : 'text-ink'
                }`}
              >
                {formatRupiah(riskBand.p10NetProfitRp)}
              </span>
              <span className="font-mono-num mt-0.5 block text-[11px] text-ink-muted">
                ~{riskBand.p10ConvertedBuyers} pembeli beli
              </span>
            </div>

            <div className="rounded-[var(--radius-inner)] bg-accent-tint p-3.5 shadow-[inset_0_0_0_1px_rgb(4_120_87/0.25)]">
              <span className="block text-xs font-semibold text-accent">
                P50 · Hari Normal
              </span>
              <span
                className={`font-mono-num mt-1 block text-xl font-semibold tracking-tight ${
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

            <div className="well p-3.5">
              <span className="block text-xs font-semibold text-ink-muted">
                P90 · Hari Ramai
              </span>
              <span
                className={`font-mono-num mt-1 block text-xl font-semibold tracking-tight ${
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
          className="card flex flex-col justify-between p-5 lg:col-span-5"
        >
          <div>
            <div>
              <h2 className="heading text-base text-ink">
                Harga optimal
              </h2>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Titik harga yang memaksimalkan total laba bersih (bukan omzet
              kotor) di <strong>{simulation.channelName}</strong>.
            </p>

            <div className="well mt-4 grid grid-cols-2 gap-3 p-4">
              <div>
                <span className="block text-xs text-ink-muted">
                  Harga Optimal
                </span>
                <span className="font-mono-num mt-0.5 block text-2xl font-semibold tracking-tight text-accent">
                  {formatRupiah(optimalPricePoint.hargaJual)}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-xs text-ink-muted">
                  Total Laba Bersih
                </span>
                <span className="font-mono-num mt-0.5 block text-2xl font-semibold tracking-tight text-ink">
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
              disabled={sku.hargaJual === optimalPricePoint.hargaJual}
              className="btn btn-secondary"
            >
              Terapkan {formatRupiah(optimalPricePoint.hargaJual)}
            </button>
          </div>
        </section>
      </div>

      {/* 4 Indonesian Cohort Breakdown */}
      <section
        aria-label="Rincian 4 segmen pembeli Indonesia"
        className="card p-5"
      >
        <div>
          <h2 className="heading text-base text-ink">
            Empat segmen pembeli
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
                className="rounded-[18px] bg-ground p-4 shadow-[0_0_0_1px_var(--border-subtle)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {(() => {
                      const persona = COHORT_PERSONA[cohort.cohort];
                      if (!persona) return null;
                      const { Icon } = persona;
                      return (
                        <span
                          aria-hidden="true"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[12px]"
                          style={{ backgroundColor: persona.tint, color: persona.color }}
                        >
                          <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                        </span>
                      );
                    })()}
                    <h3 className="text-sm font-semibold text-ink">{cohort.label}</h3>
                  </div>
                  <span
                    className={`font-mono-num text-xs font-semibold ${
                      cohort.conversionPct === 0
                        ? 'text-danger-fg'
                        : cohort.conversionPct < 30
                          ? 'text-warn-fg'
                          : 'text-safe-fg'
                    }`}
                  >
                    {cohort.conversionPct}% beli
                  </span>
                </div>
                <p className="mt-2 text-xs text-ink-muted">
                  {COHORT_NOTES[cohort.cohort]}
                </p>

                {/* Stacked bar */}
                <div
                  className="mt-3 flex h-2 w-full gap-[2px] overflow-hidden rounded-full bg-subtle"
                  aria-hidden="true"
                >
                  <div className="bar-seg bg-accent" style={{ flexGrow: beliPct, flexBasis: 0 }} />
                  <div className="bar-seg bg-[#D97706]" style={{ flexGrow: tungguPct, flexBasis: 0 }} />
                  <div className="bar-seg bg-[#E11D48]" style={{ flexGrow: batalPct, flexBasis: 0 }} />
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

      <footer className="max-w-3xl pt-4 text-xs leading-relaxed text-ink-muted">
        <strong className="font-semibold text-ink">Catatan metodologi.</strong> Mesin 300
        pembeli dan 25 percobaan Monte Carlo (P10/P50/P90) adalah{' '}
        <em>deterministic sensitivity stress-test</em> menggunakan PRNG
        ter-seed (<code>mulberry32</code>) untuk menguji elastisitas harga dan
        risiko promo — bukan prediksi atau jaminan volume penjualan aktual.
      </footer>
    </main>
  );
}
