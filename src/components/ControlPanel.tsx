import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  calculateEffectiveHpp,
  calculateHargaSetelahPromo,
  formatRupiah,
} from '../lib/core/channel-fees';
import type { BundleQty, PromoStack, SkuInput } from '../lib/core/types';
import { SapaInfo } from './SapaInfo';
import { SliderField } from './SliderField';

interface ControlPanelProps {
  sku: SkuInput;
  referencePriceRp: number;
  onChange: (patch: Partial<SkuInput>) => void;
}

const BUNDLE_OPTIONS: readonly BundleQty[] = [1, 2, 3];

export function priceRange(referencePriceRp: number, hargaJual: number) {
  const priceStep = referencePriceRp <= 40000 ? 500 : 1000;
  const minPrice = Math.max(5000, Math.round((referencePriceRp * 0.5) / priceStep) * priceStep);
  const maxPrice = Math.max(
    minPrice + 50000,
    Math.round((Math.max(referencePriceRp, hargaJual) * 1.8) / priceStep) * priceStep
  );
  return { priceStep, minPrice, maxPrice };
}

export function ControlPanel({ sku, referencePriceRp, onChange }: ControlPanelProps) {
  const promoStack: PromoStack = sku.promoStack ?? {
    voucherTokoRp: 0,
    affiliatePct: 0,
    gratisOngkirXtra: true,
  };
  const activeAdvancedCount =
    (promoStack.voucherTokoRp > 0 ? 1 : 0) +
    (promoStack.affiliatePct > 0 ? 1 : 0) +
    (promoStack.gratisOngkirXtra === false ? 1 : 0) +
    (sku.sapaUmkmVerified ? 1 : 0) +
    (sku.bundleQty > 1 ? 1 : 0) +
    (sku.kenaikanBahanPct > 0 ? 1 : 0);
  const [promoStackOpen, setPromoStackOpen] = useState<boolean>(activeAdvancedCount > 0);

  const { priceStep, minPrice, maxPrice } = priceRange(referencePriceRp, sku.hargaJual);
  const effectiveHpp = calculateEffectiveHpp(sku);
  const hargaSetelahPromo = calculateHargaSetelahPromo(sku);
  const updatePromoStack = (patch: Partial<PromoStack>) =>
    onChange({ promoStack: { ...promoStack, ...patch } });

  return (
    <aside aria-label="Kontrol harga dan biaya" className="panel p-5 sm:p-6">
      <h2 className="sec-title">Tiga tuas utama</h2>
      <p className="mt-1 text-[13px] text-ink-muted">Geser, lalu lihat labamu berubah di setiap kanal.</p>

      <div className="mt-6 space-y-5">
        <SliderField
          id="slider-harga-jual"
          label="Harga jual / unit"
          value={sku.hargaJual}
          min={minPrice}
          max={maxPrice}
          step={priceStep}
          display={formatRupiah(sku.hargaJual)}
          valueText={formatRupiah(sku.hargaJual)}
          minLabel={formatRupiah(minPrice)}
          maxLabel={formatRupiah(maxPrice)}
          accent
          onChange={(v) => onChange({ hargaJual: v })}
        />
        <SliderField
          id="slider-diskon-promo"
          label="Diskon coret"
          value={sku.diskonPromoPct}
          min={0}
          max={50}
          step={1}
          display={`${sku.diskonPromoPct}%`}
          valueText={`${sku.diskonPromoPct} persen`}
          minLabel="0%"
          maxLabel="50%"
          onChange={(v) => onChange({ diskonPromoPct: v })}
        />
        <SliderField
          id="slider-target-margin"
          label="Target margin bersih"
          value={sku.targetMarginPct}
          min={5}
          max={50}
          step={1}
          display={`${sku.targetMarginPct}%`}
          valueText={`${sku.targetMarginPct} persen`}
          minLabel="5%"
          maxLabel="50%"
          onChange={(v) => onChange({ targetMarginPct: v })}
        />
      </div>

      {/* Promo Stack: progressive disclosure */}
      <div className="mt-6 border-t border-(--hair)">
        <button
          type="button"
          aria-expanded={promoStackOpen}
          aria-controls="promo-stack"
          onClick={() => setPromoStackOpen((v) => !v)}
          className="flex min-h-12 w-full items-center justify-between gap-2 py-3 text-left"
        >
          <span>
            <span className="block text-sm font-semibold text-ink">Promo Stack lanjutan</span>
            <span className="block text-xs text-ink-muted">
              Voucher, affiliate, ongkir, inflasi bahan, bundling, SAPA
              {activeAdvancedCount > 0 && (
                <span className="font-mono-num ml-1.5 rounded-full bg-ink px-1.5 py-px text-[10px] font-semibold text-white">
                  {activeAdvancedCount}
                </span>
              )}
            </span>
          </span>
          <ChevronDown
            className={`h-5 w-5 shrink-0 text-ink-muted transition-transform duration-300 ${promoStackOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        <div id="promo-stack" className="reveal" data-open={promoStackOpen} inert={!promoStackOpen}>
          <div>
            <div className="space-y-5 pb-2 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <label htmlFor="promo-voucher-toko" className="block">
                  <span className="block text-xs font-medium text-ink-muted">Voucher toko</span>
                  <span className="relative mt-1.5 block">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-muted">Rp</span>
                    <input
                      id="promo-voucher-toko"
                      name="voucherTokoRp"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1000}
                      value={promoStack.voucherTokoRp}
                      onChange={(e) =>
                        updatePromoStack({ voucherTokoRp: Math.max(0, Math.round(Number(e.target.value) || 0)) })
                      }
                      className="font-mono-num h-11 w-full rounded-[10px] bg-subtle pl-9 pr-3 text-right text-base text-ink outline-none transition-shadow focus-visible:shadow-[0_0_0_2px_var(--accent)] sm:text-sm"
                    />
                  </span>
                </label>
                <label htmlFor="promo-affiliate-pct" className="block">
                  <span className="block text-xs font-medium text-ink-muted">Komisi affiliate</span>
                  <span className="relative mt-1.5 block">
                    <input
                      id="promo-affiliate-pct"
                      name="affiliatePct"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={30}
                      step={1}
                      value={promoStack.affiliatePct}
                      onChange={(e) =>
                        updatePromoStack({ affiliatePct: Math.min(30, Math.max(0, Number(e.target.value) || 0)) })
                      }
                      className="font-mono-num h-11 w-full rounded-[10px] bg-subtle pl-3 pr-8 text-right text-base text-ink outline-none transition-shadow focus-visible:shadow-[0_0_0_2px_var(--accent)] sm:text-sm"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-muted">%</span>
                  </span>
                </label>
              </div>

              <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
                <span>
                  <span className="block text-sm font-medium text-ink">Gratis Ongkir XTRA</span>
                  <span className="block text-xs text-ink-muted">Program Shopee, potongan +4,5%</span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={promoStack.gratisOngkirXtra}
                  onChange={(e) => updatePromoStack({ gratisOngkirXtra: e.target.checked })}
                  className="switch"
                />
              </label>

              <SliderField
                id="slider-kenaikan-bahan"
                label="Kenaikan bahan baku"
                value={sku.kenaikanBahanPct}
                min={0}
                max={40}
                step={1}
                display={`+${sku.kenaikanBahanPct}%`}
                valueText={`naik ${sku.kenaikanBahanPct} persen`}
                minLabel="0%"
                maxLabel="+40%"
                onChange={(v) => onChange({ kenaikanBahanPct: v })}
              />

              <div>
                <span id="bundle-label" className="block text-sm font-medium text-ink">
                  Mode bundling
                </span>
                <div role="group" aria-labelledby="bundle-label" className="seg mt-2 flex w-full">
                  {BUNDLE_OPTIONS.map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      aria-pressed={sku.bundleQty === qty}
                      onClick={() => onChange({ bundleQty: qty })}
                      className="seg-item font-mono-num"
                    >
                      {qty}× pcs
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
                <span>
                  <span className="flex items-center gap-2 text-sm font-medium text-ink">
                    Insentif SAPA UMKM −50%
                    <SapaInfo />
                  </span>
                  <span className="block text-xs text-ink-muted">Biaya layanan variabel, produk UMK terverifikasi</span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={sku.sapaUmkmVerified}
                  onChange={(e) => onChange({ sapaUmkmVerified: e.target.checked })}
                  className="switch"
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      <dl className="mt-2 space-y-2 border-t border-ink pt-4 text-[13px]">
        <div className="flex justify-between gap-2">
          <dt className="min-w-0 text-ink-muted">HPP efektif ({sku.bundleQty}× pcs)</dt>
          <dd className="font-mono-num shrink-0 font-semibold text-ink">{formatRupiah(effectiveHpp)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="min-w-0 text-ink-muted">Harga bersih pembeli</dt>
          <dd className="font-mono-num shrink-0 font-semibold text-ink">{formatRupiah(hargaSetelahPromo)}</dd>
        </div>
      </dl>
    </aside>
  );
}
