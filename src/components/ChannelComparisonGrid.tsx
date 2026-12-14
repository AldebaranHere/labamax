import { CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';
import { formatRupiah } from '../lib/core/channel-fees';
import type { ChannelEvaluation, ChannelId } from '../lib/core/types';

interface ChannelComparisonGridProps {
  evaluations: ChannelEvaluation[];
  selectedChannelId: ChannelId;
  onSelectChannel: (channelId: ChannelId) => void;
  onApplyChannelSafePrice: (safePrice: number) => void;
}

function StatusBadge({ status }: { status: ChannelEvaluation['status'] }) {
  if (status === 'RUGI_KRITIS') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-danger-bg px-2 py-0.5 text-xs font-semibold text-danger-fg">
        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
        Rugi
      </span>
    );
  }
  if (status === 'MARGIN_TIPIS') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-warn-bg px-2 py-0.5 text-xs font-semibold text-warn-fg">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        Tipis
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded bg-safe-bg px-2 py-0.5 text-xs font-semibold text-safe-fg">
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
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-ink">
          Perbandingan Margin &amp; Potongan Kanal
        </h2>
        <p className="text-xs text-ink-muted">
          Klik kanal untuk melihat kurva harga optimalnya di bawah.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {evaluations.map((ev) => {
          const isSelected = ev.channelId === selectedChannelId;
          const isLoss = ev.labaBersih <= 0;

          return (
            <article
              key={ev.channelId}
              className={`flex flex-col rounded-lg border bg-surface p-4 transition-colors ${
                isSelected
                  ? 'border-accent ring-1 ring-accent/20'
                  : 'border-line hover:border-line-strong'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectChannel(ev.channelId)}
                  className="text-left focus-visible:outline-2"
                >
                  <h3 className="text-sm font-bold text-ink">
                    {ev.channelName}
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {ev.bundleQty > 1
                      ? `Per pesanan (${ev.bundleQty}× pcs)`
                      : 'Per pesanan (1 pcs)'}
                  </p>
                </button>
                <StatusBadge status={ev.status} />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 rounded-md bg-subtle p-3">
                <div>
                  <span className="block text-xs text-ink-muted">
                    Laba Bersih {ev.bundleQty > 1 ? '/ Unit' : ''}
                  </span>
                  <span
                    className={`font-mono-num mt-0.5 block text-lg font-bold ${
                      isLoss ? 'text-danger-fg' : 'text-ink'
                    }`}
                  >
                    {formatRupiah(ev.labaBersihPerUnit)}
                  </span>
                </div>

                <div className="text-right">
                  <span className="block text-xs text-ink-muted">
                    Margin Bersih
                  </span>
                  <span
                    className={`font-mono-num mt-0.5 block text-lg font-bold ${
                      isLoss
                        ? 'text-danger-fg'
                        : ev.status === 'MARGIN_TIPIS'
                          ? 'text-warn-fg'
                          : 'text-safe-fg'
                    }`}
                  >
                    {ev.marginPct.toFixed(1)}%
                  </span>
                </div>
              </div>

              <dl className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2 text-ink-muted">
                  <dt>Harga setelah promo</dt>
                  <dd className="font-mono-num font-medium text-ink">
                    {formatRupiah(ev.hargaSetelahPromo)}
                  </dd>
                </div>

                <div className="flex justify-between gap-2 text-ink-muted">
                  <dt>HPP efektif ({ev.bundleQty}×)</dt>
                  <dd className="font-mono-num text-ink">
                    -{formatRupiah(ev.effectiveHpp)}
                  </dd>
                </div>

                <div className="my-1.5 border-t border-dashed border-line" />

                {ev.breakdown.map((item) => (
                  <div
                    key={item.id}
                    className={`flex justify-between gap-2 ${
                      item.isSavings
                        ? 'rounded bg-accent-tint px-1.5 py-0.5 font-semibold text-accent'
                        : 'text-ink-muted'
                    }`}
                  >
                    <dt>{item.label}</dt>
                    <dd className="font-mono-num shrink-0">
                      {item.amountRp < 0
                        ? `+${formatRupiah(Math.abs(item.amountRp))}`
                        : `-${formatRupiah(item.amountRp)}`}
                    </dd>
                  </div>
                ))}

                <div className="flex justify-between gap-2 border-t border-line pt-1.5 font-semibold text-ink">
                  <dt>Total potongan kanal</dt>
                  <dd className="font-mono-num">
                    -{formatRupiah(ev.totalPotongan)}
                  </dd>
                </div>
              </dl>

              <div className="mt-auto pt-3">
                <div className="flex items-center justify-between gap-2 border-t border-line pt-2.5 text-xs">
                  <span className="text-ink-muted">
                    Harga aman min:{' '}
                    <strong className="font-mono-num text-ink">
                      {formatRupiah(ev.hargaAmanMinimum)}
                    </strong>
                  </span>

                  {ev.status !== 'AMAN' && (
                    <button
                      type="button"
                      onClick={() =>
                        onApplyChannelSafePrice(ev.hargaAmanMinimum)
                      }
                      className="min-h-11 rounded border border-line-strong px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:min-h-9"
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
