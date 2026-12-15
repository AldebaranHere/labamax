import { useMemo, useRef, useState } from 'react';
import { Download, FileSpreadsheet, PackageCheck, Printer, Sliders, X } from 'lucide-react';
import { BulkAuditPanel } from '../components/BulkAuditPanel';
import { ChannelComparisonGrid } from '../components/ChannelComparisonGrid';
import { ChannelFeeDrawer } from '../components/ChannelFeeDrawer';
import { ControlPanel } from '../components/ControlPanel';
import { GuardrailBanner } from '../components/GuardrailBanner';
import { GuidedStepBar, type StudioStep } from '../components/GuidedStepBar';
import { OptimalPriceChart } from '../components/OptimalPriceChart';
import { PresetSelector } from '../components/PresetSelector';
import { formatRupiah } from '../lib/core/channel-fees';
import type {
  BuyerSimulationResult,
  ChannelEvaluation,
  ChannelId,
  ChannelRule,
  GuardrailSummary,
  KloterBatch,
  SkuInput,
  SkuPreset,
} from '../lib/core/types';
import { SKU_PRESETS } from '../lib/storage/demo-store';

interface MarginStudioPageProps {
  activePresetId: string;
  sku: SkuInput;
  referencePriceRp: number;
  channelRules: ChannelRule[];
  kloters: KloterBatch[];
  evaluations: ChannelEvaluation[];
  guardrail: GuardrailSummary;
  simulation: BuyerSimulationResult;
  selectedSimChannelId: ChannelId;
  onSelectPreset: (preset: SkuPreset) => void;
  onUpdateSku: (patch: Partial<SkuInput>) => void;
  onClearAppliedKloter: () => void;
  onSelectSimChannel: (channelId: ChannelId) => void;
  onUpdateFee: (
    channelId: ChannelId,
    feeId: string,
    patch: { ratePct?: number; amountRp?: number; capPerItemRp?: number | null }
  ) => void;
  onResetDefaultFees: () => void;
  onOpenKloterRescue: (kloterId: string) => void;
  onExportCsv: () => void;
  onPrintReport: () => void;
  onNotify?: (msg: string) => void;
}

export function MarginStudioPage({
  activePresetId,
  sku,
  referencePriceRp,
  channelRules,
  kloters,
  evaluations,
  guardrail,
  simulation,
  selectedSimChannelId,
  onSelectPreset,
  onUpdateSku,
  onClearAppliedKloter,
  onSelectSimChannel,
  onUpdateFee,
  onResetDefaultFees,
  onOpenKloterRescue,
  onExportCsv,
  onPrintReport,
  onNotify,
}: MarginStudioPageProps) {
  const [studioMode, setStudioMode] = useState<'single' | 'bulk'>('single');
  const [activeStep, setActiveStep] = useState<StudioStep>(
    sku.activeKloterApplied ? 3 : 2
  );
  const [showCustomCosts, setShowCustomCosts] = useState(false);
  const [feeDrawerOpen, setFeeDrawerOpen] = useState(false);

  const step1Ref = useRef<HTMLDivElement>(null);
  const step2Ref = useRef<HTMLDivElement>(null);
  const step3Ref = useRef<HTMLDivElement>(null);

  const suggestedKloter = useMemo(() => {
    const linked = kloters.find(
      (k) =>
        k.linkedPresetId === activePresetId &&
        k.id !== sku.activeKloterApplied?.batchId
    );
    return linked ?? kloters[0] ?? null;
  }, [kloters, activePresetId, sku.activeKloterApplied]);

  const handleSelectStep = (step: StudioStep) => {
    setActiveStep(step);
    if (step === 1) {
      setShowCustomCosts(true);
      step1Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (step === 2) {
      step2Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      step3Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            Studio Harga
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Diagnosa margin integer-Rupiah, cek ROAS minimum iklan, atau audit
            massal seluruh katalog CSV sebelum kampanye promo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-line-strong hover:bg-subtle"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onPrintReport}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-line-strong hover:bg-subtle"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Cetak Laporan</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher: 1 SKU vs. Mode Banyak SKU (Bulk CSV Audit) */}
      <div
        role="tablist"
        aria-label="Mode Studio Harga"
        className="inline-flex flex-wrap gap-2 rounded-xl border border-line bg-surface p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={studioMode === 'single'}
          onClick={() => setStudioMode('single')}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
            studioMode === 'single'
              ? 'bg-accent-tint text-accent'
              : 'text-ink-muted hover:bg-subtle hover:text-ink'
          }`}
        >
          <Sliders className="h-4 w-4" aria-hidden="true" />
          <span>Mode 1 SKU (Detail Kanal &amp; ROAS)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={studioMode === 'bulk'}
          onClick={() => setStudioMode('bulk')}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
            studioMode === 'bulk'
              ? 'bg-accent-tint text-accent'
              : 'text-ink-muted hover:bg-subtle hover:text-ink'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
          <span>Mode Banyak SKU (Audit Katalog CSV)</span>
        </button>
      </div>

      {studioMode === 'bulk' ? (
        <BulkAuditPanel
          channelRules={channelRules}
          defaultChannelId={selectedSimChannelId}
          targetMarginPct={sku.targetMarginPct}
          sapaUmkmVerified={sku.sapaUmkmVerified}
          promoStack={sku.promoStack}
          onNotify={onNotify}
        />
      ) : (
        <>
          {/* 3-Step Guided Flow Bar */}
          <GuidedStepBar
            activeStep={activeStep}
            onSelectStep={handleSelectStep}
            hasKloterApplied={Boolean(sku.activeKloterApplied)}
          />

          {/* Active Kloter HPP Bridge Banner */}
          {sku.activeKloterApplied && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#86EFAC] bg-accent-tint px-4 py-3 text-xs text-accent">
              <div className="flex items-center gap-2">
                <PackageCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  <strong>HPP Patungan Grosir Aktif:</strong>{' '}
                  {sku.activeKloterApplied.namaBarang} (Kec.{' '}
                  {sku.activeKloterApplied.kecamatan}) —{' '}
                  <span className="font-mono-num line-through opacity-75">
                    {formatRupiah(sku.activeKloterApplied.hargaEceranUnit)}
                  </span>{' '}
                  →{' '}
                  <strong className="font-mono-num">
                    {formatRupiah(sku.activeKloterApplied.hargaGrosirUnit)}
                  </strong>{' '}
                  (hemat{' '}
                  <strong className="font-mono-num">
                    {formatRupiah(sku.activeKloterApplied.hematPerUnitRp)}/unit
                  </strong>
                  ).
                </span>
              </div>
              <button
                type="button"
                onClick={onClearAppliedKloter}
                className="inline-flex min-h-11 items-center gap-1 rounded-md border border-accent/30 bg-surface px-3 py-1.5 text-xs font-semibold text-accent hover:bg-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kembali ke HPP Eceran</span>
              </button>
            </div>
          )}

          {/* Step 1: HPP Eceran & Preset */}
          <div ref={step1Ref} className="scroll-mt-4">
            <PresetSelector
              presets={SKU_PRESETS}
              activePresetId={activePresetId}
              sku={sku}
              showCustomCosts={showCustomCosts}
              onSelectPreset={(preset) => {
                onSelectPreset(preset);
                setShowCustomCosts(false);
                setActiveStep(2);
              }}
              onToggleCustomCosts={() => {
                setShowCustomCosts((prev) => !prev);
                setActiveStep(1);
              }}
              onUpdateSku={(patch) => {
                onUpdateSku(patch);
                setActiveStep(1);
              }}
              onOpenFeeDrawer={() => setFeeDrawerOpen(true)}
            />
          </div>

          {/* Fail-Closed Guardrail + Inline Patungan Grosir Rescue CTA */}
          <GuardrailBanner
            guardrail={guardrail}
            currentPrice={sku.hargaJual}
            suggestedKloter={suggestedKloter}
            onApplySafePrice={(safePrice) => {
              onUpdateSku({ hargaJual: safePrice });
              setActiveStep(3);
            }}
            onOpenKloterRescue={onOpenKloterRescue}
          />

          {/* Step 2 (ControlPanel) + Step 3 (Channel Comparison & Optimal Curve) */}
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            <div ref={step2Ref} className="scroll-mt-4 lg:col-span-4">
              <ControlPanel
                sku={sku}
                referencePriceRp={referencePriceRp}
                onChange={(patch) => {
                  onUpdateSku(patch);
                  setActiveStep(2);
                }}
              />
            </div>

            <div ref={step3Ref} className="scroll-mt-4 space-y-5 lg:col-span-8">
              <ChannelComparisonGrid
                evaluations={evaluations}
                selectedChannelId={selectedSimChannelId}
                onSelectChannel={(id) => {
                  onSelectSimChannel(id);
                  setActiveStep(3);
                }}
                onApplyChannelSafePrice={(safePrice) => {
                  onUpdateSku({ hargaJual: safePrice });
                  setActiveStep(3);
                }}
              />

              <OptimalPriceChart
                evaluations={evaluations}
                selectedChannelId={selectedSimChannelId}
                simulation={simulation}
                onSelectChannel={onSelectSimChannel}
                onApplyOptimalPrice={(optimalPrice) => {
                  onUpdateSku({ hargaJual: optimalPrice });
                  setActiveStep(3);
                }}
              />
            </div>
          </div>
        </>
      )}

      <footer className="rounded-xl border border-line bg-subtle px-4 py-3 text-xs leading-relaxed text-ink-muted">
        <strong className="text-ink">Catatan Metodologi:</strong> Tarif bawaan
        merefleksikan struktur potongan publik kanal digital Indonesia 2026
        (dapat diubah lewat <em>Edit Tarif Kanal</em>) dan opsi diskon 50% biaya
        layanan variabel merujuk pada insentif SAPA UMKM (Permen UMKM No. 3
        Tahun 2026). ROAS minimum dihitung langsung dari rasio harga bersih
        terhadap laba bersih per pesanan.
      </footer>

      <ChannelFeeDrawer
        isOpen={feeDrawerOpen}
        channelRules={channelRules}
        onClose={() => setFeeDrawerOpen(false)}
        onUpdateFee={onUpdateFee}
        onResetDefaultFees={onResetDefaultFees}
      />
    </main>
  );
}
