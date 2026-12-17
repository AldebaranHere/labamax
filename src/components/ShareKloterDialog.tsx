import { useEffect, useId, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink, QrCode, X } from 'lucide-react';
import { generateKloterRecap } from '../lib/core/kloter-engine';
import {
  buildKloterShareUrl,
  buildWhatsAppKloterMessage,
  buildWhatsAppRecapMessage,
  buildWhatsAppShareLink,
} from '../lib/core/kloter-share';
import type { KloterBatch } from '../lib/core/types';

interface ShareKloterDialogProps {
  batch: KloterBatch | null;
  onClose: () => void;
  onNotify?: (msg: string) => void;
}

export function ShareKloterDialog({
  batch,
  onClose,
  onNotify,
}: ShareKloterDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);
  const [qrSvg, setQrSvg] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedRecap, setCopiedRecap] = useState(false);

  const shareUrl = useMemo(() => {
    if (!batch) return '';
    const originAndPath =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://labamax.workers.dev/';
    return buildKloterShareUrl(originAndPath, batch);
  }, [batch]);

  const waMessage = useMemo(
    () => (batch && shareUrl ? buildWhatsAppKloterMessage(batch, shareUrl) : ''),
    [batch, shareUrl]
  );

  const waLink = useMemo(
    () => (waMessage ? buildWhatsAppShareLink(waMessage) : '#'),
    [waMessage]
  );

  const recapWaText = useMemo(() => {
    if (!batch) return '';
    const recap = generateKloterRecap(batch);
    return buildWhatsAppRecapMessage(batch, recap);
  }, [batch]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (batch && !dialog.open) {
      dialog.showModal();
    } else if (!batch && dialog.open) {
      dialog.close();
    }
  }, [batch]);

  useEffect(() => {
    if (!shareUrl) {
      setQrSvg('');
      return;
    }
    let active = true;
    QRCode.toString(shareUrl, {
      type: 'svg',
      margin: 1,
      width: 220,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((svg) => {
        if (active) setQrSvg(svg);
      })
      .catch(() => {
        if (active) setQrSvg('');
      });
    return () => {
      active = false;
    };
  }, [shareUrl]);

  const copyText = async (
    text: string,
    kind: 'link' | 'recap',
    toast: string
  ) => {
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(text);
      if (kind === 'link') {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2000);
      } else {
        setCopiedRecap(true);
        window.setTimeout(() => setCopiedRecap(false), 2000);
      }
      onNotify?.(toast);
    } catch {
      onNotify?.('Gagal menyalin otomatis. Silakan salin manual dari tautan.');
    }
  };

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
      {batch && (
        <div className="flex max-h-[90dvh] flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-accent">
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Bagikan Kloter Lintas Perangkat (Tanpa Server)</span>
              </div>
              <h1 id={titleId} className="mt-1 text-base font-bold text-ink">
                {batch.namaBarang} · Kec. {batch.kecamatan}
              </h1>
            </div>
            <form method="dialog">
              <button
                type="submit"
                aria-label="Tutup dialog bagikan kloter"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </form>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <div className="flex flex-col items-center gap-3 rounded-xl border border-line bg-ground p-4 text-center">
              {qrSvg ? (
                <div
                  className="inline-block rounded-lg border border-line bg-white p-2.5"
                  aria-label={`QR Code kloter ${batch.namaBarang}`}
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                />
              ) : (
                <div className="h-55 w-55 animate-pulse rounded-lg bg-subtle" />
              )}
              <p className="max-w-sm text-xs text-ink-muted">
                Pindai QR ini dari HP UMKM lain untuk langsung mengimpor &amp;
                bergabung ke kloter ini tanpa perlu akun atau database.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md bg-accent px-4 py-2 text-sm font-bold text-white transition-transform hover:bg-accent-hover active:scale-[0.96]"
              >
                <span>Bagikan ke Grup WA UMKM</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() =>
                  copyText(
                    shareUrl,
                    'link',
                    'Tautan kloter berhasil disalin ke clipboard.'
                  )
                }
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-subtle"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-4 w-4 text-accent" aria-hidden="true" />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Salin Link Kloter</span>
                  </>
                )}
              </button>
            </div>

            {batch.status === 'KUOTA_PENUH' && (
              <button
                type="button"
                onClick={() =>
                  copyText(
                    recapWaText,
                    'recap',
                    'Rekap Tagihan WA siap ditempel ke grup UMKM.'
                  )
                }
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md border border-accent bg-accent-tint px-4 py-2 text-sm font-bold text-accent hover:bg-accent-tint/80"
              >
                {copiedRecap ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Rekap WA Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Salin Rekap Tagihan WA</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
