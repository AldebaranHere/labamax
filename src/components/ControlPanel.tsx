import type { CSSProperties } from 'react';
import { BadgePercent, Package } from 'lucide-react';
import {
  calculateEffectiveHpp,
  calculateHargaSetelahPromo,
  formatRupiah,
} from '../lib/core/channel-fees';
import type { BundleQty, SkuInput } from '../lib/core/types';

interface ControlPanelProps {
  sku: SkuInput;
  referencePriceRp: number;
  onChange: (patch: Partial<SkuInput>) => void;
}

function sliderProgressStyle(
  value: number,
  min: number,
  max: number
): CSSProperties {
  const clamped = Math.min(max, Math.max(min, value));
  const pct = max > min ? ((clamped - min) / (max - min)) * 100 : 0;
  return { '--slider-progress': `${pct.toFixed(1)}%` } as CSSProperties;
}

const BUNDLE_OPTIONS: readonly BundleQty[] = [1, 2, 3];

export function ControlPanel({
  sku,
  referencePriceRp,
  onChange,
}: ControlPanelProps) {
  const priceStep = referencePriceRp <= 40000 ? 500 : 1000;
  const minPrice = Math.max(
    5000,
    Math.round((referencePriceRp * 0.5) / priceStep) * priceStep
  );
  const maxPrice = Math.max(
    minPrice + 50000,
    Math.round((Math.max(referencePriceRp, sku.hargaJual) * 1.8) / priceStep) *
      priceStep
  );

  const effectiveHpp = calculateEffectiveHpp(sku);
  const hargaSetelahPromo = calculateHargaSetelahPromo(sku);

  return (
    <aside
      aria-label="Kontrol harga dan biaya"
      className="rounded-lg border border-line bg-surface p-4 sm:p-5"
    >
      <div className="border-b border-line pb-3">
        <h2 className="text-base font-bold text-ink">
          Parameter Harga &amp; Promo
        </h2>
        <p className="mt-0.5 text-xs text-ink-muted">
          Geser slider untuk menguji perubahan margin secara instan.
        </p>
      </div>

      <div className="mt-4 space-y-4">
        {/* Slider 1: Harga Jual */}
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="slider-harga-jual"
              className="text-sm font-semibold text-ink"
            >
              Harga Jual / Unit
            </label>
            <span className="font-mono-num text-sm font-bold text-accent">
              {formatRupiah(sku.hargaJual)}
            </span>
          </div>
          <input
            id="slider-harga-jual"
            type="range"
            min={minPrice}
            max={maxPrice}
            step={priceStep}
            value={sku.hargaJual}
            aria-valuetext={formatRupiah(sku.hargaJual)}
            style={sliderProgressStyle(sku.hargaJual, minPrice, maxPrice)}
            onChange={(e) => onChange({ hargaJual: Number(e.target.value) })}
            className="studio-slider"
          />
          <div className="font-mono-num flex justify-between text-[11px] text-ink-muted">
            <span>{formatRupiah(minPrice)}</span>
            <span>{formatRupiah(maxPrice)}</span>
          </div>
        </div>

        {/* Slider 2: Diskon Promo */}
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="slider-diskon-promo"
              className="text-sm font-semibold text-ink"
            >
              Diskon Promo / Voucher
            </label>
            <span className="font-mono-num text-sm font-bold text-ink">
              {sku.diskonPromoPct}%
            </span>
          </div>
          <input
            id="slider-diskon-promo"
            type="range"
            min={0}
            max={50}
            step={1}
            value={sku.diskonPromoPct}
            aria-valuetext={`${sku.diskonPromoPct} persen`}
            style={sliderProgressStyle(sku.diskonPromoPct, 0, 50)}
            onChange={(e) =>
              onChange({ diskonPromoPct: Number(e.target.value) })
            }
            className="studio-slider"
          />
          <div className="font-mono-num flex justify-between text-[11px] text-ink-muted">
            <span>0%</span>
            <span>50%</span>
          </div>
        </div>

        {/* Slider 3: Kenaikan Bahan Baku */}
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="slider-kenaikan-bahan"
              className="text-sm font-semibold text-ink"
            >
              Kenaikan Bahan Baku
            </label>
            <span className="font-mono-num text-sm font-bold text-ink">
              +{sku.kenaikanBahanPct}%
            </span>
          </div>
          <input
            id="slider-kenaikan-bahan"
            type="range"
            min={0}
            max={40}
            step={1}
            value={sku.kenaikanBahanPct}
            aria-valuetext={`naik ${sku.kenaikanBahanPct} persen`}
            style={sliderProgressStyle(sku.kenaikanBahanPct, 0, 40)}
            onChange={(e) =>
              onChange({ kenaikanBahanPct: Number(e.target.value) })
            }
            className="studio-slider"
          />
          <div className="font-mono-num flex justify-between text-[11px] text-ink-muted">
            <span>0%</span>
            <span>+40%</span>
          </div>
        </div>

        {/* Slider 4: Target Margin */}
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="slider-target-margin"
              className="text-sm font-semibold text-ink"
            >
              Target Margin Bersih
            </label>
            <span className="font-mono-num text-sm font-bold text-ink">
              {sku.targetMarginPct}%
            </span>
          </div>
          <input
            id="slider-target-margin"
            type="range"
            min={5}
            max={50}
            step={1}
            value={sku.targetMarginPct}
            aria-valuetext={`${sku.targetMarginPct} persen`}
            style={sliderProgressStyle(sku.targetMarginPct, 5, 50)}
            onChange={(e) =>
              onChange({ targetMarginPct: Number(e.target.value) })
            }
            className="studio-slider"
          />
          <div className="font-mono-num flex justify-between text-[11px] text-ink-muted">
            <span>5%</span>
            <span>50%</span>
          </div>
        </div>

        {/* Mode Bundling (1x / 2x / 3x pcs) */}
        <div className="border-t border-line pt-4">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
            <Package className="h-4 w-4 text-accent" aria-hidden="true" />
            <span>Mode Bundling</span>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            Memperbesar nilai pesanan untuk menekan rasio biaya tetap per order.
          </p>
          <div
            role="group"
            aria-label="Pilih jumlah bundling"
            className="mt-2 grid grid-cols-3 gap-2"
          >
            {BUNDLE_OPTIONS.map((qty) => {
              const active = sku.bundleQty === qty;
              return (
                <button
                  key={qty}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ bundleQty: qty })}
                  className={`font-mono-num min-h-11 rounded-md border text-sm font-semibold transition-colors ${
                    active
                      ? 'border-accent bg-accent-tint text-accent'
                      : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink'
                  }`}
                >
                  {qty}× pcs
                </button>
              );
            })}
          </div>
        </div>

        {/* Insentif SAPA UMKM Toggle */}
        <div className="rounded-md border border-line bg-subtle p-3">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={sku.sapaUmkmVerified}
              onChange={(e) =>
                onChange({ sapaUmkmVerified: e.target.checked })
              }
              className="mt-1 h-4 w-4 shrink-0 accent-accent"
            />
            <div>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                <BadgePercent
                  className="h-4 w-4 text-accent"
                  aria-hidden="true"
                />
                Insentif SAPA UMKM (-50% Biaya Layanan)
              </span>
              <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                Diskon 50% biaya layanan variabel marketplace untuk produk UMK
                dalam negeri terverifikasi (Permen UMKM No. 3/2026).
              </span>
            </div>
          </label>
        </div>

        {/* Summary footer */}
        <dl className="space-y-1.5 rounded-md border border-line bg-ground p-3 text-xs">
          <div className="flex justify-between gap-2">
            <dt className="text-ink-muted">
              HPP efektif ({sku.bundleQty}× pcs)
            </dt>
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
      </div>
    </aside>
  );
}
