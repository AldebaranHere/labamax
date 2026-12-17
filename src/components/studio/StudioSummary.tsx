import { BadgePercent, Package, Percent, ReceiptText, Tag, Truck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { formatRupiah } from '../../lib/core/channel-fees';
import type { ChannelEvaluation, ChannelId, SkuInput } from '../../lib/core/types';
import { formatPct, statusMeta } from '../../lib/ui/status';
import { AnimatedNumber } from '../AnimatedNumber';
import { ProfitBar, ProfitLegend } from '../ProfitBar';

interface StudioSummaryProps {
  sku: SkuInput;
  evaluations: ChannelEvaluation[];
  evaluation?: ChannelEvaluation;
  onSelectChannel: (id: ChannelId) => void;
}

const DOT: Record<string, string> = {
  AMAN: 'bg-profit',
  MARGIN_TIPIS: 'bg-caution',
  RUGI_KRITIS: 'bg-loss',
};

function feeIcon(id: string): LucideIcon {
  if (id.includes('ongkir')) return Truck;
  if (id.includes('pph')) return ReceiptText;
  if (id.includes('sapa')) return BadgePercent;
  return Percent;
}

const rp = (n: number) => formatRupiah(n);

/**
 * Live result, banking-app style: channel tabs with their figure, one big
 * number on a dark header, and a white sheet listing where the money goes.
 */
export function StudioSummary({ sku, evaluations, evaluation, onSelectChannel }: StudioSummaryProps) {
  if (!evaluation) return null;
  const meta = statusMeta(evaluation.status);
  const isLoss = evaluation.labaBersihPerUnit <= 0;
  const diskon = evaluation.hargaKotorOrder - evaluation.hargaSetelahPromo;
  const perOrder = evaluation.bundleQty > 1 ? `per pesanan (${evaluation.bundleQty} pcs)` : 'per pesanan';

  return (
    <aside aria-label="Ringkasan langsung">
      <div className="surface-ocean grain overflow-hidden rounded-[28px] px-6 pb-16 pt-4">
        <div role="tablist" aria-label="Kanal" className="-mx-2 flex gap-1 overflow-x-auto [scrollbar-width:none]">
          {evaluations.map((ev) => {
            const active = ev.channelId === evaluation.channelId;
            return (
              <button
                key={ev.channelId}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectChannel(ev.channelId)}
                className={`relative min-h-14 shrink-0 px-2 pb-2 pt-2 text-left transition-colors ${
                  active ? 'text-white' : 'text-white/50 hover:text-white/80'
                }`}
              >
                <span className="block text-[11px]">{ev.shortName}</span>
                <span className="font-mono-num mt-0.5 block text-[13px] font-semibold">{rp(ev.labaBersihPerUnit)}</span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-2 bottom-0 h-0.5 rounded-full transition-colors ${active ? 'bg-ice' : 'bg-transparent'}`}
                />
              </button>
            );
          })}
        </div>

        <p className="mono mt-6 text-white/60">laba bersih / unit</p>
        <p aria-live="polite" className={`metric mt-2 text-[2.75rem] ${isLoss ? 'text-loss-on-dark' : 'text-white'}`}>
          <AnimatedNumber value={evaluation.labaBersihPerUnit} format={rp} />
        </p>
        <div className="mt-4 flex items-center gap-3 text-sm">
          <span className="badge badge-on-dark">
            <span className={`h-1.5 w-1.5 rounded-full ${DOT[evaluation.status]}`} aria-hidden="true" />
            {meta.long}
          </span>
          <span className="font-mono-num text-white/70">
            {formatPct(evaluation.marginPct)} <span className="text-white/45">/ {sku.targetMarginPct}%</span>
          </span>
        </div>
      </div>

      {/* White sheet overlapping the header */}
      <div className="relative -mt-10 rounded-[24px] border border-line bg-surface p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold text-ink">Ke mana {rp(evaluation.hargaKotorOrder)} pergi</p>
          <p className="mono text-ink-muted">{perOrder}</p>
        </div>
        <div className="mt-3">
          <ProfitBar
            grossRp={evaluation.hargaKotorOrder}
            hppRp={evaluation.effectiveHpp}
            promoRp={diskon}
            feesRp={evaluation.totalPotongan}
            labaRp={evaluation.labaBersih}
          />
        </div>
        <ProfitLegend className="mt-2.5" />

        <ul className="mt-4">
          <Row icon={Package} label="Modal" sub="bahan, kemasan, ongkos" amount={-evaluation.effectiveHpp} />
          {diskon > 0 && <Row icon={Tag} label="Promo & voucher" sub={`diskon ${sku.diskonPromoPct}%`} amount={-diskon} />}
          {evaluation.breakdown.map((item) => (
            <Row
              key={item.id}
              icon={feeIcon(item.id)}
              label={item.label}
              sub={evaluation.shortName}
              amount={-item.amountRp}
              positive={item.isSavings}
            />
          ))}
        </ul>
      </div>
    </aside>
  );
}

function Row({
  icon: Icon,
  label,
  sub,
  amount,
  positive,
}: {
  icon: LucideIcon;
  label: string;
  sub: string;
  amount: number;
  positive?: boolean;
}) {
  return (
    <li className="flex items-center gap-3 border-t border-line py-3 first:border-t-0">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-subtle text-ink-muted" aria-hidden="true">
        <Icon className="h-4 w-4" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-ink">{label}</span>
        <span className="block truncate text-xs text-ink-muted">{sub}</span>
      </span>
      <span className={`font-mono-num shrink-0 text-sm font-semibold ${positive ? 'text-safe-fg' : 'text-ink'}`}>
        {amount >= 0 ? '+' : '−'}
        {rp(Math.abs(amount))}
      </span>
    </li>
  );
}

/** Mobile: slim sticky strip with the single key number. */
export function StudioSummaryStrip({ evaluation }: { evaluation?: ChannelEvaluation }) {
  if (!evaluation) return null;
  const isLoss = evaluation.labaBersihPerUnit <= 0;
  return (
    <div aria-live="polite" className="surface-ocean flex items-center justify-between gap-3 rounded-full py-2.5 pl-5 pr-4">
      <span className="mono text-white/70">laba/unit · {evaluation.shortName.toLowerCase()}</span>
      <span className="flex items-center gap-2">
        <span className={`metric text-lg ${isLoss ? 'text-loss-on-dark' : 'text-white'}`}>
          <AnimatedNumber value={evaluation.labaBersihPerUnit} format={rp} />
        </span>
        <span className="font-mono-num text-xs text-white/70">{formatPct(evaluation.marginPct)}</span>
      </span>
    </div>
  );
}
