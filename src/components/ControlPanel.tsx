import { useState, type CSSProperties } from 'react';
import {
  BadgePercent,
  ChevronDown,
  ChevronUp,
  Layers,
  Package,
} from 'lucide-react';
import {
  calculateEffectiveHpp,
  calculateHargaSetelahPromo,
  formatRupiah,
} from '../lib/core/channel-fees';
import type { BundleQty, PromoStack, SkuInput } from '../lib/core/types';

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
  const [promoStackOpen, setPromoStackOpen] = useState<boolean>(
    Boolean(
      (sku.promoStack?.voucherTokoRp ?? 0) > 0 ||
        (sku.promoStack?.affiliatePct ?? 0) > 0 ||
        sku.promoStack?.gratisOngkirXtra === false ||
        sku.sapaUmkmVerified ||
        sku.bundleQty > 1
    )
  );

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

  const promoStack: PromoStack = sku.promoStack ?? {
    voucherTokoRp: 0,
    affiliatePct: 0,
    gratisOngkirXtra: true,
  };

  const updatePromoStack = (patch: Partial<PromoStack>) => {
    onChange({
      promoStack: {
        ...promoStack,
        ...patch,
      },
    });
  };

  const activeAdvancedCount =
    (promoStack.voucherTokoRp > 0 ? 1 : 0) +
    (promoStack.affiliatePct > 0 ? 1 : 0) +
    (promoStack.gratisOngkirXtra === false ? 1 : 0) +
    (sku.sapaUmkmVerified ? 1 : 0) +
    (sku.bundleQty > 1 ? 1 : 0);

  return (
    <aside
      aria-label="Kontrol harga dan biaya"
      className="rounded-xl border border-line bg-surface p-4 sm:p-5"
    >
      <div className="border-b border-line pb-3">
        <h2 className="text-base font-bold text-ink">
          Parameter Harga &amp; Promo
        </h2>
        <p className="mt-0.5 text-xs text-ink-muted">
          Mulai dari 3 tuas utama — buka opsi lanjutan Promo Stack bila perlu.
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
            name="hargaJual"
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
              Diskon Promo / Coret
            </label>
            <span className="font-mono-num text-sm font-bold text-ink">
              {sku.diskonPromoPct}%
            </span>
          </div>
          <input
            id="slider-diskon-promo"
            name="diskonPromoPct"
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

        {/* Slider 3: Target Margin */}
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
            name="targetMarginPct"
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

        {/* Progressive Disclosure: Promo Stack, SAPA UMKM, Bundling & Inflasi Bahan */}
        <div className="rounded-lg border border-line bg-ground">
          <button
            type="button"
            aria-expanded={promoStackOpen}
            onClick={() => setPromoStackOpen((prev) => !prev)}
            className="flex min-h-11 w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-bold text-ink hover:bg-subtle/70"
          >
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>
                Promo Stack, SAPA UMKM &amp; Bundling
                {activeAdvancedCount > 0 ? ` (${activeAdvancedCount} aktif)` : ''}
              </span>
            </span>
            {promoStackOpen ? (
              <ChevronUp className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            ) : (
              <ChevronDown
                className="h-4 w-4 text-ink-muted"
                aria-hidden="true"
              />
            )}
          </button>

          {promoStackOpen && (
            <div className="space-y-4 border-t border-line p-3.5">
              {/* Voucher Toko & Affiliate % */}
              <div className="grid grid-cols-2 gap-2.5">
                <label htmlFor="promo-voucher-toko" className="block">
                  <span className="block text-xs font-semibold text-ink-muted">
                    Voucher Toko (Rp)
                  </span>
                  <input
                    id="promo-voucher-toko"
                    name="voucherTokoRp"
                    type="number"
                    min={0}
                    step={1000}
                    value={promoStack.voucherTokoRp}
                    onChange={(e) =>
                      updatePromoStack({
                        voucherTokoRp: Math.max(
                          0,
                          Math.round(Number(e.target.value) || 0)
                        ),
                      })
                    }
                    className="font-mono-num mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-base text-ink sm:text-sm"
                  />
                </label>

                <label htmlFor="promo-affiliate-pct" className="block">
                  <span className="block text-xs font-semibold text-ink-muted">
                    Affiliate (%)
                  </span>
                  <input
                    id="promo-affiliate-pct"
                    name="affiliatePct"
                    type="number"
                    min={0}
                    max={30}
                    step={1}
                    value={promoStack.affiliatePct}
                    onChange={(e) =>
                      updatePromoStack({
                        affiliatePct: Math.min(
                          30,
                          Math.max(0, Number(e.target.value) || 0)
                        ),
                      })
                    }
                    className="font-mono-num mt-1 min-h-11 w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-base text-ink sm:text-sm"
                  />
                </label>
              </div>

              {/* Gratis Ongkir XTRA */}
              <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={promoStack.gratisOngkirXtra}
                  onChange={(e) =>
                    updatePromoStack({ gratisOngkirXtra: e.target.checked })
                  }
                  className="h-4 w-4 accent-accent"
                />
                <span>Ikut Program Gratis Ongkir XTRA (Shopee +4,5%)</span>
              </label>

              {/* Slider 4: Kenaikan Bahan Baku */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="slider-kenaikan-bahan"
                    className="text-xs font-semibold text-ink"
                  >
                    Kenaikan Bahan Baku
                  </label>
                  <span className="font-mono-num text-xs font-bold text-ink">
                    +{sku.kenaikanBahanPct}%
                  </span>
                </div>
                <input
                  id="slider-kenaikan-bahan"
                  name="kenaikanBahanPct"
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
              </div>

              {/* Mode Bundling */}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <Package
                    className="h-3.5 w-3.5 text-accent"
                    aria-hidden="true"
                  />
                  <span>Mode Bundling (tekan rasio biaya tetap order)</span>
                </div>
                <div
                  role="group"
                  aria-label="Pilih jumlah bundling"
                  className="mt-1.5 grid grid-cols-3 gap-2"
                >
                  {BUNDLE_OPTIONS.map((qty) => {
                    const active = sku.bundleQty === qty;
                    return (
                      <button
                        key={qty}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange({ bundleQty: qty })}
                        className={`font-mono-num min-h-11 rounded-md border text-xs font-semibold transition-colors ${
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
              <div className="rounded-md border border-line bg-surface p-2.5">
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={sku.sapaUmkmVerified}
                    onChange={(e) =>
                      onChange({ sapaUmkmVerified: e.target.checked })
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
                  />
                  <div>
                    <span className="flex items-center gap-1 text-xs font-semibold text-ink">
                      <BadgePercent
                        className="h-3.5 w-3.5 text-accent"
                        aria-hidden="true"
                      />
                      Insentif SAPA UMKM (-50% Biaya Layanan)
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-muted">
                      Permen UMKM No. 3/2026 untuk produk UMK dalam negeri
                      terverifikasi.
                    </span>
                  </div>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Summary footer */}
        <dl className="space-y-1.5 rounded-lg border border-line bg-ground p-3 text-xs">
          <div className="flex justify-between gap-2">
            <dt className="text-ink-muted">
              HPP efektif ({sku.bundleQty}× pcs)
            </dt>
            <dd className="font-mono-num font-semibold text-ink">
              {formatRupiah(effectiveHpp)}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-ink-muted">Harga bersih pembeli</dt>
            <dd className="font-mono-num font-semibold text-ink">
              {formatRupiah(hargaSetelahPromo)}
            </dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}
