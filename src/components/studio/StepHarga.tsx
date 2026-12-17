import type { CSSProperties } from 'react';
import { formatRupiah } from '../../lib/core/channel-fees';
import type { ChannelEvaluation, GuardrailSummary, KloterBatch, SkuInput } from '../../lib/core/types';
import { formatPct, statusMeta } from '../../lib/ui/status';
import { HARGA_JUAL_MAX, PRICE_POS_MAX, priceSlider } from '../../lib/ui/price-range';
import { GuardrailBanner } from '../GuardrailBanner';
import { MoneyInput } from './MoneyInput';
import { StepHeader } from './StepHeader';

interface StepHargaProps {
  sku: SkuInput;
  referencePriceRp: number;
  evaluation?: ChannelEvaluation;
  guardrail: GuardrailSummary;
  suggestedKloter: KloterBatch | null;
  onUpdateSku: (patch: Partial<SkuInput>) => void;
  onOpenKloterRescue: (kloterId: string) => void;
}

function progress(value: number, min: number, max: number): CSSProperties {
  const pct = max > min ? ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * 100 : 0;
  return { '--slider-progress': `${pct.toFixed(1)}%` } as CSSProperties;
}

export function StepHarga({
  sku,
  referencePriceRp,
  evaluation,
  guardrail,
  suggestedKloter,
  onUpdateSku,
  onOpenKloterRescue,
}: StepHargaProps) {
  const slider = priceSlider(referencePriceRp);
  const pricePos = slider.toPos(sku.hargaJual);
  const meta = evaluation ? statusMeta(evaluation.status) : null;

  return (
    <div className="space-y-10">
      <StepHeader
        title="Mau jual berapa?"
        description="Ketik atau geser. Laba langsung dihitung."
      />

      <div>
        <MoneyInput
          id="harga-jual"
          label="Harga jual per unit"
          size="xl"
          value={sku.hargaJual}
          max={HARGA_JUAL_MAX}
          onChange={(v) => onUpdateSku({ hargaJual: v })}
        />
        <input
          type="range"
          aria-label="Geser harga jual"
          min={0}
          max={PRICE_POS_MAX}
          step={1}
          value={Math.round(pricePos)}
          aria-valuetext={formatRupiah(sku.hargaJual)}
          style={progress(pricePos, 0, PRICE_POS_MAX)}
          onChange={(e) => onUpdateSku({ hargaJual: slider.toPrice(Number(e.target.value)) })}
          className="studio-slider mt-4"
        />
        <div className="font-mono-num flex justify-between text-xs text-ink-muted">
          <span>{formatRupiah(slider.min)}</span>
          <span>{formatRupiah(slider.max)}</span>
        </div>
      </div>

      {evaluation && meta && (
        <p className="text-lg leading-relaxed text-ink">
          Di <span className="font-semibold">{evaluation.shortName}</span>, kamu bawa pulang{' '}
          <span className={`metric text-2xl ${evaluation.labaBersihPerUnit <= 0 ? 'text-danger-fg' : 'text-ink'}`}>
            {formatRupiah(evaluation.labaBersihPerUnit)}
          </span>{' '}
          per unit <span className={`font-mono-num font-semibold ${meta.text}`}>({formatPct(evaluation.marginPct)})</span>.
        </p>
      )}

      <div data-tour="studio-guardrail">
        <GuardrailBanner
          guardrail={guardrail}
          currentPrice={sku.hargaJual}
          suggestedKloter={suggestedKloter}
          onApplySafePrice={(price) => onUpdateSku({ hargaJual: price })}
          onOpenKloterRescue={onOpenKloterRescue}
        />
      </div>

      <div className="border-t border-line pt-8">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="slider-target-margin" className="text-[15px] font-medium text-ink">
            Target margin bersih
          </label>
          <span className="metric text-2xl text-ink">{sku.targetMarginPct}%</span>
        </div>
        <p className="mt-1 text-sm text-ink-muted">Di bawah ini, kamu diberi peringatan.</p>
        <input
          id="slider-target-margin"
          type="range"
          min={5}
          max={50}
          step={1}
          value={sku.targetMarginPct}
          aria-valuetext={`${sku.targetMarginPct} persen`}
          style={progress(sku.targetMarginPct, 5, 50)}
          onChange={(e) => onUpdateSku({ targetMarginPct: Number(e.target.value) })}
          className="studio-slider mt-2"
        />
      </div>
    </div>
  );
}
