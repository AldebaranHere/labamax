import { useMemo, useState } from 'react';
import { ChannelComparisonGrid } from '../components/ChannelComparisonGrid';
import { ChannelFeeDrawer } from '../components/ChannelFeeDrawer';
import { ControlPanel } from '../components/ControlPanel';
import { GuardrailBanner } from '../components/GuardrailBanner';
import { OptimalPriceChart } from '../components/OptimalPriceChart';
import { PresetSelector } from '../components/PresetSelector';
import { simulateBuyers } from '../lib/core/buyer-simulator';
import { evaluateAllChannels } from '../lib/core/channel-fees';
import { evaluateGuardrail } from '../lib/core/guardrail';
import type {
  ChannelId,
  ChannelRule,
  SkuInput,
  SkuPreset,
} from '../lib/core/types';
import { SKU_PRESETS } from '../lib/storage/demo-store';

interface MarginStudioPageProps {
  activePresetId: string;
  sku: SkuInput;
  referencePriceRp: number;
  channelRules: ChannelRule[];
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
}

export function MarginStudioPage({
  activePresetId,
  sku,
  referencePriceRp,
  channelRules,
  selectedSimChannelId,
  onSelectPreset,
  onUpdateSku,
  onSelectSimChannel,
  onUpdateFee,
  onResetDefaultFees,
}: MarginStudioPageProps) {
  const [showCustomCosts, setShowCustomCosts] = useState(false);
  const [feeDrawerOpen, setFeeDrawerOpen] = useState(false);

  const evaluations = useMemo(
    () => evaluateAllChannels(sku, channelRules),
    [sku, channelRules]
  );

  const guardrail = useMemo(
    () => evaluateGuardrail(evaluations, sku),
    [evaluations, sku]
  );

  const activeSimChannelRule = useMemo(() => {
    const activeIds = new Set(evaluations.map((e) => e.channelId));
    const chosenId = activeIds.has(selectedSimChannelId)
      ? selectedSimChannelId
      : evaluations[0]?.channelId ?? 'tokopedia';
    return channelRules.find((r) => r.id === chosenId) ?? channelRules[0];
  }, [channelRules, evaluations, selectedSimChannelId]);

  const simulation = useMemo(
    () => simulateBuyers(sku, activeSimChannelRule, referencePriceRp),
    [sku, activeSimChannelRule, referencePriceRp]
  );

  return (
    <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            Studio Margin Kanal
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Hitung laba bersih rupiah secara presisi di tiap kanal jualan
            sebelum memasang harga atau ikut promo.
          </p>
        </div>
        <p className="text-xs text-ink-muted">
          Produk aktif: <strong className="text-ink">{sku.name}</strong>
        </p>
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

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <ControlPanel
            sku={sku}
            referencePriceRp={referencePriceRp}
            onChange={onUpdateSku}
          />
        </div>

        <div className="space-y-5 lg:col-span-8">
          <ChannelComparisonGrid
            evaluations={evaluations}
            selectedChannelId={activeSimChannelRule.id}
            onSelectChannel={onSelectSimChannel}
            onApplyChannelSafePrice={(safePrice) =>
              onUpdateSku({ hargaJual: safePrice })
            }
          />

          <OptimalPriceChart
            evaluations={evaluations}
            selectedChannelId={activeSimChannelRule.id}
            simulation={simulation}
            onSelectChannel={onSelectSimChannel}
            onApplyOptimalPrice={(optimalPrice) =>
              onUpdateSku({ hargaJual: optimalPrice })
            }
          />
        </div>
      </div>

      <footer className="rounded-lg border border-line bg-subtle px-4 py-3 text-xs leading-relaxed text-ink-muted">
        <strong className="text-ink">Catatan Metodologi:</strong> Tarif bawaan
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
