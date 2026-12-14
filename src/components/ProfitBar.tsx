import { formatRupiah } from '../lib/core/channel-fees';

interface ProfitBarProps {
  /** Gross order value before promo (100% of the bar). */
  grossRp: number;
  hppRp: number;
  promoRp: number;
  feesRp: number;
  labaRp: number;
  size?: 'sm' | 'md';
  showLegend?: boolean;
}

const SEGMENTS = [
  { key: 'hpp', label: 'HPP', color: 'var(--bar-hpp)' },
  { key: 'promo', label: 'Promo', color: 'var(--bar-promo)' },
  { key: 'fees', label: 'Potongan kanal', color: 'var(--bar-fee)' },
  { key: 'laba', label: 'Laba bersih', color: 'var(--accent)' },
] as const;

/**
 * "Where does each Rupiah go" bar. Pure presentation: every value comes
 * from the core evaluation. Widths use flex-grow so CSS transitions stay
 * interruptible while a slider is dragged.
 */
export function ProfitBar({
  grossRp,
  hppRp,
  promoRp,
  feesRp,
  labaRp,
  size = 'md',
  showLegend = false,
}: ProfitBarProps) {
  const values = {
    hpp: Math.max(0, hppRp),
    promo: Math.max(0, promoRp),
    fees: Math.max(0, feesRp),
    laba: Math.max(0, labaRp),
  };
  const isLoss = labaRp < 0;
  // When the order loses money, costs exceed the gross value: scale to costs.
  const total = Math.max(
    grossRp,
    values.hpp + values.promo + values.fees + values.laba,
    1
  );

  const label = `Komposisi ${formatRupiah(grossRp)}: HPP ${formatRupiah(
    values.hpp
  )}, promo ${formatRupiah(values.promo)}, potongan kanal ${formatRupiah(
    values.fees
  )}, laba bersih ${formatRupiah(labaRp)}.`;

  return (
    <div>
      <div
        role="img"
        aria-label={label}
        className={`relative flex w-full gap-[2px] overflow-hidden rounded-full ${
          size === 'sm' ? 'h-2' : 'h-3'
        } ${isLoss ? 'ring-2 ring-[#E11D48]/30 ring-offset-1' : ''}`}
      >
        {SEGMENTS.map((seg) => (
          <span
            key={seg.key}
            className="bar-seg block h-full min-w-0 first:rounded-l-full last:rounded-r-full"
            style={{
              flexGrow: values[seg.key] / total,
              flexBasis: 0,
              backgroundColor: seg.color,
            }}
          />
        ))}
      </div>

      {showLegend && <ProfitLegend className="mt-2.5" />}
    </div>
  );
}

export function ProfitLegend({ className = '' }: { className?: string }) {
  return (
    <ul
      className={`flex flex-wrap gap-x-3.5 gap-y-1 text-xs font-medium text-ink-muted ${className}`}
    >
      {SEGMENTS.map((seg) => (
        <li key={seg.key} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: seg.color }}
          />
          {seg.label}
        </li>
      ))}
    </ul>
  );
}
