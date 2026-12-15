import {
  AlertTriangle,
  CheckCircle2,
  PackagePlus,
  ShieldAlert,
} from 'lucide-react';
import { formatRupiah } from '../lib/core/channel-fees';
import type { GuardrailSummary, KloterBatch } from '../lib/core/types';

interface GuardrailBannerProps {
  guardrail: GuardrailSummary;
  currentPrice: number;
  suggestedKloter?: KloterBatch | null;
  onApplySafePrice: (safePrice: number) => void;
  onOpenKloterRescue?: (kloterId: string) => void;
}

export function GuardrailBanner({
  guardrail,
  currentPrice,
  suggestedKloter,
  onApplySafePrice,
  onOpenKloterRescue,
}: GuardrailBannerProps) {
  const { overallStatus, headline, recommendedSafePrice, savingsPer100Units } =
    guardrail;

  const isDanger = overallStatus === 'RUGI_KRITIS';
  const isWarn = overallStatus === 'MARGIN_TIPIS';
  const showApplyButton =
    overallStatus !== 'AMAN' && recommendedSafePrice > currentPrice;
  const showKloterRescue =
    overallStatus !== 'AMAN' && Boolean(suggestedKloter && onOpenKloterRescue);

  const containerStyle = isDanger
    ? 'border-[#FCA5A5] bg-danger-bg text-danger-fg'
    : isWarn
      ? 'border-[#FCD34D] bg-warn-bg text-warn-fg'
      : 'border-[#86EFAC] bg-safe-bg text-safe-fg';

  const statusLabel = isDanger
    ? 'Rugi Kritis'
    : isWarn
      ? 'Margin Tipis'
      : 'Margin Aman';

  const kloterHematPerUnit = suggestedKloter
    ? Math.max(
        0,
        suggestedKloter.hargaEceranUnit - suggestedKloter.hargaGrosirUnit
      )
    : 0;

  return (
    <section
      role="status"
      aria-live="polite"
      className={`rounded-xl border px-4 py-3.5 ${containerStyle}`}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 shrink-0" aria-hidden="true">
            {isDanger ? (
              <ShieldAlert className="h-5 w-5" />
            ) : isWarn ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <CheckCircle2 className="h-5 w-5" />
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded bg-white/80 px-2 py-0.5 text-xs font-bold">
                {statusLabel}
              </span>
              <p className="text-sm font-semibold leading-snug">{headline}</p>
            </div>

            {overallStatus !== 'AMAN' && savingsPer100Units > 0 && (
              <p className="mt-1 text-xs opacity-90">
                {isDanger
                  ? 'Potensi rugi yang dicegah per 100 unit: '
                  : 'Potensi tambahan laba per 100 unit: '}
                <strong className="font-mono-num">
                  {formatRupiah(savingsPer100Units)}
                </strong>
                . Harga aman untuk seluruh kanal aktif:{' '}
                <strong className="font-mono-num">
                  {formatRupiah(recommendedSafePrice)}
                </strong>
                {suggestedKloter && kloterHematPerUnit > 0 ? (
                  <>
                    {' '}
                    — atau potong modal{' '}
                    <strong className="font-mono-num">
                      -{formatRupiah(kloterHematPerUnit)}/unit
                    </strong>{' '}
                    lewat Kloter {suggestedKloter.kecamatan}.
                  </>
                ) : (
                  '.'
                )}
              </p>
            )}
          </div>
        </div>

        {(showApplyButton || showKloterRescue) && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {showKloterRescue && suggestedKloter && onOpenKloterRescue && (
              <button
                type="button"
                onClick={() => onOpenKloterRescue(suggestedKloter.id)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-current/35 bg-white/85 px-3.5 py-2 text-xs font-bold text-ink transition-colors hover:bg-white active:scale-[0.96]"
              >
                <PackagePlus className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>Turunkan HPP via Patungan Grosir</span>
              </button>
            )}

            {showApplyButton && (
              <button
                type="button"
                onClick={() => onApplySafePrice(recommendedSafePrice)}
                className="min-h-11 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white transition-transform hover:bg-accent-hover active:scale-[0.96]"
              >
                Terapkan Harga Aman (
                <span className="font-mono-num">
                  {formatRupiah(recommendedSafePrice)}
                </span>
                )
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
