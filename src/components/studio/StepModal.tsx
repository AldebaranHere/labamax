import type { CSSProperties } from 'react';
import { ArrowRight, ChevronRight, PackageCheck, Undo2 } from 'lucide-react';
import { formatRupiah } from '../../lib/core/channel-fees';
import type { SkuInput, SkuPreset } from '../../lib/core/types';
import { MoneyInput } from './MoneyInput';
import { StepHeader } from './StepHeader';

interface StepModalProps {
  presets: readonly SkuPreset[];
  activePresetId: string;
  sku: SkuInput;
  onSelectPreset: (preset: SkuPreset) => void;
  onUpdateSku: (patch: Partial<SkuInput>) => void;
  onClearAppliedKloter: () => void;
  onOpenKloter: () => void;
}

export function StepModal({
  presets,
  activePresetId,
  sku,
  onSelectPreset,
  onUpdateSku,
  onClearAppliedKloter,
  onOpenKloter,
}: StepModalProps) {
  const totalModal = sku.hppBahan + sku.biayaKemasan + sku.biayaOperasionalUnit;
  const inflated = Math.round(sku.hppBahan * (sku.kenaikanBahanPct / 100));
  const kloter = sku.activeKloterApplied;

  return (
    <div className="space-y-10">
      <StepHeader
        title="Berapa modal per produk?"
        description="Semua biaya sampai produk siap kirim. Bisa mulai dari contoh."
      />

      <div>
        <p className="eyebrow">Contoh</p>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Contoh produk">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={activePresetId === preset.id}
              onClick={() => onSelectPreset(preset)}
              className="chip"
            >
              {preset.label}
            </button>
          ))}
          {activePresetId === 'custom' && (
            <span className="chip pointer-events-none" aria-pressed="true">
              Produk saya
            </span>
          )}
        </div>
      </div>

      <div>
        <p className="eyebrow">Total modal</p>
        <p className="metric mt-2 text-5xl text-ink sm:text-6xl">{formatRupiah(totalModal)}</p>
        {inflated > 0 && (
          <p className="mt-2 text-sm text-warn-fg">
            +{formatRupiah(inflated)} jika bahan naik {sku.kenaikanBahanPct}%
          </p>
        )}
      </div>

      {kloter && (
        <div className="flex flex-col gap-3 rounded-2xl bg-frost p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <PackageCheck className="mt-0.5 h-5 w-5 shrink-0 text-electric" strokeWidth={1.75} aria-hidden="true" />
            <p className="text-sm text-ink">
              <span className="font-semibold">Harga patungan dipakai.</span>{' '}
              {kloter.namaBarang}:{' '}
              <span className="font-mono-num text-ink-muted line-through">{formatRupiah(kloter.hargaEceranUnit)}</span>{' '}
              → <span className="font-mono-num font-semibold">{formatRupiah(kloter.hargaGrosirUnit)}</span>
            </p>
          </div>
          <button type="button" onClick={onClearAppliedKloter} className="btn btn-ghost btn-sm shrink-0">
            <Undo2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Pakai harga eceran
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="sku-name" className="field-label">
            Nama produk
          </label>
          <input
            id="sku-name"
            type="text"
            value={sku.name}
            onChange={(e) => onUpdateSku({ name: e.target.value })}
            className="input"
          />
        </div>
        <MoneyInput
          id="sku-hpp-bahan"
          label="Bahan baku"
          hint="Kain, kopi, tepung"
          value={sku.hppBahan}
          onChange={(v) => onUpdateSku({ hppBahan: v })}
        />
        <MoneyInput
          id="sku-biaya-kemasan"
          label="Kemasan"
          hint="Box, cup, label"
          value={sku.biayaKemasan}
          onChange={(v) => onUpdateSku({ biayaKemasan: v })}
        />
        <MoneyInput
          id="sku-biaya-operasional"
          label="Operasional"
          hint="Tenaga, listrik, sewa"
          value={sku.biayaOperasionalUnit}
          onChange={(v) => onUpdateSku({ biayaOperasionalUnit: v })}
        />
      </div>

      <details className="disclosure border-t border-line pt-2">
        <summary className="flex min-h-12 items-center justify-between text-sm font-medium text-ink">
          <span>Kalau bahan naik</span>
          <span className="flex items-center gap-2 text-ink-muted">
            <span className="font-mono-num">+{sku.kenaikanBahanPct}%</span>
            <ChevronRight className="chev h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
        </summary>
        <div className="pb-2 pt-1">
          <label htmlFor="slider-kenaikan-bahan" className="sr-only">
            Kenaikan harga bahan baku
          </label>
          <input
            id="slider-kenaikan-bahan"
            type="range"
            min={0}
            max={40}
            step={1}
            value={sku.kenaikanBahanPct}
            aria-valuetext={`naik ${sku.kenaikanBahanPct} persen`}
            style={{ '--slider-progress': `${(sku.kenaikanBahanPct / 40) * 100}%` } as CSSProperties}
            onChange={(e) => onUpdateSku({ kenaikanBahanPct: Number(e.target.value) })}
            className="studio-slider"
          />
          <p className="text-xs text-ink-muted">Geser 0–40%.</p>
        </div>
      </details>

      <button
        type="button"
        onClick={onOpenKloter}
        className="spot lift group flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4 text-left"
      >
        <span>
          <span className="block text-sm font-semibold text-ink">Modal terasa mahal?</span>
          <span className="mt-0.5 block text-sm text-ink-muted">
            Patungan grosir, hemat 30–42%.
          </span>
        </span>
        <ArrowRight className="h-5 w-5 shrink-0 text-electric transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}
