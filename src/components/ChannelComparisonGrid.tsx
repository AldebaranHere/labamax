import { ChevronRight } from 'lucide-react';
import { ChannelAvatar } from './ChannelAvatar';
import { formatRupiah } from '../lib/core/channel-fees';
import type { ChannelEvaluation, ChannelId } from '../lib/core/types';
import { formatPct, statusMeta } from '../lib/ui/status';
import { ProfitBar, ProfitLegend } from './ProfitBar';

interface ChannelComparisonGridProps {
  evaluations: ChannelEvaluation[];
  selectedChannelId: ChannelId;
  onSelectChannel: (channelId: ChannelId) => void;
  onApplyChannelSafePrice: (safePrice: number) => void;
}

/** Ranked list of channels: one number per row, details on demand. */
export function ChannelComparisonGrid({
  evaluations,
  selectedChannelId,
  onSelectChannel,
  onApplyChannelSafePrice,
}: ChannelComparisonGridProps) {
  const ranked = [...evaluations].sort((a, b) => b.labaBersihPerUnit - a.labaBersihPerUnit);

  return (
    <section aria-label="Perbandingan laba bersih per kanal">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="heading text-xl text-ink">Perbandingan kanal</h2>
          <p className="mt-1 text-sm text-ink-muted">Urut dari laba tertinggi.</p>
        </div>
        <ProfitLegend />
      </div>

      <ul className="mt-5 divide-y divide-line border-y border-line">
        {ranked.map((ev) => {
          const isSelected = ev.channelId === selectedChannelId;
          const meta = statusMeta(ev.status);
          const isLoss = ev.labaBersihPerUnit <= 0;

          return (
            <li
              key={ev.channelId}
              className={`group -mx-3 rounded-2xl px-3 py-5 transition-colors duration-200 sm:-mx-4 sm:px-4 ${isSelected ? 'bg-frost/70' : 'hover:bg-white/70'}`}
            >
              <button
                type="button"
                onClick={() => onSelectChannel(ev.channelId)}
                aria-pressed={isSelected}
                className="w-full rounded-xl text-left"
              >                <div className="flex items-center gap-4">
                  <span className="transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-110">
                    <ChannelAvatar id={ev.channelId} size={40} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2">
                      <span className="truncate text-[15px] font-semibold text-ink">{ev.channelName}</span>
                      {isSelected && <span className="badge badge-neutral hidden sm:inline-flex">Utama</span>}
                    </p>
                    <p className="mt-0.5 text-sm text-ink-muted">
                      Harga aman min <span className="font-mono-num text-ink">{formatRupiah(ev.hargaAmanMinimum)}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`metric text-xl sm:text-2xl ${isLoss ? 'text-danger-fg' : 'text-ink'}`}>
                      {formatRupiah(ev.labaBersihPerUnit)}
                    </p>
                    <p className={`font-mono-num mt-1 text-sm font-medium ${meta.text}`}>
                      {formatPct(ev.marginPct)} · {meta.label}
                    </p>
                  </div>
                </div>
                <div className="mt-4 sm:pl-14">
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

              <details className="disclosure mt-2 sm:pl-14">
                <summary className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink">
                  Rincian potongan
                  <ChevronRight className="chev h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </summary>
                <dl className="mt-1 max-w-lg">
                  <div className="kv">
                    <dt>Harga setelah promo</dt>
                    <dd>{formatRupiah(ev.hargaSetelahPromo)}</dd>
                  </div>
                  <div className="kv">
                    <dt>Modal ({ev.bundleQty}×)</dt>
                    <dd>−{formatRupiah(ev.effectiveHpp)}</dd>
                  </div>
                  {ev.breakdown.map((item) => (
                    <div key={item.id} className="kv">
                      <dt>{item.label}</dt>
                      <dd className={item.isSavings ? '!text-safe-fg' : ''}>
                        {item.amountRp < 0
                          ? `+${formatRupiah(Math.abs(item.amountRp))}`
                          : `−${formatRupiah(item.amountRp)}`}
                      </dd>
                    </div>
                  ))}
                  <div className="kv">
                    <dt>Batas biaya iklan</dt>
                    <dd>
                      {ev.roasFloor === null
                        ? 'Tidak layak iklan'
                        : `${formatRupiah(ev.maxAdSpendRp)} · ROAS ${ev.roasFloor}×`}
                    </dd>
                  </div>
                </dl>
                {ev.status !== 'AMAN' && (
                  <button
                    type="button"
                    onClick={() => onApplyChannelSafePrice(ev.hargaAmanMinimum)}
                    className="btn btn-secondary btn-sm mt-3"
                  >
                    Pakai <span className="font-mono-num">{formatRupiah(ev.hargaAmanMinimum)}</span>
                  </button>
                )}
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
