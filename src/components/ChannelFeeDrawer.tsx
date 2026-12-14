import { useEffect, useId, useRef } from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { ChannelId, ChannelRule } from '../lib/core/types';

interface ChannelFeeDrawerProps {
  isOpen: boolean;
  channelRules: ChannelRule[];
  onClose: () => void;
  onUpdateFee: (
    channelId: ChannelId,
    feeId: string,
    patch: { ratePct?: number; amountRp?: number; capPerItemRp?: number | null }
  ) => void;
  onResetDefaultFees: () => void;
}

export function ChannelFeeDrawer({
  isOpen,
  channelRules,
  onClose,
  onUpdateFee,
  onResetDefaultFees,
}: ChannelFeeDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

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
      className="fee-drawer"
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
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h1 id={titleId} className="text-base font-bold text-ink">
              Edit Tarif &amp; Potongan Kanal
            </h1>
            <p className="mt-0.5 text-xs text-ink-muted">
              Sesuaikan tarif sesuai kategori toko Anda. Perubahan berlaku
              langsung.
            </p>
          </div>
          <form method="dialog">
            <button
              type="submit"
              aria-label="Tutup panel tarif kanal"
              autoFocus
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {channelRules.map((rule) => (
            <fieldset
              key={rule.id}
              className="rounded-lg border border-line bg-ground p-3.5"
            >
              <legend className="px-1 text-sm font-bold text-ink">
                {rule.name}
              </legend>

              <div className="mt-2 space-y-3">
                {rule.fees.map((fee) => (
                  <div
                    key={fee.id}
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <label
                      htmlFor={`fee-${rule.id}-${fee.id}`}
                      className="text-xs font-medium text-ink-muted"
                    >
                      {fee.label}
                      {fee.type === 'percent' ? ' (%)' : ' (Rp/order)'}
                    </label>

                    {fee.type === 'percent' ? (
                      <input
                        id={`fee-${rule.id}-${fee.id}`}
                        type="number"
                        min={0}
                        max={60}
                        step={0.1}
                        value={fee.ratePct ?? 0}
                        onChange={(e) =>
                          onUpdateFee(rule.id, fee.id, {
                            ratePct: Math.max(
                              0,
                              Math.min(60, Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="font-mono-num min-h-10 w-24 rounded-md border border-line bg-surface px-2.5 py-1 text-right text-base text-ink sm:text-sm"
                      />
                    ) : (
                      <input
                        id={`fee-${rule.id}-${fee.id}`}
                        type="number"
                        min={0}
                        max={50000}
                        step={250}
                        value={fee.amountRp ?? 0}
                        onChange={(e) =>
                          onUpdateFee(rule.id, fee.id, {
                            amountRp: Math.max(
                              0,
                              Math.round(Number(e.target.value) || 0)
                            ),
                          })
                        }
                        className="font-mono-num min-h-10 w-28 rounded-md border border-line bg-surface px-2.5 py-1 text-right text-base text-ink sm:text-sm"
                      />
                    )}
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line bg-surface px-5 py-3.5">
          <button
            type="button"
            onClick={onResetDefaultFees}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line px-3 py-2 text-xs font-semibold text-ink-muted hover:border-line-strong hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Tarif 2026</span>
          </button>

          <form method="dialog">
            <button
              type="submit"
              className="min-h-11 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              Selesai
            </button>
          </form>
        </div>
      </div>
    </dialog>
  );
}
