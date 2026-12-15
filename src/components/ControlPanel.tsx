import {
  calculateEffectiveHpp,
  calculateHargaSetelahPromo,
  formatRupiah,
} from '../lib/core/channel-fees';
import type { BundleQty, SkuInput } from '../lib/core/types';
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
  const minPrice = Math.max(
    5000,
    Math.round((referencePriceRp * 0.5) / priceStep) * priceStep
  );
  const maxPrice = Math.max(
    minPrice + 50000,
    Math.round((Math.max(referencePriceRp, hargaJual) * 1.8) / priceStep) *
      priceStep
  );
  return { priceStep, minPrice, maxPrice };
}

export function ControlPanel({
  sku,
  referencePriceRp,
  onChange,
}: ControlPanelProps) {
  const { priceStep, minPrice, maxPrice } = priceRange(
    referencePriceRp,
    sku.hargaJual
  );

  const effectiveHpp = calculateEffectiveHpp(sku);
  const hargaSetelahPromo = calculateHargaSetelahPromo(sku);

  return (
    <aside aria-label="Kontrol harga dan biaya" className="card p-5">
      <h2 className="heading text-base text-ink">Parameter harga &amp; promo</h2>
      <p className="mt-0.5 text-[13px] text-ink-muted">
        Geser, dan lihat labamu berubah seketika.
      </p>

      <div className="mt-5 space-y-4">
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
          label="Diskon promo / voucher"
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

      <div className="mt-5 border-t border-line pt-5">
        <div className="flex items-baseline justify-between gap-2">
          <span id="bundle-label" className="text-sm font-medium text-ink">
            Mode bundling
          </span>
          <span className="text-xs text-ink-muted">isi per pesanan</span>
        </div>
        <div
          role="group"
          aria-labelledby="bundle-label"
          className="seg mt-2 flex w-full"
        >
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
        <p className="mt-2 text-xs leading-relaxed text-ink-muted">
          Pesanan lebih besar menekan rasio biaya tetap per order.
        </p>
      </div>

      <label className="mt-5 flex cursor-pointer items-start justify-between gap-4 rounded-[10px] border border-line bg-ground p-3.5 transition-colors hover:border-line-strong has-[:checked]:border-accent/40 has-[:checked]:bg-accent-tint">
        <span>
          <span className="flex items-center gap-2 text-sm font-semibold text-ink">
            Insentif SAPA UMKM
            <SapaInfo />
          </span>
          <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
            Biaya layanan variabel −50% untuk produk UMK dalam negeri
            terverifikasi (Permen UMKM No. 3/2026).
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={sku.sapaUmkmVerified}
          onChange={(e) => onChange({ sapaUmkmVerified: e.target.checked })}
          className="switch mt-0.5"
        />
      </label>

      <dl className="mt-5 space-y-2 border-t border-line pt-4 text-[13px]">
        <div className="flex justify-between gap-2">
          <dt className="text-ink-muted">HPP efektif ({sku.bundleQty}× pcs)</dt>
          <dd className="font-mono-num font-semibold text-ink">
            {formatRupiah(effectiveHpp)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-ink-muted">Harga tayang setelah promo</dt>
          <dd className="font-mono-num font-semibold text-ink">
            {formatRupiah(hargaSetelahPromo)}
          </dd>
        </div>
      </dl>
    </aside>
  );
}
