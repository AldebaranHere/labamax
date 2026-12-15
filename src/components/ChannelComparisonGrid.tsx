import { CheckCircle2, AlertTriangle, ChevronRight, ShieldAlert } from 'lucide-react';
import { ChannelAvatar } from './ChannelAvatar';
import { RoasFloor } from './RoasFloor';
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
          <h2 className="sec-title">Laba bersih per kanal</h2>
          <p className="mt-0.5 text-[13px] text-ink-muted">
            Ketuk kanal untuk melihat kurva harga terbaiknya.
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
              data-status={ev.status}
              className={`panel relative flex flex-col overflow-hidden p-5 transition-shadow duration-150 ${
                isSelected ? 'shadow-[0_0_0_2px_var(--ink-primary)]' : 'hover:shadow-[0_0_0_1px_var(--hair-strong)]'
              }`}
            >
              {isLoss && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[#DC2626]" />}
              <button
                type="button"
                onClick={() => onSelectChannel(ev.channelId)}
                aria-pressed={isSelected}
                className="-m-2 rounded-[10px] p-2 text-left"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <ChannelAvatar id={ev.channelId} size={36} />
                    <div>
                      <h3 className="text-sm font-semibold text-ink">
                        {ev.channelName}
                      </h3>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        Per pesanan ({ev.bundleQty}× pcs)
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={ev.status} />
                </div>

                <div className="mt-4 flex items-end justify-between gap-3">
                  <div>
                    <span className="block text-xs text-ink-muted">
                      Laba bersih{ev.bundleQty > 1 ? ' / unit' : ''}
                    </span>
                    <span
                      className={`figure mt-1 block text-[2rem] ${
                        isLoss ? 'text-danger-fg' : 'text-ink'
                      }`}
                    >
                      {formatRupiah(ev.labaBersihPerUnit)}
                    </span>
                    {isLoss && (
                      <span className="mt-2 inline-block rounded-[6px] border-2 border-[#DC2626] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-danger-fg">
                        Promo diblokir
                      </span>
                    )}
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

              <details className="disclosure mt-4">
                <summary className="flex min-h-11 items-center justify-between rounded-[12px] px-1 text-[13px] font-medium text-ink-muted hover:text-ink">
                  <span>
                    Rincian potongan{' '}
                    <span className="font-mono-num text-ink">
                      −{formatRupiah(ev.totalPotongan)}
                    </span>
                  </span>
                  <ChevronRight className="chev h-4 w-4" aria-hidden="true" />
                </summary>
                <dl className="ios-group mt-2">
                  <div className="ios-row">
                    <dt className="text-ink-muted">Harga setelah promo</dt>
                    <dd className="font-mono-num text-ink">{formatRupiah(ev.hargaSetelahPromo)}</dd>
                  </div>
                  <div className="ios-row">
                    <dt className="text-ink-muted">HPP efektif ({ev.bundleQty}×)</dt>
                    <dd className="font-mono-num text-ink">−{formatRupiah(ev.effectiveHpp)}</dd>
                  </div>
                  {ev.breakdown.map((item) => (
                    <div
                      key={item.id}
                      className={`ios-row ${item.isSavings ? 'bg-accent-tint text-accent' : ''}`}
                    >
                      <dt className={item.isSavings ? 'font-medium' : 'text-ink-muted'}>{item.label}</dt>
                      <dd className="font-mono-num shrink-0">
                        {item.amountRp < 0
                          ? `+${formatRupiah(Math.abs(item.amountRp))}`
                          : `−${formatRupiah(item.amountRp)}`}
                      </dd>
                    </div>
                  ))}
                  <div className="ios-row font-semibold text-ink">
                    <dt>Total potongan kanal</dt>
                    <dd className="font-mono-num">−{formatRupiah(ev.totalPotongan)}</dd>
                  </div>
                </dl>
              </details>

              <RoasFloor roas={ev.roasFloor} maxAdSpendRp={ev.maxAdSpendRp} warning={ev.roasWarning} />

              <div className="mt-auto pt-2">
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
                    className="btn btn-outline btn-sm"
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
