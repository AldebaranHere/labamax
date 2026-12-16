import { useMemo, type CSSProperties } from 'react';
import { ArrowRight, Download, Printer } from 'lucide-react';
import { Masthead } from '../components/Masthead';
import { ProjectionCard } from '../components/ProjectionCard';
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
  simComputeMs?: number;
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
  simComputeMs,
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

  const e = eceranVsKloter;
  const marginScale = Math.max(30, Math.ceil(Math.max(e.marginPctKloter, e.marginPctEceran, 0) / 10) * 10 + 10);
  const marginW = (v: number) => `${Math.max(0, Math.min(100, (v / marginScale) * 100)).toFixed(1)}%`;
  const bepNote =
    e.bepUnitEceran === null && e.bepUnitKloter !== null
      ? `Berbalik dari rugi ke balik modal di ${e.bepUnitKloter} unit/bulan.`
      : e.bepUnitEceran !== null && e.bepUnitKloter !== null
        ? `Balik modal ${e.bepUnitEceran - e.bepUnitKloter} unit lebih cepat tiap bulan.`
        : 'HPP grosir memangkas modal per unit secara permanen.';

  return (
    <main className="page space-y-12">
      <Masthead
        title="Lab Simulasi"
        dek="Uji efek domino kenaikan bahan baku, bandingkan laba bulanan eceran vs. patungan grosir, lalu stress-test harga ke 300 pembeli."
        actions={
          <>
            <button type="button" onClick={onExportCsv} className="btn btn-outline btn-sm">
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </button>
            <button type="button" onClick={onPrintReport} className="btn btn-outline btn-sm">
              <Printer className="h-4 w-4" aria-hidden="true" />
              Cetak Laporan
            </button>
          </>
        }
      />

      {/* Material Cost-Shock Ripple Simulator */}
      <div data-tour="sim-shock">
        <MaterialShockPanel channelRules={channelRules} kloters={kloters} onOpenKloterPage={onOpenKloterPage} />
      </div>

      {/* Before vs After: editorial split */}
      <section aria-label="Perbandingan beli eceran vs patungan kloter" className="border-t border-ink pt-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="sec-title text-xl">Eceran vs. Kloter, 300 order/bulan</h2>
            <p className="mt-1 text-[13px] text-ink-muted">
              {e.channelName} · {previewKloter?.namaBarang}{' '}
              <span className="font-mono-num text-ink">
                {formatRupiah(previewKloter?.hargaEceranUnit ?? 0)} → {formatRupiah(previewKloter?.hargaGrosirUnit ?? 0)}
              </span>
              {sku.activeKloterApplied ? ' · kloter aktif' : ` · simulasi kloter ${previewKloter?.kecamatan ?? ''}`}
            </p>
          </div>
          {!sku.activeKloterApplied && previewKloter && (
            <button type="button" onClick={() => onOpenKloterPage(previewKloter.id)} className="btn btn-outline-accent btn-sm self-start sm:self-auto">
              Lihat kloter ini
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            {[
              { k: 'Sebelum · beli eceran', laba: e.labaBulananEceran, m: e.marginPctEceran, bep: e.bepUnitEceran, accent: false },
              { k: 'Sesudah · patungan kloter', laba: e.labaBulananKloter, m: e.marginPctKloter, bep: e.bepUnitKloter, accent: true },
            ].map((row) => (
              <div key={row.k}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className={`text-sm font-medium ${row.accent ? 'text-accent' : 'text-ink-muted'}`}>{row.k}</span>
                  <span className={`figure text-2xl sm:text-3xl ${row.laba <= 0 ? 'text-danger-fg' : row.accent ? 'text-accent' : 'text-ink'}`}>
                    {formatRupiah(row.laba)}
                    <span className="ml-1 text-xs font-normal text-ink-muted">/bln</span>
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full rounded-full bg-subtle" aria-hidden="true">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ease-out ${row.accent ? 'bg-accent' : 'bg-[#94A3B8]'}`}
                    style={{ width: marginW(row.m) }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between text-xs text-ink-muted">
                  <span>
                    Margin <span className="font-mono-num font-semibold text-ink">{row.m.toFixed(1)}%</span>
                  </span>
                  <span>
                    BEP{' '}
                    <span className="font-mono-num font-semibold text-ink">
                      {row.bep !== null ? `${row.bep} unit` : 'tidak balik modal'}
                    </span>
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col justify-between rounded-[18px] bg-ink p-6 text-white lg:col-span-5">
            <span className="font-mono-num text-[11px] uppercase tracking-[0.08em] text-[#94A3B8]">Tambahan laba / bulan</span>
            <span className="figure mt-3 block text-[length:clamp(2.25rem,4.5vw,3.5rem)] text-[#6EE7B7]">
              +{formatRupiah(e.tambahanLabaBulanan)}
            </span>
            <p className="mt-4 border-t border-white/15 pt-4 text-sm text-[#CBD5E1]">
              Margin naik <span className="font-mono-num font-semibold text-white">+{e.marginGainPct.toFixed(1)} poin</span>. {bepNote}
            </p>
          </div>
        </div>
      </section>

      {/* 300-buyer stress test */}
      <section
        aria-label="Stress-test 300 pembeli"
        data-tour="sim-swarm"
        className="space-y-6 border-t border-ink pt-8"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="sec-title text-xl">300 pembeli, satu harga</h2>
            <p className="mt-1 text-[13px] text-ink-muted wrap-break-word">
              {sku.name} · <span className="font-mono-num">{sku.bundleQty}× pcs{sku.sapaUmkmVerified ? ' · SAPA −50%' : ''}</span>
            </p>
          </div>
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div className="seg w-max" role="group" aria-label="Pilih produk">
            {SKU_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                aria-pressed={activePresetId === preset.id}
                onClick={() => onSelectPreset(preset)}
                className="seg-item whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-8 gap-y-4 border-y border-(--hair) py-4 md:grid-cols-2">
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="sim-slider-price" className="text-sm font-medium text-ink">
                Harga jual / unit
              </label>
              <span className="value-pill font-mono-num">{formatRupiah(sku.hargaJual)}</span>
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
              onChange={(ev) => onUpdateSku({ hargaJual: Number(ev.target.value) })}
              className="studio-slider"
            />
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="sim-slider-promo" className="text-sm font-medium text-ink">
                Diskon promo / voucher
              </label>
              <span className="font-mono-num rounded-md bg-subtle px-1.5 py-0.5 text-sm font-semibold text-ink">{sku.diskonPromoPct}%</span>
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
              onChange={(ev) => onUpdateSku({ diskonPromoPct: Number(ev.target.value) })}
              className="studio-slider"
            />
          </div>
        </div>

        <BuyerSwarmCanvas
          simulation={simulation}
          evaluations={evaluations}
          selectedChannelId={selectedChannelId}
          onSelectChannel={onSelectChannel}
        />

        <ProjectionCard
          simulation={simulation}
          currentPrice={sku.hargaJual}
          computeTimeMs={simComputeMs}
          onApplyPrice={(price) => onUpdateSku({ hargaJual: price })}
        />
      </section>

      {/* Cohorts: one ledger-like list */}
      <section aria-label="Rincian 4 segmen pembeli" className="border-t border-ink pt-8">
        <h2 className="sec-title text-xl">Empat segmen pembeli</h2>
        <ul className="mt-4 divide-y divide-(--hair) border-y border-(--hair)">
          {simulation.cohorts.map((cohort) => {
            const beliPct = (cohort.beli / cohort.total) * 100;
            const tungguPct = (cohort.tungguPromo / cohort.total) * 100;
            const batalPct = (cohort.batalMahal / cohort.total) * 100;
            return (
              <li key={cohort.cohort} className="grid grid-cols-1 gap-3 py-4 md:grid-cols-12 md:items-center">
                <div className="md:col-span-4">
                  <h3 className="text-sm font-semibold text-ink">{cohort.label}</h3>
                  <p className="mt-0.5 text-xs text-ink-muted">{COHORT_NOTES[cohort.cohort]}</p>
                </div>
                <div className="md:col-span-5">
                  <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-subtle" aria-hidden="true">
                    <div className="bg-accent" style={{ width: `${beliPct}%` }} />
                    <div className="bg-[#D97706]" style={{ width: `${tungguPct}%` }} />
                    <div className="bg-[#DC2626]" style={{ width: `${batalPct}%` }} />
                  </div>
                </div>
                <dl className="font-mono-num grid grid-cols-3 gap-2 text-xs md:col-span-3 md:text-right">
                  <div className="text-safe-fg">
                    <dt className="font-sans text-[11px] text-ink-muted">Beli</dt>
                    <dd className="font-semibold">{cohort.beli}/{cohort.total}</dd>
                  </div>
                  <div className="text-warn-fg">
                    <dt className="font-sans text-[11px] text-ink-muted">Tunggu</dt>
                    <dd className="font-semibold">{cohort.tungguPromo}</dd>
                  </div>
                  <div className="text-danger-fg">
                    <dt className="font-sans text-[11px] text-ink-muted">Batal</dt>
                    <dd className="font-semibold">{cohort.batalMahal}</dd>
                  </div>
                </dl>
              </li>
            );
          })}
        </ul>
      </section>

      <footer className="border-t border-(--hair) pt-4 text-xs leading-relaxed text-ink-muted">
        <strong className="text-ink">Metodologi.</strong> Mesin 300 pembeli dan 1.000 percobaan Monte Carlo
        (P10 VaR / P50 / P90) adalah <em>deterministic sensitivity stress-test</em> dengan PRNG ter-seed
        (<code>mulberry32</code>) untuk menguji elastisitas harga dan risiko promo, bukan prediksi volume
        penjualan.
      </footer>
    </main>
  );
}
