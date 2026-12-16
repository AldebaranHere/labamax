import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, FileSpreadsheet } from 'lucide-react';
import { BulkAuditPanel } from '../components/BulkAuditPanel';
import { ChannelFeeDrawer } from '../components/ChannelFeeDrawer';
import { StepHarga } from '../components/studio/StepHarga';
import { StepHasil } from '../components/studio/StepHasil';
import { StepKanal } from '../components/studio/StepKanal';
import { StepModal } from '../components/studio/StepModal';
import { StepPromo } from '../components/studio/StepPromo';
import { STUDIO_STEPS, StudioStepper, type StudioStep } from '../components/studio/StudioStepper';
import { StudioSummary, StudioSummaryStrip } from '../components/studio/StudioSummary';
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
  step: StudioStep;
  onStepChange: (step: StudioStep) => void;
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
  onOpenKloterRescue: (kloterId?: string) => void;
  onExportCsv: () => void;
  onPrintReport: () => void;
  onNotify?: (msg: string) => void;
}

export function MarginStudioPage({
  step,
  onStepChange,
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
  const [mode, setMode] = useState<'flow' | 'bulk'>('flow');
  const [feeDrawerOpen, setFeeDrawerOpen] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  const focusEval = useMemo(
    () => evaluations.find((e) => e.channelId === selectedSimChannelId) ?? evaluations[0],
    [evaluations, selectedSimChannelId]
  );

  const suggestedKloter = useMemo(() => {
    const linked = kloters.find(
      (k) => k.linkedPresetId === activePresetId && k.id !== sku.activeKloterApplied?.batchId
    );
    return linked ?? kloters[0] ?? null;
  }, [kloters, activePresetId, sku.activeKloterApplied]);

  // Bring the new step into view (skip on first paint).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [step]);

  const next = STUDIO_STEPS[step] ?? null;
  const prev = step > 1 ? STUDIO_STEPS[step - 2] : null;
  const isResult = step === 5;

  if (mode === 'bulk') {
    return (
      <main className="mx-auto max-w-6xl px-5 pb-28 pt-10 sm:px-8 md:pb-16">
        <button type="button" onClick={() => setMode('flow')} className="btn btn-ghost btn-sm -ml-3">
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Kembali ke Studio Harga
        </button>
        <h1 className="display mt-6 text-4xl text-ink sm:text-5xl">Audit banyak produk</h1>
        <p className="mt-3 max-w-xl text-base text-ink-muted">
          Unggah CSV, lihat produk yang rugi, tipis, atau aman.
        </p>
        <div className="mt-10">
          <BulkAuditPanel
            channelRules={channelRules}
            defaultChannelId={selectedSimChannelId}
            targetMarginPct={sku.targetMarginPct}
            sapaUmkmVerified={sku.sapaUmkmVerified}
            promoStack={sku.promoStack}
            onNotify={onNotify}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-5 pb-28 pt-8 sm:px-8 md:pb-20">
      <div ref={topRef} className="scroll-mt-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="mono min-w-0 truncate text-ink-muted">
            studio harga <span className="text-line-strong">/</span> {sku.name.toLowerCase()}
          </p>
          <button type="button" onClick={() => setMode('bulk')} data-tour="studio-bulk" className="btn btn-ghost btn-sm -mr-3">
            <FileSpreadsheet className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Audit banyak produk (CSV)
          </button>
        </div>

        <div className="mt-5">
          <StudioStepper activeStep={step} onSelectStep={onStepChange} />
        </div>
      </div>

      {!isResult && (
        <div className="sticky top-[4.5rem] z-20 mt-6 lg:hidden">
          <StudioSummaryStrip evaluation={focusEval} />
        </div>
      )}

      <div className={`mt-10 sm:mt-14 ${isResult ? '' : 'grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-10'}`}>
        <section key={step} data-tour="studio-controls" className={`step-in ${isResult ? '' : 'glass rounded-[32px] p-5 sm:p-9 lg:col-span-7'}`} aria-live="off">
          {step === 1 && (
            <StepModal
              presets={SKU_PRESETS}
              activePresetId={activePresetId}
              sku={sku}
              onSelectPreset={onSelectPreset}
              onUpdateSku={onUpdateSku}
              onClearAppliedKloter={onClearAppliedKloter}
              onOpenKloter={() => onOpenKloterRescue(suggestedKloter?.id)}
            />
          )}
          {step === 2 && (
            <StepKanal
              sku={sku}
              channelRules={channelRules}
              evaluations={evaluations}
              selectedChannelId={focusEval?.channelId ?? selectedSimChannelId}
              onSelectChannel={onSelectSimChannel}
              onUpdateSku={onUpdateSku}
              onOpenFeeDrawer={() => setFeeDrawerOpen(true)}
            />
          )}
          {step === 3 && (
            <StepHarga
              sku={sku}
              referencePriceRp={referencePriceRp}
              evaluation={focusEval}
              guardrail={guardrail}
              suggestedKloter={suggestedKloter}
              onUpdateSku={onUpdateSku}
              onOpenKloterRescue={onOpenKloterRescue}
            />
          )}
          {step === 4 && <StepPromo sku={sku} evaluation={focusEval} onUpdateSku={onUpdateSku} />}
          {step === 5 && (
            <StepHasil
              sku={sku}
              evaluations={evaluations}
              evaluation={focusEval}
              guardrail={guardrail}
              simulation={simulation}
              selectedChannelId={focusEval?.channelId ?? selectedSimChannelId}
              suggestedKloter={suggestedKloter}
              onSelectChannel={onSelectSimChannel}
              onUpdateSku={onUpdateSku}
              onOpenKloterRescue={onOpenKloterRescue}
              onExportCsv={onExportCsv}
              onPrintReport={onPrintReport}
            />
          )}

          {/* Step navigation */}
          <div className="mt-12 flex items-center justify-between gap-3 border-t border-line pt-6">
            {prev ? (
              <button type="button" onClick={() => onStepChange(prev.step)} className="btn btn-ghost -ml-3">
                <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                {prev.label}
              </button>
            ) : (
              <span />
            )}
            {next ? (
              <div className="flex items-center gap-0 sm:gap-1">
                {step === 4 && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateSku({
                        diskonPromoPct: 0,
                        bundleQty: 1,
                        promoStack: { ...(sku.promoStack ?? { gratisOngkirXtra: true }), voucherTokoRp: 0, affiliatePct: 0 },
                      });
                      onStepChange(5);
                    }}
                    className="btn btn-ghost"
                  >
                    Tanpa promo
                  </button>
                )}
                <button type="button" onClick={() => onStepChange(next.step)} className="btn btn-dark btn-lg magnetic">
                  <span className="sm:hidden">Lanjut</span>
                  <span className="hidden sm:inline">Lanjut ke {next.label.toLowerCase()}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => onStepChange(1)} className="btn btn-secondary">
                Ubah dari awal
              </button>
            )}
          </div>
        </section>

        {!isResult && (
          <div className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-24">
              <StudioSummary
                sku={sku}
                evaluations={evaluations}
                evaluation={focusEval}
                onSelectChannel={onSelectSimChannel}
              />
            </div>
          </div>
        )}
      </div>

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
