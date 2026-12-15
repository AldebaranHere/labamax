import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { ChannelComparisonGrid } from '../components/ChannelComparisonGrid';
import { ChannelFeeDrawer } from '../components/ChannelFeeDrawer';
import { ControlPanel } from '../components/ControlPanel';
import { GuardrailBanner } from '../components/GuardrailBanner';
import { InsightCard } from '../components/InsightCard';
import { OptimalPriceChart } from '../components/OptimalPriceChart';
import { PresetSelector } from '../components/PresetSelector';
import type {
  BuyerSimulationResult,
  ChannelEvaluation,
  ChannelId,
  ChannelRule,
  GuardrailSummary,
  SkuInput,
  SkuPreset,
} from '../lib/core/types';
import { SKU_PRESETS } from '../lib/storage/demo-store';

interface MarginStudioPageProps {
  activePresetId: string;
  sku: SkuInput;
  referencePriceRp: number;
  channelRules: ChannelRule[];
  evaluations: ChannelEvaluation[];
  guardrail: GuardrailSummary;
  simulation: BuyerSimulationResult;
  selectedSimChannelId: ChannelId;
  onSelectPreset: (preset: SkuPreset) => void;
  onUpdateSku: (patch: Partial<SkuInput>) => void;
  onSelectSimChannel: (channelId: ChannelId) => void;
  onUpdateFee: (
    channelId: ChannelId,
    feeId: string,
    patch: { ratePct?: number; amountRp?: number; capPerItemRp?: number | null }
  ) => void;
  onResetDefaultFees: () => void;
  onExportCsv: () => void;
  onPrintReport: () => void;
}

export function MarginStudioPage({
  activePresetId,
  sku,
  referencePriceRp,
  channelRules,
  evaluations,
  guardrail,
  simulation,
  selectedSimChannelId,
  onSelectPreset,
  onUpdateSku,
  onSelectSimChannel,
  onUpdateFee,
  onResetDefaultFees,
  onExportCsv,
  onPrintReport,
}: MarginStudioPageProps) {
  const [showCustomCosts, setShowCustomCosts] = useState(false);
  const [feeDrawerOpen, setFeeDrawerOpen] = useState(false);

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 pb-12 pt-6 sm:px-6 sm:pt-10 lg:px-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="display text-3xl text-ink sm:text-4xl">
            Studio margin
          </h1>
          <p className="mt-2 max-w-xl text-[15px] text-ink-muted">
            Geser harga dan promo, lalu lihat berapa yang benar-benar masuk ke
            kantongmu di tiap kanal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="btn btn-outline btn-sm"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onPrintReport}
            className="btn btn-outline btn-sm"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Cetak Laporan</span>
          </button>
        </div>
      </div>

      <PresetSelector
        presets={SKU_PRESETS}
        activePresetId={activePresetId}
        sku={sku}
        showCustomCosts={showCustomCosts}
        onSelectPreset={(preset) => {
          onSelectPreset(preset);
          setShowCustomCosts(false);
        }}
        onToggleCustomCosts={() => setShowCustomCosts((prev) => !prev)}
        onUpdateSku={onUpdateSku}
        onOpenFeeDrawer={() => setFeeDrawerOpen(true)}
      />

      <GuardrailBanner
        guardrail={guardrail}
        currentPrice={sku.hargaJual}
        onApplySafePrice={(safePrice) => onUpdateSku({ hargaJual: safePrice })}
      />

      {/* Phones: answer first, controls second */}
      <div className="lg:hidden">
        <InsightCard
          evaluations={evaluations}
          sku={sku}
          selectedChannelId={selectedSimChannelId}
          onSelectChannel={onSelectSimChannel}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4 [@media(min-width:1024px)_and_(min-height:960px)]:sticky [@media(min-width:1024px)_and_(min-height:960px)]:top-20">
          <ControlPanel
            sku={sku}
            referencePriceRp={referencePriceRp}
            onChange={onUpdateSku}
          />
        </div>

        <div className="space-y-5 lg:col-span-8">
          <div className="hidden lg:block">
            <InsightCard
              evaluations={evaluations}
              sku={sku}
              selectedChannelId={selectedSimChannelId}
              onSelectChannel={onSelectSimChannel}
            />
          </div>

          <ChannelComparisonGrid
            evaluations={evaluations}
            selectedChannelId={selectedSimChannelId}
            onSelectChannel={onSelectSimChannel}
            onApplyChannelSafePrice={(safePrice) =>
              onUpdateSku({ hargaJual: safePrice })
            }
          />

        </div>
      </div>

      {/* Full width: the curve reads better wide, and it fills the space under the controls */}
      <OptimalPriceChart
        evaluations={evaluations}
        selectedChannelId={selectedSimChannelId}
        simulation={simulation}
        currentPrice={sku.hargaJual}
        onSelectChannel={onSelectSimChannel}
        onApplyOptimalPrice={(optimalPrice) =>
          onUpdateSku({ hargaJual: optimalPrice })
        }
      />

      <footer className="max-w-3xl pt-4 text-xs leading-relaxed text-ink-muted">
        <strong className="font-semibold text-ink">Catatan metodologi.</strong> Tarif bawaan
        merefleksikan struktur potongan publik kanal digital Indonesia 2026
        (dapat diubah lewat <em>Edit Tarif Kanal</em>) dan opsi diskon 50% biaya
        layanan variabel merujuk pada insentif SAPA UMKM (Permen UMKM No. 3
        Tahun 2026). Kurva 300 pembeli adalah simulator sensitivitas
        deterministik untuk membantu keputusan harga, bukan jaminan volume
        penjualan aktual.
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
