import { Download, Printer } from 'lucide-react';
import { formatRupiah } from '../../lib/core/channel-fees';
import { AnimatedNumber } from '../AnimatedNumber';
import type {
  BuyerSimulationResult,
  ChannelEvaluation,
  ChannelId,
  GuardrailSummary,
  KloterBatch,
  SkuInput,
} from '../../lib/core/types';
import { formatPct, statusMeta } from '../../lib/ui/status';
import { ChannelComparisonGrid } from '../ChannelComparisonGrid';
import { GuardrailBanner } from '../GuardrailBanner';
import { OptimalPriceChart } from '../OptimalPriceChart';

interface StepHasilProps {
  sku: SkuInput;
  evaluations: ChannelEvaluation[];
  evaluation?: ChannelEvaluation;
  guardrail: GuardrailSummary;
  simulation: BuyerSimulationResult;
  selectedChannelId: ChannelId;
  suggestedKloter: KloterBatch | null;
  onSelectChannel: (id: ChannelId) => void;
  onUpdateSku: (patch: Partial<SkuInput>) => void;
  onOpenKloterRescue: (kloterId: string) => void;
  onExportCsv: () => void;
  onPrintReport: () => void;
}

const DOT: Record<string, string> = {
  AMAN: 'bg-profit',
  MARGIN_TIPIS: 'bg-caution',
  RUGI_KRITIS: 'bg-loss',
};

export function StepHasil({
  sku,
  evaluations,
  evaluation,
  guardrail,
  simulation,
  selectedChannelId,
  suggestedKloter,
  onSelectChannel,
  onUpdateSku,
  onOpenKloterRescue,
  onExportCsv,
  onPrintReport,
}: StepHasilProps) {
  const isLoss = (evaluation?.labaBersihPerUnit ?? 0) <= 0;
  const meta = evaluation ? statusMeta(evaluation.status) : null;

  return (
    <div className="space-y-14">
      {/* Hero result: glacier surface, one emphasised number */}
      {evaluation && meta && (
        <section
          aria-label="Ringkasan hasil"
          className="surface-glacier grain filament flex min-h-[340px] flex-col justify-between overflow-hidden rounded-[28px] p-6 sm:p-9"
        >
          <div className="scrim pointer-events-none absolute inset-0 rounded-[inherit]" aria-hidden="true" />
            <div className="beams pointer-events-none absolute inset-0 -z-0 rounded-[inherit]" aria-hidden="true" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="mono text-ocean/80">hasil untuk</p>
              <p className="font-display text-lg font-semibold tracking-[-0.02em] text-midnight">{sku.name}</p>
            </div>
            <span className="badge bg-white/80 text-midnight backdrop-blur">
              <span className={`h-1.5 w-1.5 rounded-full ${DOT[evaluation.status]}`} aria-hidden="true" />
              {meta.long}
            </span>
          </div>

          <div className="mt-16 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="mono text-white/75">laba bersih / unit · {evaluation.shortName.toLowerCase()}</p>
              <p className={`metric mt-3 text-5xl sm:text-7xl ${isLoss ? 'text-loss-on-dark' : 'text-white'}`}>
                <AnimatedNumber value={evaluation.labaBersihPerUnit} startFrom={0} duration={0.9} format={formatRupiah} />
              </p>
              <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm">
                <div>
                  <dt className="text-white/60">Harga jual</dt>
                  <dd className="font-mono-num mt-0.5 font-semibold text-white">{formatRupiah(sku.hargaJual)}</dd>
                </div>
                <div>
                  <dt className="text-white/60">Margin</dt>
                  <dd className="font-mono-num mt-0.5 font-semibold text-white">
                    {formatPct(evaluation.marginPct)} <span className="text-white/60">/ {sku.targetMarginPct}%</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-white/60">Modal</dt>
                  <dd className="font-mono-num mt-0.5 font-semibold text-white">
                    {formatRupiah(evaluation.effectiveHppPerUnit)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={onPrintReport} className="btn btn-light">
                <Printer className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Cetak laporan
              </button>
              <button type="button" onClick={onExportCsv} className="btn text-white hover:bg-white/10">
                <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Export CSV
              </button>
            </div>
          </div>
        </section>
      )}

      {guardrail.overallStatus !== 'AMAN' && (
        <GuardrailBanner
          guardrail={guardrail}
          currentPrice={sku.hargaJual}
          suggestedKloter={suggestedKloter}
          onApplySafePrice={(price) => onUpdateSku({ hargaJual: price })}
          onOpenKloterRescue={onOpenKloterRescue}
        />
      )}

      <div className="card p-5 sm:p-7">
        <ChannelComparisonGrid
          evaluations={evaluations}
          selectedChannelId={selectedChannelId}
          onSelectChannel={onSelectChannel}
          onApplyChannelSafePrice={(price) => onUpdateSku({ hargaJual: price })}
        />
      </div>

      <OptimalPriceChart
        evaluations={evaluations}
        selectedChannelId={selectedChannelId}
        simulation={simulation}
        currentPrice={sku.hargaJual}
        onSelectChannel={onSelectChannel}
        onApplyOptimalPrice={(price) => onUpdateSku({ hargaJual: price })}
      />

      <p className="max-w-3xl text-xs leading-relaxed text-ink-muted">
        <span className="font-semibold text-ink">Catatan.</span> Tarif kanal publik 2026, bisa diubah. SAPA UMKM: Permen
        UMKM No. 3/2026. Kurva 300 pembeli adalah simulasi, bukan jaminan.
      </p>
    </div>
  );
}
