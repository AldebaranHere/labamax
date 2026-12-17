import { BadgePercent, SlidersHorizontal, Truck } from 'lucide-react';
import { formatRupiah } from '../../lib/core/channel-fees';
import type { ChannelEvaluation, ChannelId, ChannelRule, PromoStack, SkuInput } from '../../lib/core/types';
import { channelMeta } from '../../lib/ui/channel-meta';
import { formatPct } from '../../lib/ui/status';
import { ChannelAvatar } from '../ChannelAvatar';
import { StepHeader } from './StepHeader';

interface StepKanalProps {
  sku: SkuInput;
  channelRules: ChannelRule[];
  evaluations: ChannelEvaluation[];
  selectedChannelId: ChannelId;
  onSelectChannel: (id: ChannelId) => void;
  onUpdateSku: (patch: Partial<SkuInput>) => void;
  onOpenFeeDrawer: () => void;
}

const DEFAULT_PROMO: PromoStack = { voucherTokoRp: 0, affiliatePct: 0, gratisOngkirXtra: true };

export function StepKanal({
  sku,
  channelRules,
  evaluations,
  selectedChannelId,
  onSelectChannel,
  onUpdateSku,
  onOpenFeeDrawer,
}: StepKanalProps) {
  const promoStack = sku.promoStack ?? DEFAULT_PROMO;

  return (
    <div className="space-y-10">
      <StepHeader
        title="Jual di mana?"
        description="Semua kanal dibandingkan. Pilih satu untuk ringkasan."
      />

      <div role="radiogroup" aria-label="Kanal utama" className="divide-y divide-line border-y border-line">
        {channelRules.map((rule) => {
          const ev = evaluations.find((e) => e.channelId === rule.id);
          const isActive = Boolean(ev);
          const isSelected = isActive && rule.id === selectedChannelId;
          const feePct = ev && ev.hargaSetelahPromo > 0 ? (ev.totalPotongan / ev.hargaSetelahPromo) * 100 : 0;

          return (
            <div key={rule.id} className="flex items-center gap-3 py-3">
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={!isActive}
                onClick={() => onSelectChannel(rule.id)}
                className="group flex min-h-14 flex-1 items-center gap-4 rounded-2xl px-2 text-left transition-colors duration-200 enabled:hover:bg-frost/70 disabled:cursor-default"
              >
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors ${
                    isSelected ? 'border-electric' : 'border-line-strong'
                  } ${!isActive ? 'opacity-40' : ''}`}
                >
                  {isSelected && <span className="h-2.5 w-2.5 rounded-full bg-electric" />}
                </span>
                <span className={`transition-transform duration-300 group-enabled:group-hover:scale-110 group-enabled:group-hover:-rotate-3 ${!isActive ? 'opacity-50' : ''}`}>
                  <ChannelAvatar id={rule.id} size={40} />
                </span>
                <span className={`min-w-0 flex-1 ${!isActive ? 'opacity-50' : ''}`}>
                  <span className="block truncate text-[15px] font-semibold text-ink">{rule.name}</span>
                  <span className="mt-0.5 block text-sm text-ink-muted">
                    {ev ? (
                      <>
                        Potongan <span className="font-mono-num text-ink">{formatRupiah(ev.totalPotonganPerUnit)}</span>{' '}
                        <span className="font-mono-num">({formatPct(feePct)})</span>
                      </>
                    ) : (
                      channelMeta(rule.id).nickname
                    )}
                  </span>
                </span>
              </button>

              {rule.isFoodChannel && (
                <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2.5 pr-2 text-sm text-ink-muted">
                  <span className="hidden sm:inline">{sku.enableFoodChannel ? 'Aktif' : 'Nonaktif'}</span>
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label={`Aktifkan ${rule.name}`}
                    checked={sku.enableFoodChannel}
                    onChange={(e) => onUpdateSku({ enableFoodChannel: e.target.checked })}
                    className="switch"
                  />
                </label>
              )}
            </div>
          );
        })}
      </div>

      <div>
        <p className="eyebrow">Program</p>
        <div className="mt-3 divide-y divide-line border-y border-line">
          <label className="flex min-h-16 cursor-pointer items-center gap-4 py-3">
            <BadgePercent className="h-5 w-5 shrink-0 text-electric" strokeWidth={1.75} aria-hidden="true" />
            <span className="flex-1">
              <span className="block text-[15px] font-medium text-ink">SAPA UMKM</span>
              <span className="mt-0.5 block text-sm text-ink-muted">
                −50% biaya layanan untuk UMK terverifikasi.
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={sku.sapaUmkmVerified}
              onChange={(e) => onUpdateSku({ sapaUmkmVerified: e.target.checked })}
              className="switch"
            />
          </label>
          <label className="flex min-h-16 cursor-pointer items-center gap-4 py-3">
            <Truck className="h-5 w-5 shrink-0 text-electric" strokeWidth={1.75} aria-hidden="true" />
            <span className="flex-1">
              <span className="block text-[15px] font-medium text-ink">Gratis Ongkir XTRA</span>
              <span className="mt-0.5 block text-sm text-ink-muted">Shopee, potongan +4,5%.</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={promoStack.gratisOngkirXtra}
              onChange={(e) =>
                onUpdateSku({ promoStack: { ...promoStack, gratisOngkirXtra: e.target.checked } })
              }
              className="switch"
            />
          </label>
        </div>
      </div>

      <button type="button" onClick={onOpenFeeDrawer} className="btn btn-secondary">
        <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        Atur tarif kanal sendiri
      </button>
    </div>
  );
}
