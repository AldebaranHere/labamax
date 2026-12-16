import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Copy, MapPin, X } from 'lucide-react';
import { formatRupiah } from '../lib/core/channel-fees';
import { generateKloterRecap } from '../lib/core/kloter-engine';
import { buildWhatsAppRecapMessage } from '../lib/core/kloter-share';
import type { KloterBatch } from '../lib/core/types';

interface KloterRecapDialogProps {
  batch: KloterBatch | null;
  onClose: () => void;
  onApplyToStudio: (batch: KloterBatch) => void;
  onNotify?: (msg: string) => void;
}

export function KloterRecapDialog({
  batch,
  onClose,
  onApplyToStudio,
  onNotify,
}: KloterRecapDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);
  const [copiedWa, setCopiedWa] = useState(false);

  const recap = useMemo(
    () => (batch ? generateKloterRecap(batch) : null),
    [batch]
  );

  const handleCopyWaRecap = async () => {
    if (!batch || !recap) return;
    const text = buildWhatsAppRecapMessage(batch, recap);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedWa(true);
      window.setTimeout(() => setCopiedWa(false), 2000);
      onNotify?.('Rekap Tagihan WA berhasil disalin — siap tempel ke grup!');
    } catch {
      onNotify?.('Gagal menyalin rekap WA otomatis.');
    }
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (batch && !dialog.open) {
      dialog.showModal();
    } else if (!batch && dialog.open) {
      dialog.close();
    }
  }, [batch]);

  const isPointerOutside = (
    e: React.PointerEvent<HTMLDialogElement>,
    dialog: HTMLDialogElement
  ): boolean => {
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="studio-modal"
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        onClose();
      }}
      onPointerDown={(e) => {
        const dialog = dialogRef.current;
        if (dialog && !('closedBy' in HTMLDialogElement.prototype)) {
          pressedOutsideRef.current = isPointerOutside(e, dialog);
        }
      }}
      onPointerUp={(e) => {
        const dialog = dialogRef.current;
        if (
          dialog &&
          !('closedBy' in HTMLDialogElement.prototype) &&
          pressedOutsideRef.current &&
          isPointerOutside(e, dialog)
        ) {
          dialog.close();
        }
        pressedOutsideRef.current = false;
      }}
    >
      {batch && recap && (
        <div className="flex max-h-[90dvh] flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <div className="flex items-center gap-2">
                {recap.status === 'KUOTA_PENUH' && (
                  <span className="inline-flex items-center gap-1 rounded bg-safe-bg px-2 py-0.5 text-xs font-bold text-safe-fg">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Kuota 100% Terpenuhi
                  </span>
                )}
                <span className="text-xs font-semibold text-ink-muted">
                  Kec. {recap.kecamatan}
                </span>
              </div>
              <h1 id={titleId} className="mt-1 text-base font-bold text-ink">
                Rekap Tagihan &amp; Titik Ambil — {recap.namaBarang}
              </h1>
            </div>
            <form method="dialog">
              <button
                type="submit"
                aria-label="Tutup rekap kloter"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </form>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {/* Batch Financial Summary */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-line bg-ground p-3">
                <span className="block text-[11px] text-ink-muted">
                  Total Kloter
                </span>
                <span className="font-mono-num mt-0.5 block text-sm font-bold text-ink">
                  {formatRupiah(recap.totalBatchValueRp)}
                </span>
              </div>
              <div className="rounded-lg border border-accent/30 bg-accent-tint p-3">
                <span className="block text-[11px] font-semibold text-accent">
                  Total Hemat Kloter
                </span>
                <span className="font-mono-num mt-0.5 block text-sm font-bold text-accent">
                  +{formatRupiah(recap.totalBatchHematRp)}
                </span>
              </div>
              <div className="rounded-lg border border-line bg-ground p-3">
                <span className="block text-[11px] text-ink-muted">
                  DP 30% Terkumpul
                </span>
                <span className="font-mono-num mt-0.5 block text-sm font-bold text-ink">
                  {formatRupiah(recap.totalDpCollectedRp)}
                </span>
              </div>
              <div className="rounded-lg border border-line bg-ground p-3">
                <span className="block text-[11px] text-ink-muted">
                  Sisa Saat Ambil
                </span>
                <span className="font-mono-num mt-0.5 block text-sm font-bold text-ink">
                  {formatRupiah(recap.totalSisaTagihanRp)}
                </span>
              </div>
            </div>

            {/* Drop Point */}
            <div className="rounded-lg border border-line bg-subtle p-3.5 text-xs">
              <div className="flex items-start gap-2">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <div>
                  <span className="font-bold text-ink">
                    Titik Ambil (Drop Point) · {recap.supplierName}
                  </span>
                  <p className="mt-0.5 text-ink-muted">
                    {recap.dropPointAddress}
                  </p>
                  <p className="font-mono-num mt-1 text-ink-muted">
                    Estimasi tutup/ambil: {recap.deadlineIso} · Terisi{' '}
                    {recap.totalJoinedQty.toLocaleString('id-ID')}/
                    {recap.moqTarget.toLocaleString('id-ID')} {batch.satuan} (
                    {recap.fillPct}%)
                  </p>
                </div>
              </div>
            </div>

            {/* Participant Table */}
            <div>
              <h2 className="text-xs font-bold text-ink">
                Daftar UMKM Peserta ({recap.participants.length})
              </h2>
              <div className="mt-2 overflow-x-auto rounded-lg border border-line">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-line bg-subtle text-ink-muted">
                      <th className="px-3 py-2 font-semibold">Usaha UMKM</th>
                      <th className="px-3 py-2 text-right font-semibold">
                        Qty
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        DP 30%
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        Sisa Tagihan
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {recap.participants.map((p, idx) => (
                      <tr
                        key={`${p.namaUsaha}-${idx}`}
                        className="border-b border-line last:border-b-0"
                      >
                        <td className="px-3 py-2 font-medium text-ink">
                          {p.namaUsaha}
                        </td>
                        <td className="font-mono-num px-3 py-2 text-right text-ink">
                          {p.qty.toLocaleString('id-ID')} {batch.satuan}
                        </td>
                        <td className="font-mono-num px-3 py-2 text-right text-ink">
                          {formatRupiah(p.dpPaidRp)}
                        </td>
                        <td className="font-mono-num px-3 py-2 text-right font-semibold text-ink">
                          {formatRupiah(p.sisaTagihanRp)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <form method="dialog">
                <button
                  type="submit"
                  className="min-h-11 rounded-md border border-line px-4 py-2 text-sm font-semibold text-ink-muted hover:bg-subtle hover:text-ink"
                >
                  Tutup
                </button>
              </form>

              <button
                type="button"
                onClick={handleCopyWaRecap}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-accent bg-accent-tint px-3.5 py-2 text-xs font-bold text-accent hover:bg-accent-tint/80"
              >
                {copiedWa ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Salin Rekap Tagihan WA</span>
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => {
                onApplyToStudio(batch);
                dialogRef.current?.close();
              }}
              className="btn btn-primary"
            >
              <span>Terapkan HPP Patungan ke Studio Harga</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
