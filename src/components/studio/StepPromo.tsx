import type { CSSProperties } from 'react';
import { Megaphone } from 'lucide-react';
import { formatRupiah } from '../../lib/core/channel-fees';
import type { BundleQty, ChannelEvaluation, PromoStack, SkuInput } from '../../lib/core/types';
import { MoneyInput } from './MoneyInput';
import { StepHeader } from './StepHeader';

interface StepPromoProps {
  sku: SkuInput;
  evaluation?: ChannelEvaluation;
  onUpdateSku: (patch: Partial<SkuInput>) => void;
}

const DISCOUNT_PRESETS = [0, 10, 20, 30] as const;
const BUNDLES: readonly BundleQty[] = [1, 2, 3];
const DEFAULT_PROMO: PromoStack = { voucherTokoRp: 0, affiliatePct: 0, gratisOngkirXtra: true };

export function StepPromo({ sku, evaluation, onUpdateSku }: StepPromoProps) {
  const promoStack = sku.promoStack ?? DEFAULT_PROMO;
  const updatePromo = (patch: Partial<PromoStack>) =>
    onUpdateSku({ promoStack: { ...promoStack, ...patch } });

  return (
    <div className="space-y-10">
      <StepHeader
        optional
        title="Ada promo atau bundling?"
        description="Promo memotong laba. Cek dulu sebelum kampanye."
      />

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="slider-diskon" className="text-[15px] font-medium text-ink">
            Diskon coret
          </label>
          <span className="metric text-2xl text-ink">{sku.diskonPromoPct}%</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Pilihan cepat diskon">
          {DISCOUNT_PRESETS.map((pct) => (
            <button
              key={pct}
              type="button"
              aria-pressed={sku.diskonPromoPct === pct}
              onClick={() => onUpdateSku({ diskonPromoPct: pct })}
              className="chip font-mono-num min-w-16 justify-center"
            >
              {pct === 0 ? 'Tanpa' : `${pct}%`}
            </button>
          ))}
        </div>
        <input
          id="slider-diskon"
          type="range"
          min={0}
          max={50}
          step={1}
          value={sku.diskonPromoPct}
          aria-valuetext={`${sku.diskonPromoPct} persen`}
          style={{ '--slider-progress': `${(sku.diskonPromoPct / 50) * 100}%` } as CSSProperties}
          onChange={(e) => onUpdateSku({ diskonPromoPct: Number(e.target.value) })}
          className="studio-slider mt-2"
        />
      </div>

      <div className="grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2">
        <MoneyInput
          id="promo-voucher-toko"
          label="Voucher toko per pesanan"
          value={promoStack.voucherTokoRp}
          onChange={(v) => updatePromo({ voucherTokoRp: v })}
        />
        <div>
          <label htmlFor="promo-affiliate-pct" className="field-label">
            Komisi affiliate
          </label>
          <div className="relative">
            <input
              id="promo-affiliate-pct"
              type="number"
              inputMode="numeric"
              min={0}
              max={30}
              step={1}
              value={promoStack.affiliatePct}
              onChange={(e) =>
                updatePromo({ affiliatePct: Math.min(30, Math.max(0, Number(e.target.value) || 0)) })
              }
              className="input font-mono-num pr-10"
            />
            <span className="pointer-events-none absolute inset-y-0 right-3.5 mt-1.5 flex items-center text-ink-muted">%</span>
          </div>
        </div>
      </div>

      <div>
        <p className="text-[15px] font-medium text-ink">Jual dalam paket</p>
        <p className="mt-1 text-sm text-ink-muted">Biaya per pesanan jadi lebih ringan.</p>
        <div className="mt-3 flex gap-2" role="group" aria-label="Jumlah per paket">
          {BUNDLES.map((qty) => (
            <button
              key={qty}
              type="button"
              aria-pressed={sku.bundleQty === qty}
              onClick={() => onUpdateSku({ bundleQty: qty })}
              className="chip font-mono-num min-w-20 justify-center"
            >
              {qty === 1 ? 'Satuan' : `${qty} pcs`}
            </button>
          ))}
        </div>
      </div>

      {evaluation && (
        <div
          className={`flex items-start gap-3 rounded-2xl p-5 ${
            evaluation.roasFloor === null
              ? 'bg-danger-bg'
              : evaluation.roasWarning
                ? 'bg-warn-bg'
                : 'bg-frost'
          }`}
        >
          <Megaphone className="mt-0.5 h-5 w-5 shrink-0 text-ink" strokeWidth={1.75} aria-hidden="true" />
          <div className="text-sm leading-relaxed text-ink">
            {evaluation.roasFloor === null ? (
              <p>
                <span className="font-semibold text-danger-fg">Belum layak iklan.</span> Laba di{' '}
                {evaluation.shortName} sudah habis sebelum biaya iklan.
              </p>
            ) : (
              <p>
                Batas biaya iklan di {evaluation.shortName}:{' '}
                <span className="font-mono-num font-semibold">{formatRupiah(evaluation.maxAdSpendRp)}</span> per
                pesanan. Iklan harus menghasilkan minimal{' '}
                <span className={`font-mono-num font-semibold ${evaluation.roasWarning ? 'text-warn-fg' : ''}`}>
                  ROAS {evaluation.roasFloor}×
                </span>
                {evaluation.roasWarning ? ', target yang sangat sulit.' : '.'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
