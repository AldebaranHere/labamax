import { SlidersHorizontal, PencilLine } from 'lucide-react';
import { formatRupiah } from '../lib/core/channel-fees';
import type { SkuInput, SkuPreset } from '../lib/core/types';

interface PresetSelectorProps {
  presets: readonly SkuPreset[];
  activePresetId: string;
  sku: SkuInput;
  showCustomCosts: boolean;
  onSelectPreset: (preset: SkuPreset) => void;
  onToggleCustomCosts: () => void;
  onUpdateSku: (patch: Partial<SkuInput>) => void;
  onOpenFeeDrawer: () => void;
}

export function PresetSelector({
  presets,
  activePresetId,
  sku,
  showCustomCosts,
  onSelectPreset,
  onToggleCustomCosts,
  onUpdateSku,
  onOpenFeeDrawer,
}: PresetSelectorProps) {
  return (
    <section
      aria-label="Pilih produk UMKM atau ubah HPP"
      className="card p-3 sm:p-3.5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
          <div className="seg" role="group" aria-label="Preset produk">
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                aria-pressed={activePresetId === preset.id}
                className="seg-item min-h-12 items-start px-3.5 text-left"
              >
                <span className="leading-tight">{preset.label}</span>
                <span className="font-mono-num text-xs font-medium text-ink-muted">
                  {formatRupiah(preset.sku.hargaJual)}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={onToggleCustomCosts}
              aria-expanded={showCustomCosts}
              aria-pressed={activePresetId === 'custom'}
              className="seg-item min-h-12 flex-row gap-1.5 px-3.5"
            >
              <PencilLine className="h-4 w-4" aria-hidden="true" />
              Ubah HPP
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-1 lg:justify-end lg:px-0">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[10px] px-2 text-sm font-medium text-ink">
            <input
              type="checkbox"
              role="switch"
              checked={sku.enableFoodChannel}
              onChange={(e) =>
                onUpdateSku({ enableFoodChannel: e.target.checked })
              }
              className="switch"
            />
            Pemesanan Konsumsi Online
          </label>

          <button
            type="button"
            onClick={onOpenFeeDrawer}
            className="btn btn-secondary btn-sm"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span className="sm:hidden">Tarif</span>
            <span className="hidden sm:inline">Edit Tarif Kanal</span>
          </button>
        </div>
      </div>

      {showCustomCosts && (
        <div className="mt-3 grid grid-cols-1 gap-3 border-t border-line px-1 pb-1 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <label htmlFor="sku-name" className="block">
            <span className="block text-xs font-medium text-ink-muted">
              Nama Produk
            </span>
            <input
              id="sku-name"
              name="skuName"
              type="text"
              value={sku.name}
              onChange={(e) => onUpdateSku({ name: e.target.value })}
              className="mt-1 min-h-11 w-full rounded-[10px] border border-line bg-surface px-3 py-2 text-base text-ink transition-colors hover:border-line-strong focus-visible:border-accent sm:text-sm"
            />
          </label>

          <label htmlFor="sku-hpp-bahan" className="block">
            <span className="block text-xs font-medium text-ink-muted">
              HPP Bahan Baku (Rp)
            </span>
            <input
              id="sku-hpp-bahan"
              name="hppBahan"
              type="number"
              min={0}
              step={500}
              value={sku.hppBahan}
              onChange={(e) =>
                onUpdateSku({
                  hppBahan: Math.max(0, Math.round(Number(e.target.value) || 0)),
                })
              }
              className="font-mono-num mt-1 min-h-11 w-full rounded-[10px] border border-line bg-surface px-3 py-2 text-base text-ink transition-colors hover:border-line-strong focus-visible:border-accent sm:text-sm"
            />
          </label>

          <label htmlFor="sku-biaya-kemasan" className="block">
            <span className="block text-xs font-medium text-ink-muted">
              Biaya Kemasan (Rp)
            </span>
            <input
              id="sku-biaya-kemasan"
              name="biayaKemasan"
              type="number"
              min={0}
              step={500}
              value={sku.biayaKemasan}
              onChange={(e) =>
                onUpdateSku({
                  biayaKemasan: Math.max(
                    0,
                    Math.round(Number(e.target.value) || 0)
                  ),
                })
              }
              className="font-mono-num mt-1 min-h-11 w-full rounded-[10px] border border-line bg-surface px-3 py-2 text-base text-ink transition-colors hover:border-line-strong focus-visible:border-accent sm:text-sm"
            />
          </label>

          <label htmlFor="sku-biaya-operasional" className="block">
            <span className="block text-xs font-medium text-ink-muted">
              Operasional / Unit (Rp)
            </span>
            <input
              id="sku-biaya-operasional"
              name="biayaOperasionalUnit"
              type="number"
              min={0}
              step={500}
              value={sku.biayaOperasionalUnit}
              onChange={(e) =>
                onUpdateSku({
                  biayaOperasionalUnit: Math.max(
                    0,
                    Math.round(Number(e.target.value) || 0)
                  ),
                })
              }
              className="font-mono-num mt-1 min-h-11 w-full rounded-[10px] border border-line bg-surface px-3 py-2 text-base text-ink transition-colors hover:border-line-strong focus-visible:border-accent sm:text-sm"
            />
          </label>
        </div>
      )}
    </section>
  );
}
