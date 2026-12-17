import { useEffect, useId, useRef } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { ChannelAvatar } from './ChannelAvatar';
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
      <div className="flex h-full max-h-[inherit] flex-col">
        <div aria-hidden="true" className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-line-strong sm:hidden" />
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h1 id={titleId} className="heading text-lg text-ink">
              Tarif kanal
            </h1>
            <p className="mt-0.5 text-xs text-ink-muted">
              Sesuaikan dengan kategori tokomu. Perubahan langsung
              berlaku.
            </p>
          </div>
          <form method="dialog">
            <button
              type="submit"
              aria-label="Tutup panel tarif kanal"
              autoFocus
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-subtle text-ink-muted transition-colors hover:bg-line hover:text-ink"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto bg-ground px-5 py-5">
          {channelRules.map((rule) => (
            <fieldset key={rule.id} className="min-w-0">
              <legend className="flex items-center gap-2.5 pb-2 text-sm font-semibold text-ink">
                <ChannelAvatar id={rule.id} size={24} />
                {rule.name}
              </legend>

              <div className="ios-group">
                {rule.fees.map((fee) => (
                  <div
                    key={fee.id}
                    className="ios-row grid grid-cols-[1fr_7rem] gap-3"
                  >
                    <label
                      htmlFor={`fee-${rule.id}-${fee.id}`}
                      className="text-[13px] leading-snug text-ink"
                    >
                      {fee.label}
                      <span className="block text-xs text-ink-muted">
                        {fee.type === 'percent' ? 'persen dari harga' : 'Rupiah per pesanan'}
                      </span>
                    </label>

                    {fee.type === 'percent' ? (
                      <div className="relative">
                        <input
                          id={`fee-${rule.id}-${fee.id}`}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={60}
                          step={0.1}
                          value={fee.ratePct ?? 0}
                          onChange={(e) =>
                            onUpdateFee(rule.id, fee.id, {
                              ratePct: Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                            })
                          }
                          className="font-mono-num h-11 w-full rounded-[10px] bg-subtle pl-3 pr-7 text-right text-base text-ink outline-none transition-shadow focus-visible:shadow-[0_0_0_2px_var(--accent)] sm:text-sm"
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-muted">%</span>
                      </div>
                    ) : (
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-muted">Rp</span>
                        <input
                          id={`fee-${rule.id}-${fee.id}`}
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={50000}
                          step={250}
                          value={fee.amountRp ?? 0}
                          onChange={(e) =>
                            onUpdateFee(rule.id, fee.id, {
                              amountRp: Math.max(0, Math.round(Number(e.target.value) || 0)),
                            })
                          }
                          className="font-mono-num h-11 w-full rounded-[10px] bg-subtle pl-9 pr-3 text-right text-base text-ink outline-none transition-shadow focus-visible:shadow-[0_0_0_2px_var(--accent)] sm:text-sm"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line bg-surface px-5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] pt-3.5">
          <button
            type="button"
            onClick={onResetDefaultFees}
            className="btn btn-ghost btn-sm"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Tarif 2026</span>
          </button>

          <form method="dialog">
            <button
              type="submit"
              className="btn btn-primary px-6"
            >
              Selesai
            </button>
          </form>
        </div>
      </div>
    </dialog>
  );
}
