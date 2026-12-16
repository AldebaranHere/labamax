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

/**
 * Fail-closed guardrail with three temperatures:
 * AMAN = a quiet hairline row, MARGIN_TIPIS = warm amber band,
 * RUGI_KRITIS = solid deep-red block that reads as "blocked".
 */
export function GuardrailBanner({
  guardrail,
  currentPrice,
  suggestedKloter,
  onApplySafePrice,
  onOpenKloterRescue,
}: GuardrailBannerProps) {
  const { overallStatus, headline, recommendedSafePrice, savingsPer100Units } = guardrail;
  const isDanger = overallStatus === 'RUGI_KRITIS';
  const isWarn = overallStatus === 'MARGIN_TIPIS';
  const showApplyButton = overallStatus !== 'AMAN' && recommendedSafePrice > currentPrice;
  const showKloterRescue = overallStatus !== 'AMAN' && Boolean(suggestedKloter && onOpenKloterRescue);
  const kloterHemat = suggestedKloter
    ? Math.max(0, suggestedKloter.hargaEceranUnit - suggestedKloter.hargaGrosirUnit)
    : 0;

  const Icon = isDanger ? ShieldAlert : isWarn ? AlertTriangle : CheckCircle2;
  const surfaceClass = isDanger
    ? 'border border-[#7F1D1D] bg-[#7F1D1D] text-white shadow-[0_18px_40px_-24px_rgb(127_29_29/0.8)]'
    : isWarn
      ? 'border border-[#FCD34D] bg-[#FFFBEB] text-warn-fg'
      : 'border border-accent/25 bg-accent-tint/55 text-ink';

  return (
    <section
      role="status"
      aria-live="polite"
      className={`flex min-h-22 items-center rounded-[18px] px-5 py-4 transition-colors duration-150 sm:px-6 lg:min-h-31 ${surfaceClass}`}
    >
      <div className="flex w-full flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <span
            aria-hidden="true"
            className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
              isDanger ? 'bg-white/15' : isWarn ? 'bg-warn-bg' : 'bg-safe-bg text-safe-fg'
            }`}
          >
            <Icon className="h-4.5 w-4.5" strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold leading-snug wrap-break-word">
              <span
                className={`label-xs mr-2 text-[11px]! ${
                  isDanger ? 'text-[#FECACA]!' : isWarn ? 'text-warn-fg!' : 'text-safe-fg!'
                }`}
              >
                {isDanger ? 'Diblokir · rugi kritis' : isWarn ? 'Margin tipis' : 'Margin aman'}
              </span>
              {headline}
            </p>
            {isDanger || isWarn ? (
              savingsPer100Units > 0 ? (
                <p className={`mt-1 text-[13px] leading-relaxed ${isDanger ? 'text-[#FECACA]' : 'text-warn-fg/90'}`}>
                  {isDanger ? 'Rugi dicegah per 100 unit ' : 'Tambahan laba per 100 unit '}
                  <strong className="font-mono-num font-semibold">{formatRupiah(savingsPer100Units)}</strong>
                  {suggestedKloter && kloterHemat > 0 && (
                    <>
                      {' '}· atau potong modal{' '}
                      <strong className="font-mono-num font-semibold">−{formatRupiah(kloterHemat)}/unit</strong> lewat kloter{' '}
                      {suggestedKloter.kecamatan}
                    </>
                  )}
                </p>
              ) : (
                <p className={`mt-1 text-[13px] leading-relaxed ${isDanger ? 'text-[#FECACA]' : 'text-warn-fg/90'}`}>
                  Sesuaikan harga jual atau turunkan HPP agar margin tiap kanal kembali aman.
                </p>
              )
            ) : (
              <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
                Semua kanal aktif memenuhi target margin bersih. Harga jual siap tayang.
              </p>
            )}
          </div>
        </div>

        {(showApplyButton || showKloterRescue) && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {showKloterRescue && suggestedKloter && onOpenKloterRescue && (
              <button
                type="button"
                onClick={() => onOpenKloterRescue(suggestedKloter.id)}
                className={`btn ${
                  isDanger
                    ? 'border-white/50 bg-transparent text-white hover:bg-white/10'
                    : 'btn-outline'
                }`}
              >
                <PackagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                Turunkan HPP via Patungan
              </button>
            )}
            {showApplyButton && (
              <button
                type="button"
                onClick={() => onApplySafePrice(recommendedSafePrice)}
                className={`btn ${
                  isDanger ? 'bg-white text-[#7F1D1D] hover:bg-[#FEF2F2] focus-visible:outline-white' : 'btn-primary'
                }`}
              >
                Terapkan Harga Aman
                <span className="font-mono-num">{formatRupiah(recommendedSafePrice)}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
