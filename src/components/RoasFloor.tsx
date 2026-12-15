import { formatRupiah } from '../lib/core/channel-fees';

/**
 * ROAS Floor gauge: the minimum return on ad spend this order needs before
 * ads stop losing money (from the core: hargaSetelahPromo / labaBersih).
 * Scale 0–30×. The red zone starts at 12×, the core's own warning threshold;
 * the green zone (≤4×) is a visual guide only.
 */
export function RoasFloor({ roas, maxAdSpendRp, warning }: { roas: number | null; maxAdSpendRp: number; warning: boolean }) {
  const blocked = roas === null;
  const pinPct = blocked ? 100 : Math.min(100, (roas / 30) * 100);
  const tone = blocked || warning ? 'text-danger-fg' : roas > 4 ? 'text-warn-fg' : 'text-safe-fg';
  const verdict = blocked ? 'Jangan beriklan' : warning ? 'Berisiko boncos' : roas > 4 ? 'Berat' : 'Wajar';

  return (
    <div className="mt-4 border-t border-[var(--hair)] pt-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="label-xs">ROAS floor</span>
        <span className={`text-xs font-semibold ${tone}`}>{verdict}</span>
      </div>
      <div className="mt-1.5 flex items-baseline justify-between gap-3">
        <span className={`figure text-[1.6rem] ${blocked ? 'text-danger-fg' : 'text-ink'}`}>
          {blocked ? '∞' : `${roas.toString().replace('.', ',')}×`}
        </span>
        <span className="text-xs text-ink-muted">
          maks iklan <span className="font-mono-num font-semibold text-ink">{formatRupiah(maxAdSpendRp)}</span>/pesanan
        </span>
      </div>
      <div className="gauge mt-3" role="img" aria-label={blocked ? 'ROAS tidak terhingga: tidak layak iklan' : `ROAS minimum ${roas} kali`}>
        <span className="gauge-pin" style={{ left: `${pinPct}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] tabular-nums text-ink-muted">
        <span>0×</span>
        <span className="-ml-6">4×</span>
        <span className="-ml-10">12×</span>
        <span>30×+</span>
      </div>
    </div>
  );
}
