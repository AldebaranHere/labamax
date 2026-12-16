import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { Download, FileSpreadsheet, PackageCheck, Printer, Sliders, X } from 'lucide-react';
import { BulkAuditPanel } from '../components/BulkAuditPanel';
import { ChannelComparisonGrid } from '../components/ChannelComparisonGrid';
import { ChannelFeeDrawer } from '../components/ChannelFeeDrawer';
import { ControlPanel } from '../components/ControlPanel';
import { GuardrailBanner } from '../components/GuardrailBanner';
import { Masthead } from '../components/Masthead';
import { GuidedStepBar, type StudioStep } from '../components/GuidedStepBar';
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

// recharts is heavy and sits below the fold: load it after first paint.
import { WhenVisible } from '../components/WhenVisible';
const OptimalPriceChart = lazy(() =>
  import('../components/OptimalPriceChart').then((m) => ({ default: m.OptimalPriceChart }))
);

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
    <main className="page space-y-8">
      <Masthead
        title="Studio Harga"
        dek="Laba bersih tiap kanal dalam Rupiah bulat, ROAS minimum sebelum beriklan, dan audit seluruh katalog sebelum kampanye promo."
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

      {/* Mode: one SKU in depth, or the whole catalogue at once */}
      <div className="seg" role="tablist" aria-label="Mode Studio Harga">
        <button
          type="button"
          role="tab"
          aria-selected={studioMode === 'single'}
          onClick={() => setStudioMode('single')}
          className="seg-item flex-row gap-1.5 px-4"
        >
          <Sliders className="h-4 w-4" aria-hidden="true" />
          Satu produk
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={studioMode === 'bulk'}
          onClick={() => setStudioMode('bulk')}
          data-tour="studio-bulk"
          className="seg-item flex-row gap-1.5 px-4"
        >
          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
          Audit katalog CSV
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
            <div className="flex flex-col gap-3 border-y border-accent/30 bg-accent-tint/50 px-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2.5 text-sm text-safe-fg">
                <PackageCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  <strong className="font-semibold">HPP patungan aktif</strong> · {sku.activeKloterApplied.namaBarang}, Kec.{' '}
                  {sku.activeKloterApplied.kecamatan}{' '}
                  <span className="font-mono-num whitespace-nowrap">
                    <span className="line-through opacity-70">{formatRupiah(sku.activeKloterApplied.hargaEceranUnit)}</span>
                    {' → '}
                    <strong>{formatRupiah(sku.activeKloterApplied.hargaGrosirUnit)}</strong>
                  </span>{' '}
                  (hemat <strong className="font-mono-num">{formatRupiah(sku.activeKloterApplied.hematPerUnitRp)}</strong>/unit)
                </span>
              </p>
              <button type="button" onClick={onClearAppliedKloter} className="btn btn-ghost btn-sm shrink-0">
                <X className="h-4 w-4" aria-hidden="true" />
                Kembali ke HPP eceran
              </button>
            </div>
          )}

          {/* Step 1: HPP Eceran & Preset */}
          <div ref={step1Ref} className="scroll-mt-24">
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

          {/* Fail-closed zone: the work area turns blush when any channel loses money */}
          <div className="guard-zone -mx-3 space-y-6 rounded-3xl px-3 py-3 sm:-mx-4 sm:px-4" data-guard={guardrail.overallStatus}>
          {/* Fail-Closed Guardrail + Inline Patungan Grosir Rescue CTA */}
          <div data-tour="studio-guardrail">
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
          </div>

          {/* Step 2 (ControlPanel) + Step 3 (Channel Comparison & Optimal Curve) */}
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div ref={step2Ref} data-tour="studio-controls" className="scroll-mt-24 lg:col-span-4">
              <ControlPanel
                sku={sku}
                referencePriceRp={referencePriceRp}
                onChange={(patch) => {
                  onUpdateSku(patch);
                  setActiveStep(2);
                }}
              />
            </div>

            <div ref={step3Ref} className="scroll-mt-24 space-y-6 lg:col-span-8">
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

            </div>
          </div>

          {/* Full width: the profit curve reads best wide */}
          <WhenVisible minHeight={460}>
          <Suspense fallback={<div className="panel h-115" aria-hidden="true" />}>
          <OptimalPriceChart
            evaluations={evaluations}
            selectedChannelId={selectedSimChannelId}
            simulation={simulation}
            currentPrice={sku.hargaJual}
            onSelectChannel={onSelectSimChannel}
            onApplyOptimalPrice={(optimalPrice) => {
              onUpdateSku({ hargaJual: optimalPrice });
              setActiveStep(3);
            }}
          />
          </Suspense>
          </WhenVisible>
          </div>
        </>
      )}

      <footer className="max-w-3xl border-t border-(--hair) pt-5 text-xs leading-relaxed text-ink-muted">
        <strong className="font-semibold text-ink">Catatan metodologi.</strong> Tarif bawaan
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
