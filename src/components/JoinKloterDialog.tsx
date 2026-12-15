import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { formatRupiah } from '../lib/core/channel-fees';
import { calculateKloterSavings } from '../lib/core/kloter-engine';
import type { KloterBatch } from '../lib/core/types';

interface JoinKloterDialogProps {
  batch: KloterBatch | null;
  initialQty: number;
  onClose: () => void;
  onConfirmJoin: (batchId: string, participantName: string, qty: number) => void;
}

function sliderProgressStyle(
  value: number,
  min: number,
  max: number
): CSSProperties {
  const clamped = Math.min(max, Math.max(min, value));
  const pct = max > min ? ((clamped - min) / (max - min)) * 100 : 100;
  return { '--slider-progress': `${pct.toFixed(1)}%` } as CSSProperties;
}

export function JoinKloterDialog({
  batch,
  initialQty,
  onClose,
  onConfirmJoin,
}: JoinKloterDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  const [storeName, setStoreName] = useState('Usaha UMKM Demo Semarang');
  const [waNumber, setWaNumber] = useState('0812-0000-DEMO');
  const [qty, setQty] = useState(initialQty);

  useEffect(() => {
    setQty(initialQty);
  }, [initialQty, batch?.id]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (batch && !dialog.open) {
      dialog.showModal();
    } else if (!batch && dialog.open) {
      dialog.close();
    }
  }, [batch]);

  const remaining = batch
    ? Math.max(0, batch.moqTarget - batch.currentJoinedQty)
    : 0;
  const step = batch
    ? batch.moqTarget >= 500
      ? 50
      : batch.moqTarget >= 100
        ? 10
        : 1
    : 1;
  const minQty = Math.min(remaining, step);
  const safeQty = Math.min(remaining, Math.max(minQty, qty));

  const savings = useMemo(
    () => (batch ? calculateKloterSavings(batch, safeQty) : null),
    [batch, safeQty]
  );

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batch || safeQty <= 0) return;
    onConfirmJoin(batch.id, storeName, safeQty);
    dialogRef.current?.close();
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
      {batch && savings && (
        <div className="flex max-h-[90dvh] flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <h1 id={titleId} className="text-base font-bold text-ink">
                Gabung Kloter — {batch.namaBarang}
              </h1>
              <p className="mt-0.5 text-xs text-ink-muted">
                Kec. {batch.kecamatan} · Tanpa login, cukup konfirmasi porsi &amp;
                DP komitmen {batch.dpPercent}%.
              </p>
            </div>
            <form method="dialog">
              <button
                type="submit"
                aria-label="Tutup dialog gabung kloter"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </form>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label htmlFor="join-store-name" className="block">
                <span className="block text-xs font-semibold text-ink-muted">
                  Nama Usaha UMKM (Demo)
                </span>
                <input
                  id="join-store-name"
                  name="joinStoreName"
                  type="text"
                  required
                  autoFocus
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
                />
              </label>

              <label htmlFor="join-wa-number" className="block">
                <span className="block text-xs font-semibold text-ink-muted">
                  No. WhatsApp Koordinasi (Placeholder)
                </span>
                <input
                  id="join-wa-number"
                  name="joinWaNumber"
                  type="tel"
                  required
                  value={waNumber}
                  onChange={(e) => setWaNumber(e.target.value)}
                  className="font-mono-num mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink sm:text-sm"
                />
              </label>
            </div>

            <div className="rounded-lg border border-line bg-ground p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="join-qty-slider"
                  className="text-xs font-semibold text-ink"
                >
                  Porsi Ambil Anda ({batch.satuan})
                </label>
                <span className="font-mono-num text-sm font-bold text-accent">
                  {safeQty.toLocaleString('id-ID')} {batch.satuan} (Proyeksi{' '}
                  {savings.projectedFillPct}%)
                </span>
              </div>
              <input
                id="join-qty-slider"
                name="joinQty"
                type="range"
                min={minQty}
                max={remaining}
                step={step}
                value={safeQty}
                aria-valuetext={`${safeQty} ${batch.satuan}`}
                style={sliderProgressStyle(safeQty, minQty, remaining)}
                onChange={(e) => setQty(Number(e.target.value))}
                className="studio-slider"
              />
            </div>

            <dl className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-lg border border-line bg-subtle p-3">
                <dt className="text-ink-muted">Total Grosir</dt>
                <dd className="font-mono-num mt-0.5 text-sm font-bold text-ink">
                  {formatRupiah(savings.totalGrosirRp)}
                </dd>
              </div>
              <div className="rounded-lg border border-accent/35 bg-accent-tint p-3">
                <dt className="font-semibold text-accent">Total Hemat</dt>
                <dd className="font-mono-num mt-0.5 text-sm font-bold text-accent">
                  +{formatRupiah(savings.totalHematRp)}
                </dd>
              </div>
              <div className="rounded-lg border border-line bg-subtle p-3">
                <dt className="text-ink-muted">DP Komitmen {batch.dpPercent}%</dt>
                <dd className="font-mono-num mt-0.5 text-sm font-bold text-ink">
                  {formatRupiah(savings.dpKomitmenRp)}
                </dd>
              </div>
            </dl>

            <p className="flex items-start gap-2 rounded-lg border border-line bg-ground p-3 text-xs text-ink-muted">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                aria-hidden="true"
              />
              <span>
                Sisa tagihan{' '}
                <strong className="font-mono-num text-ink">
                  {formatRupiah(savings.sisaTagihanRp)}
                </strong>{' '}
                dibayar saat pengambilan barang di{' '}
                <strong className="text-ink">{batch.dropPointAddress}</strong>.
              </span>
            </p>

            <div className="flex items-center justify-end gap-2 border-t border-line pt-3">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="min-h-11 rounded-md border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink-muted hover:bg-subtle hover:text-ink"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-11 rounded-md bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent-hover active:scale-[0.96]"
              >
                Konfirmasi Gabung (DP {formatRupiah(savings.dpKomitmenRp)})
              </button>
            </div>
          </form>
        </div>
      )}
    </dialog>
  );
}
