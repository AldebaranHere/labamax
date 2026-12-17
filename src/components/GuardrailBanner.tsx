import { AlertTriangle, CheckCircle2, PackagePlus, ShieldAlert } from 'lucide-react';
import { formatRupiah } from '../lib/core/channel-fees';
import type { GuardrailSummary, KloterBatch } from '../lib/core/types';

interface GuardrailBannerProps {
  guardrail: GuardrailSummary;
  currentPrice: number;
  suggestedKloter?: KloterBatch | null;
  onApplySafePrice: (safePrice: number) => void;
  onOpenKloterRescue?: (kloterId: string) => void;
}

/** Fail-closed margin guardrail: calm wash, one clear fix, one alternative. */
export function GuardrailBanner({
  guardrail,
  currentPrice,
  suggestedKloter,
  onApplySafePrice,
  onOpenKloterRescue,
}: GuardrailBannerProps) {
  const { overallStatus, headline, recommendedSafePrice, savingsPer100Units, worstChannelName } = guardrail;
  const where = worstChannelName.split(' /')[0];
  const isDanger = overallStatus === 'RUGI_KRITIS';
  const isWarn = overallStatus === 'MARGIN_TIPIS';

  if (!isDanger && !isWarn) {
    return (
      <div role="status" aria-live="polite" className="guardrail-in flex items-start gap-3 text-sm text-safe-fg">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <p>{headline}</p>
      </div>
    );
  }

  const showApply = recommendedSafePrice > currentPrice;
  const kloterHemat = suggestedKloter
    ? Math.max(0, suggestedKloter.hargaEceranUnit - suggestedKloter.hargaGrosirUnit)
    : 0;
  const Icon = isDanger ? ShieldAlert : AlertTriangle;

  return (
    <section
      role="status"
      aria-live="polite"
      className={`guardrail-in rounded-2xl p-5 ${isDanger ? 'bg-danger-bg' : 'bg-warn-bg'}`}
    >
      <div className="flex items-start gap-3">
        <Icon
          className={`mt-0.5 h-5 w-5 shrink-0 ${isDanger ? 'text-danger-fg' : 'text-warn-fg'}`}
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className={`text-[15px] font-semibold ${isDanger ? 'text-danger-fg' : 'text-warn-fg'}`}>
            {isDanger ? `Rugi di ${where}` : `Margin tipis di ${where}`}
          </p>
          {savingsPer100Units > 0 && (
            <p className="mt-1 text-sm text-ink-muted">
              {isDanger ? 'Rugi' : 'Laba yang hilang'} per 100 unit:{' '}
              <span className="font-mono-num font-semibold text-ink">{formatRupiah(savingsPer100Units)}</span>
            </p>
          )}
        </div>
      </div>

      {(showApply || (suggestedKloter && onOpenKloterRescue)) && (
        <div className="mt-4 flex flex-wrap gap-2 sm:pl-8">
          {showApply && (
            <button type="button" onClick={() => onApplySafePrice(recommendedSafePrice)} className="btn btn-dark magnetic">
              Pakai harga aman <span className="font-mono-num">{formatRupiah(recommendedSafePrice)}</span>
            </button>
          )}
          {suggestedKloter && onOpenKloterRescue && (
            <button
              type="button"
              onClick={() => onOpenKloterRescue(suggestedKloter.id)}
              className="btn btn-secondary"
            >
              <PackagePlus className="h-4 w-4 text-electric" strokeWidth={1.75} aria-hidden="true" />
              {kloterHemat > 0 ? (
                <>
                  Potong modal <span className="font-mono-num">−{formatRupiah(kloterHemat)}</span>
                </>
              ) : (
                'Turunkan modal via Patungan'
              )}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
