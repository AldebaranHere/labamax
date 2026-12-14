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
      className="rounded-lg border border-line bg-surface p-4"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {presets.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                aria-pressed={isSelected}
                className={`min-h-11 rounded-md border px-3.5 py-2 text-left text-sm transition-colors ${
                  isSelected
                    ? 'border-accent bg-accent-tint font-semibold text-accent'
                    : 'border-line bg-surface text-ink hover:border-line-strong hover:bg-subtle'
                }`}
              >
                <span className="block leading-tight">{preset.label}</span>
                <span className="font-mono-num block text-xs opacity-80">
                  {formatRupiah(preset.sku.hargaJual)}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onToggleCustomCosts}
            aria-expanded={showCustomCosts}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors ${
              showCustomCosts || activePresetId === 'custom'
                ? 'border-ink bg-subtle text-ink'
                : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink'
            }`}
          >
            <PencilLine className="h-4 w-4" aria-hidden="true" />
            <span>Ubah HPP / Produk</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 text-sm text-ink hover:bg-subtle">
            <input
              type="checkbox"
              checked={sku.enableFoodChannel}
              onChange={(e) =>
                onUpdateSku({ enableFoodChannel: e.target.checked })
              }
              className="h-4 w-4 accent-accent"
            />
            <span>Tampilkan GoFood</span>
          </label>

          <button
            type="button"
            onClick={onOpenFeeDrawer}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:border-line-strong hover:bg-subtle"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Edit Tarif Kanal</span>
          </button>
        </div>
      </div>

      {showCustomCosts && (
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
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
              className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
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
              className="font-mono-num mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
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
              className="font-mono-num mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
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
              className="font-mono-num mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
            />
          </label>
        </div>
      )}
    </section>
  );
}
