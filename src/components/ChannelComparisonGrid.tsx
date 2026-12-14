import { CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';
import { formatRupiah } from '../lib/core/channel-fees';
import type { ChannelEvaluation, ChannelId } from '../lib/core/types';
import { ProfitBar, ProfitLegend } from './ProfitBar';

interface ChannelComparisonGridProps {
  evaluations: ChannelEvaluation[];
  selectedChannelId: ChannelId;
  onSelectChannel: (channelId: ChannelId) => void;
  onApplyChannelSafePrice: (safePrice: number) => void;
}

function StatusBadge({ status }: { status: ChannelEvaluation['status'] }) {
  if (status === 'RUGI_KRITIS') {
    return (
      <span className="badge badge-danger">
        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
        Rugi
      </span>
    );
  }
  if (status === 'MARGIN_TIPIS') {
    return (
      <span className="badge badge-warn">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        Tipis
      </span>
    );
  }
  return (
    <span className="badge badge-safe">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      Aman
    </span>
  );
}

export function ChannelComparisonGrid({
  evaluations,
  selectedChannelId,
  onSelectChannel,
  onApplyChannelSafePrice,
}: ChannelComparisonGridProps) {
  return (
    <section aria-label="Perbandingan margin bersih per kanal">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div>
          <h2 className="heading text-base text-ink">Laba bersih per kanal</h2>
          <p className="mt-0.5 text-[13px] text-ink-muted">
            Pilih kanal untuk melihat kurva harga optimalnya.
          </p>
        </div>
        <ProfitLegend />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {evaluations.map((ev) => {
          const isSelected = ev.channelId === selectedChannelId;
          const isLoss = ev.labaBersih <= 0;
          const marginTone = isLoss
            ? 'text-danger-fg'
            : ev.status === 'MARGIN_TIPIS'
              ? 'text-warn-fg'
              : 'text-safe-fg';

          return (
            <article
              key={ev.channelId}
              className={`card flex flex-col p-5 transition-shadow duration-150 ${
                isSelected
                  ? 'shadow-[0_0_0_2px_var(--accent),var(--shadow-card)]'
                  : 'hover:shadow-[0_0_0_1px_var(--border-strong),var(--shadow-card)]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectChannel(ev.channelId)}
                aria-pressed={isSelected}
                className="-m-2 rounded-[10px] p-2 text-left"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">
                      {ev.channelName}
                    </h3>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Per pesanan ({ev.bundleQty}× pcs)
                    </p>
                  </div>
                  <StatusBadge status={ev.status} />
                </div>

                <div className="mt-4 flex items-end justify-between gap-3">
                  <div>
                    <span className="block text-xs text-ink-muted">
                      Laba bersih{ev.bundleQty > 1 ? ' / unit' : ''}
                    </span>
                    <span
                      className={`font-mono-num mt-0.5 block text-[1.75rem] font-semibold leading-none tracking-tight ${
                        isLoss ? 'text-danger-fg' : 'text-ink'
                      }`}
                    >
                      {formatRupiah(ev.labaBersihPerUnit)}
                    </span>
                  </div>
                  <span
                    className={`font-mono-num text-lg font-semibold leading-none ${marginTone}`}
                  >
                    {ev.marginPct.toFixed(1)}%
                  </span>
                </div>

                <div className="mt-4">
                  <ProfitBar
                    grossRp={ev.hargaKotorOrder}
                    hppRp={ev.effectiveHpp}
                    promoRp={ev.hargaKotorOrder - ev.hargaSetelahPromo}
                    feesRp={ev.totalPotongan}
                    labaRp={ev.labaBersih}
                    size="sm"
                  />
                </div>
              </button>

              <dl className="mt-4 space-y-1.5 text-[13px]">
                <div className="flex justify-between gap-2 text-ink-muted">
                  <dt>Harga setelah promo</dt>
                  <dd className="font-mono-num text-ink">
                    {formatRupiah(ev.hargaSetelahPromo)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 text-ink-muted">
                  <dt>HPP efektif ({ev.bundleQty}×)</dt>
                  <dd className="font-mono-num text-ink">
                    −{formatRupiah(ev.effectiveHpp)}
                  </dd>
                </div>

                <div className="!my-2.5 border-t border-dashed border-line" />

                {ev.breakdown.map((item) => (
                  <div
                    key={item.id}
                    className={`flex justify-between gap-2 ${
                      item.isSavings
                        ? '-mx-2 rounded-md bg-accent-tint px-2 py-0.5 font-medium text-accent'
                        : 'text-ink-muted'
                    }`}
                  >
                    <dt>{item.label}</dt>
                    <dd className="font-mono-num shrink-0">
                      {item.amountRp < 0
                        ? `+${formatRupiah(Math.abs(item.amountRp))}`
                        : `−${formatRupiah(item.amountRp)}`}
                    </dd>
                  </div>
                ))}

                <div className="flex justify-between gap-2 border-t border-line pt-2 font-semibold text-ink">
                  <dt>Total potongan kanal</dt>
                  <dd className="font-mono-num">−{formatRupiah(ev.totalPotongan)}</dd>
                </div>
              </dl>

              <div className="mt-auto pt-4">
              <div className="flex min-h-11 items-center justify-between gap-2 border-t border-line pt-3 text-[13px]">
                <span className="text-ink-muted">
                  Harga aman min{' '}
                  <strong className="font-mono-num font-semibold text-ink">
                    {formatRupiah(ev.hargaAmanMinimum)}
                  </strong>
                </span>

                {ev.status !== 'AMAN' && (
                  <button
                    type="button"
                    onClick={() => onApplyChannelSafePrice(ev.hargaAmanMinimum)}
                    className="btn btn-secondary btn-sm"
                  >
                    Pakai harga ini
                  </button>
                )}
              </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
