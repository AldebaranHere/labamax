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

  if (!isDanger && !isWarn) {
    return (
      <section role="status" aria-live="polite" className="flex items-center gap-3 border-y border-(--hair) py-3.5">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-safe-fg" aria-hidden="true" />
        <p className="text-sm font-medium text-ink">
          <span className="mr-2 font-semibold text-safe-fg">Margin aman.</span>
          {headline}
        </p>
      </section>
    );
  }

  const Icon = isDanger ? ShieldAlert : AlertTriangle;
  return (
    <section
      role="status"
      aria-live="polite"
      className={`rounded-[18px] px-5 py-4 sm:px-6 ${
        isDanger
          ? 'bg-[#7F1D1D] text-white shadow-[0_18px_40px_-24px_rgb(127_29_29/0.8)]'
          : 'bg-[#FACC15] text-black'
      }`}
    >
      <div key={overallStatus} className="guardrail-in flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <span
            aria-hidden="true"
            className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
              isDanger ? 'bg-white/15' : 'bg-black/10 text-black'
            }`}
          >
            <Icon className="h-4.5 w-4.5" strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold leading-snug">
              <span className={`label-xs mr-2 !text-[11px] ${isDanger ? '!text-[#FECACA]' : '!text-black'}`}>
                {isDanger ? 'Diblokir · rugi kritis' : 'Margin tipis'}
              </span>
              {headline}
            </p>
            {savingsPer100Units > 0 && (
              <p className={`mt-1 text-[13px] leading-relaxed ${isDanger ? 'text-[#FECACA]' : 'text-black/80'}`}>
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
                    : 'border border-black/25 bg-black/5 text-black hover:bg-black/10'
                }`}
              >
                <PackagePlus className="h-4 w-4" aria-hidden="true" />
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
