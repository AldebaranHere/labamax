import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { formatRupiah } from '../lib/core/channel-fees';
import type { GuardrailSummary } from '../lib/core/types';

interface GuardrailBannerProps {
  guardrail: GuardrailSummary;
  currentPrice: number;
  onApplySafePrice: (safePrice: number) => void;
}

export function GuardrailBanner({
  guardrail,
  currentPrice,
  onApplySafePrice,
}: GuardrailBannerProps) {
  const { overallStatus, headline, recommendedSafePrice, savingsPer100Units } =
    guardrail;

  const isDanger = overallStatus === 'RUGI_KRITIS';
  const isWarn = overallStatus === 'MARGIN_TIPIS';
  const showApplyButton =
    overallStatus !== 'AMAN' && recommendedSafePrice > currentPrice;

  const tone = isDanger
    ? 'border-transparent bg-[#7F1D1D] text-white shadow-[0_8px_24px_-12px_rgb(127_29_29/0.6)]'
    : isWarn
      ? 'border-[#FCD34D] bg-[#FFFBEB] text-warn-fg'
      : 'border-line bg-surface text-ink';

  const label = isDanger ? 'Rugi kritis' : isWarn ? 'Margin tipis' : 'Margin aman';
  const Icon = isDanger ? ShieldAlert : isWarn ? AlertTriangle : CheckCircle2;

  return (
    <section
      role="status"
      aria-live="polite"
      className={`rounded-[var(--radius-card)] border px-4 py-3.5 sm:px-5 ${tone}`}
    >
      {/* key re-mounts the content so a status flip gets one short entrance */}
      <div
        key={overallStatus}
        className="guardrail-in flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
              isDanger
                ? 'bg-white/15 text-white'
                : isWarn
                  ? 'bg-warn-bg text-warn-fg'
                  : 'bg-safe-bg text-safe-fg'
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={2.25} />
          </span>

          <div className="min-w-0">
            <p className="text-sm font-semibold leading-snug">
              <span
                className={`mr-2 text-xs font-bold uppercase tracking-[0.06em] ${
                  isDanger ? 'text-[#FECACA]' : isWarn ? 'text-warn-fg' : 'text-safe-fg'
                }`}
              >
                {label}
              </span>
              {headline}
            </p>

            {overallStatus !== 'AMAN' && savingsPer100Units > 0 && (
              <p
                className={`mt-1 text-[13px] leading-relaxed ${
                  isDanger ? 'text-[#FECACA]' : 'text-warn-fg/90'
                }`}
              >
                {isDanger ? 'Rugi yang dicegah per 100 unit: ' : 'Tambahan laba per 100 unit: '}
                <strong className="font-mono-num font-semibold">
                  {formatRupiah(savingsPer100Units)}
                </strong>
                {' · '}Harga aman semua kanal:{' '}
                <strong className="font-mono-num font-semibold">
                  {formatRupiah(recommendedSafePrice)}
                </strong>
              </p>
            )}
          </div>
        </div>

        {showApplyButton && (
          <button
            type="button"
            onClick={() => onApplySafePrice(recommendedSafePrice)}
            className={`btn shrink-0 ${
              isDanger
                ? 'bg-white text-[#7F1D1D] shadow-[0_1px_2px_rgb(0_0_0/0.2)] hover:bg-[#FEF2F2] focus-visible:outline-white'
                : 'btn-primary'
            }`}
          >
            Terapkan Harga Aman
            <span className="font-mono-num">{formatRupiah(recommendedSafePrice)}</span>
          </button>
        )}
      </div>
    </section>
  );
}
