import { useId } from 'react';
import { createPortal } from 'react-dom';
import { BadgePercent, X } from 'lucide-react';
import { formatRupiah } from '../lib/core/channel-fees';

interface SapaInfoProps {
  /** Rupiah saved per order on the channel shown, when known. */
  savingsRp?: number;
  channelName?: string;
}

/**
 * "?" explainer for SAPA UMKM. Uses the native popover API: light dismiss
 * (tap outside), Escape to close and focus return all come from the browser.
 */
export function SapaInfo({ savingsRp, channelName }: SapaInfoProps) {
  const id = `sapa-info-${useId().replace(/:/g, '')}`;
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label="Apa itu SAPA UMKM?"
        className="relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-subtle text-[13px] font-bold text-ink-muted shadow-[0_0_0_1px_var(--border-subtle)] transition-colors hover:bg-line hover:text-ink after:absolute after:-inset-2.5 after:content-['']"
      >
        ?
      </button>

      {/* Portalled to <body>: inside a <label>, a tap on the card would toggle the switch */}
      {createPortal(
      <div id={id} popover="auto" role="dialog" aria-labelledby={`${id}-title`} className="info-pop">
        <div className="flex items-start justify-between gap-3">
          <span
            aria-hidden="true"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-accent-tint text-accent"
          >
            <BadgePercent className="h-5 w-5" strokeWidth={1.9} />
          </span>
          <button
            type="button"
            popoverTarget={id}
            popoverTargetAction="hide"
            aria-label="Tutup"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-subtle text-ink-muted hover:bg-line hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <h2 id={`${id}-title`} className="heading mt-3 text-lg text-ink">
          Apa itu SAPA UMKM?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
          Insentif untuk produk UMK dalam negeri yang sudah terverifikasi
          (Permen UMKM No. 3/2026). Marketplace memotong <strong className="text-ink">50% biaya
          layanan variabel</strong> yang biasanya ditagih ke penjual.
        </p>

        <ul className="ios-group mt-4 text-sm">
          <li className="ios-row">
            <span className="text-ink-muted">Yang turun</span>
            <span className="text-right font-medium text-ink">Biaya layanan (persen)</span>
          </li>
          <li className="ios-row">
            <span className="text-ink-muted">Yang tetap</span>
            <span className="text-right font-medium text-ink">Komisi, biaya per pesanan, PPh 22</span>
          </li>
          <li className="ios-row">
            <span className="text-ink-muted">Jual langsung (QRIS)</span>
            <span className="text-right font-medium text-ink">Tidak berubah</span>
          </li>
        </ul>

        {savingsRp !== undefined && channelName && (
          <p className="mt-4 rounded-[14px] bg-accent-tint px-4 py-3 text-sm text-safe-fg">
            {savingsRp > 0 ? (
              <>
                Di {channelName}, labamu naik{' '}
                <strong className="font-mono-num">+{formatRupiah(savingsRp)}</strong> per
                pesanan.
              </>
            ) : (
              <>Di {channelName} tidak ada biaya layanan variabel, jadi labamu tetap.</>
            )}
          </p>
        )}

        <p className="mt-3 text-xs leading-relaxed text-ink-muted">
          Nyalakan hanya jika produkmu memang sudah terverifikasi sebagai produk UMK
          dalam negeri di marketplace.
        </p>
      </div>,
      document.body
      )}
    </>
  );
}
