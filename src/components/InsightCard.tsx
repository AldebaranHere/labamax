import { formatRupiah } from '../lib/core/channel-fees';
import type { ChannelEvaluation, ChannelId, SkuInput } from '../lib/core/types';
import { ChannelAvatar } from './ChannelAvatar';

interface InsightCardProps {
  evaluations: ChannelEvaluation[];
  sku: SkuInput;
  selectedChannelId: ChannelId;
  onSelectChannel: (id: ChannelId) => void;
}

/**
 * Value-first summary: answers "where should I sell?" in one sentence,
 * then ranks every channel. Pure presentation over core evaluations.
 */
export function InsightCard({
  evaluations,
  sku,
  selectedChannelId,
  onSelectChannel,
}: InsightCardProps) {
  if (evaluations.length === 0) return null;
  const ranked = [...evaluations].sort(
    (a, b) => b.labaBersihPerUnit - a.labaBersihPerUnit
  );
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const maxAbs = Math.max(...ranked.map((e) => Math.abs(e.labaBersihPerUnit)), 1);

  const sub =
    worst.labaBersih <= 0
      ? `Hati-hati di ${worst.shortName}: dengan promo ${sku.diskonPromoPct}%, kamu rugi ${formatRupiah(
          Math.abs(worst.labaBersihPerUnit)
        )} per unit.`
      : worst.status === 'MARGIN_TIPIS'
        ? `${worst.shortName} masih untung, tapi marginnya ${worst.marginPct.toFixed(1)}%, di bawah target ${sku.targetMarginPct}%.`
        : `Semua kanal aman di atas target margin ${sku.targetMarginPct}%.`;

  return (
    <section aria-label="Jawaban singkat" className="card overflow-hidden">
      <div className="flex items-start gap-4 bg-[linear-gradient(135deg,#ECFDF5_0%,#FFFFFF_60%)] p-5 sm:p-6">
        <ChannelAvatar id={best.channelId} size={48} />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-accent">Jawaban singkat</p>
          <p className="heading mt-1 text-lg leading-snug text-ink sm:text-xl">
            Paling untung jual di {best.shortName}:{' '}
            <span className="font-mono-num text-accent">
              {formatRupiah(best.labaBersihPerUnit)}
            </span>{' '}
            per unit.
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{sub}</p>
        </div>
      </div>

      <ol className="border-t border-line">
        {ranked.map((ev, i) => {
          const loss = ev.labaBersihPerUnit <= 0;
          const pct = (Math.abs(ev.labaBersihPerUnit) / maxAbs) * 100;
          const active = ev.channelId === selectedChannelId;
          return (
            <li key={ev.channelId}>
              <button
                type="button"
                onClick={() => onSelectChannel(ev.channelId)}
                aria-pressed={active}
                className={`grid w-full grid-cols-[20px_32px_1fr_auto] items-center gap-3 px-5 py-3 text-left transition-colors sm:px-6 ${
                  active ? 'bg-accent-tint/60' : 'hover:bg-subtle/60'
                }`}
              >
                <span className="font-mono-num text-xs font-semibold text-ink-muted">{i + 1}</span>
                <ChannelAvatar id={ev.channelId} size={32} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink">
                    {ev.channelName}
                  </span>
                  <span className="mt-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                    <span
                      className="bar-seg block h-full rounded-full"
                      style={{
                        width: `${Math.max(3, pct)}%`,
                        backgroundColor: loss ? 'var(--bar-fee)' : 'var(--accent)',
                        transition: 'width 420ms var(--ease-out), background-color 200ms',
                      }}
                    />
                  </span>
                </span>
                <span className="text-right">
                  <span
                    className={`font-mono-num block text-sm font-semibold ${
                      loss ? 'text-danger-fg' : 'text-ink'
                    }`}
                  >
                    {formatRupiah(ev.labaBersihPerUnit)}
                  </span>
                  <span
                    className={`font-mono-num block text-xs ${
                      loss
                        ? 'text-danger-fg'
                        : ev.status === 'MARGIN_TIPIS'
                          ? 'text-warn-fg'
                          : 'text-safe-fg'
                    }`}
                  >
                    {ev.marginPct.toFixed(1)}%
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
