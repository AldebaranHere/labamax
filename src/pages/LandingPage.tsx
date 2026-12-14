import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgePercent,
  Calculator,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { evaluateChannel, formatRupiah } from '../lib/core/channel-fees';
import type { ChannelRule } from '../lib/core/types';
import { SKU_PRESETS } from '../lib/storage/demo-store';

interface LandingPageProps {
  channelRules: ChannelRule[];
  onOpenStudio: () => void;
  onOpenSimulation: () => void;
}

const PROMO_STEPS = [0, 10, 20] as const;

export function LandingPage({
  channelRules,
  onOpenStudio,
  onOpenSimulation,
}: LandingPageProps) {
  const [previewPromoPct, setPreviewPromoPct] = useState<number>(10);
  const [previewSapa, setPreviewSapa] = useState<boolean>(false);

  const batikBase = SKU_PRESETS[0].sku;

  const { tokpedEval, directEval } = useMemo(() => {
    const sku = {
      ...batikBase,
      diskonPromoPct: previewPromoPct,
      sapaUmkmVerified: previewSapa,
    };
    const tokpedRule =
      channelRules.find((r) => r.id === 'tokopedia') ?? channelRules[0];
    const directRule =
      channelRules.find((r) => r.id === 'direct') ??
      channelRules[channelRules.length - 1];

    return {
      tokpedEval: evaluateChannel(sku, tokpedRule),
      directEval: evaluateChannel(sku, directRule),
    };
  }, [batikBase, channelRules, previewPromoPct, previewSapa]);

  const profitGapRp = directEval.labaBersihPerUnit - tokpedEval.labaBersihPerUnit;

  return (
    <main className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 sm:py-12">
      {/* Product-First Hero */}
      <section
        aria-label="Ringkasan produk dan pratinjau interaktif"
        className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10"
      >
        <div className="space-y-5 lg:col-span-6 lg:pt-2">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
            Hitung laba bersih tiap kanal sebelum promo menggerus margin UMKM
            Anda.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-ink-muted">
            Komisi marketplace, biaya layanan dinamis, PPh Pasal 22, dan voucher
            promo sering membuat produk laris tetap merugi di akhir bulan.
            LABAMAX membandingkan potongan integer-Rupiah lintas kanal dan
            menguji harga Anda pada 300 pembeli simulasi — langsung di browser,
            tanpa login.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenStudio}
              className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-bold text-white transition-transform hover:bg-accent-hover active:scale-[0.96]"
            >
              <span>Buka Studio Margin</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenSimulation}
              className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-line-strong bg-surface px-4 py-3 text-sm font-semibold text-ink transition-colors hover:bg-subtle active:scale-[0.96]"
            >
              <span>Coba Simulasi 300 Pembeli</span>
            </button>
          </div>

          <dl className="grid grid-cols-3 gap-3 border-t border-line pt-5">
            <div>
              <dt className="text-xs text-ink-muted">Akurasi Hitung</dt>
              <dd className="font-mono-num mt-0.5 text-sm font-bold text-ink">
                Integer Rp
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Kanal Digital</dt>
              <dd className="font-mono-num mt-0.5 text-sm font-bold text-ink">
                4 Kanal 2026
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Uji Elastisitas</dt>
              <dd className="font-mono-num mt-0.5 text-sm font-bold text-ink">
                300 Pembeli
              </dd>
            </div>
          </dl>
        </div>

        {/* Live Interactive Rp 90.000 Batik Tulis Fee-Squeeze Preview */}
        <div className="rounded-xl border border-line bg-surface p-4 sm:p-5 lg:col-span-6">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-3">
            <div>
              <h2 className="text-sm font-bold text-ink">
                Pratinjau Langsung: Batik Tulis Lokal (Rp 90.000)
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                HPP Rp 62.000 (bahan + kemasan + operasional) · Target margin 20%
              </p>
            </div>
            <span
              className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-bold ${
                tokpedEval.status === 'RUGI_KRITIS'
                  ? 'bg-danger-bg text-danger-fg'
                  : tokpedEval.status === 'MARGIN_TIPIS'
                    ? 'bg-warn-bg text-warn-fg'
                    : 'bg-safe-bg text-safe-fg'
              }`}
            >
              {tokpedEval.status === 'RUGI_KRITIS'
                ? 'Rugi Kritis'
                : tokpedEval.status === 'MARGIN_TIPIS'
                  ? 'Margin Tipis'
                  : 'Margin Aman'}
            </span>
          </div>

          {/* Interactive mini controls */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-subtle p-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-ink-muted">
                Promo:
              </span>
              {PROMO_STEPS.map((pct) => {
                const active = previewPromoPct === pct;
                return (
                  <button
                    key={pct}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPreviewPromoPct(pct)}
                    className={`font-mono-num min-h-11 rounded-md border px-3 py-1.5 text-xs font-bold transition-colors ${
                      active
                        ? 'border-accent bg-accent-tint text-accent'
                        : 'border-line bg-surface text-ink hover:border-line-strong'
                    }`}
                  >
                    {pct}%
                  </button>
                );
              })}
            </div>

            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink">
              <input
                type="checkbox"
                checked={previewSapa}
                onChange={(e) => setPreviewSapa(e.target.checked)}
                className="h-4 w-4 accent-accent"
              />
              <BadgePercent
                className="h-4 w-4 text-accent"
                aria-hidden="true"
              />
              <span>SAPA UMKM (-50%)</span>
            </label>
          </div>

          {/* Side-by-side comparison */}
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-line bg-ground p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-bold text-ink">
                  Tokopedia / TikTok Shop
                </h3>
                <span
                  className={`font-mono-num text-xs font-bold ${
                    tokpedEval.labaBersih <= 0
                      ? 'text-danger-fg'
                      : tokpedEval.status === 'MARGIN_TIPIS'
                        ? 'text-warn-fg'
                        : 'text-safe-fg'
                  }`}
                >
                  {tokpedEval.marginPct.toFixed(1)}%
                </span>
              </div>

              <p
                className={`font-mono-num mt-1 text-xl font-extrabold ${
                  tokpedEval.labaBersih <= 0 ? 'text-danger-fg' : 'text-ink'
                }`}
              >
                {formatRupiah(tokpedEval.labaBersihPerUnit)}
                <span className="ml-1 text-xs font-medium text-ink-muted">
                  / unit
                </span>
              </p>

              <dl className="mt-2.5 space-y-1 border-t border-line pt-2 text-xs">
                <div className="flex justify-between gap-2 text-ink-muted">
                  <dt>Harga setelah promo</dt>
                  <dd className="font-mono-num text-ink">
                    {formatRupiah(tokpedEval.hargaSetelahPromo)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 text-ink-muted">
                  <dt>Total potongan kanal</dt>
                  <dd className="font-mono-num font-semibold text-danger-fg">
                    -{formatRupiah(tokpedEval.totalPotongan)}
                  </dd>
                </div>
                {tokpedEval.sapaSavingsRp > 0 && (
                  <div className="flex justify-between gap-2 rounded bg-accent-tint px-1.5 py-0.5 font-semibold text-accent">
                    <dt>Hemat SAPA (-50%)</dt>
                    <dd className="font-mono-num">
                      +{formatRupiah(tokpedEval.sapaSavingsRp)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-2 text-ink-muted">
                  <dt>Harga aman min (20%)</dt>
                  <dd className="font-mono-num font-semibold text-ink">
                    {formatRupiah(tokpedEval.hargaAmanMinimum)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg border border-accent/40 bg-accent-tint/50 p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-bold text-ink">
                  Jual Langsung (Direct QRIS)
                </h3>
                <span className="font-mono-num text-xs font-bold text-safe-fg">
                  {directEval.marginPct.toFixed(1)}%
                </span>
              </div>

              <p className="font-mono-num mt-1 text-xl font-extrabold text-accent">
                {formatRupiah(directEval.labaBersihPerUnit)}
                <span className="ml-1 text-xs font-medium text-ink-muted">
                  / unit
                </span>
              </p>

              <dl className="mt-2.5 space-y-1 border-t border-line pt-2 text-xs">
                <div className="flex justify-between gap-2 text-ink-muted">
                  <dt>Harga setelah promo</dt>
                  <dd className="font-mono-num text-ink">
                    {formatRupiah(directEval.hargaSetelahPromo)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 text-ink-muted">
                  <dt>MDR QRIS (0,7%)</dt>
                  <dd className="font-mono-num text-ink">
                    -{formatRupiah(directEval.totalPotongan)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 text-ink-muted">
                  <dt>Selisih laba vs marketplace</dt>
                  <dd className="font-mono-num font-bold text-accent">
                    +{formatRupiah(profitGapRp)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Pillar Product Overview */}
      <section aria-label="Tiga pilar utama LABAMAX" className="space-y-4">
        <div className="max-w-2xl">
          <h2 className="text-xl font-extrabold tracking-tight text-ink">
            Dirancang khusus untuk realitas biaya jualan UMKM Indonesia
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Bukan sekadar kalkulator persentase kasar — seluruh perhitungan
            deterministik, transparan, dan bisa langsung diubah sesuai kategori
            toko Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <article className="rounded-xl border border-line bg-surface p-5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent-tint text-accent">
              <Calculator className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-base font-bold text-ink">
              Kalkulator Margin Integer-Rupiah
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              Membandingkan Tokopedia/TikTok Shop, Shopee, GoFood/ShopeeFood,
              dan Direct QRIS berdampingan lengkap dengan batas plafon biaya
              dinamis (maks Rp 60.000/item) dan PPh Pasal 22.
            </p>
          </article>

          <article className="rounded-xl border border-line bg-surface p-5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent-tint text-accent">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-base font-bold text-ink">
              Guardrail Anti-Rugi &amp; SAPA UMKM 2026
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              Peringatan otomatis saat promo menekan laba di bawah target,
              tombol 1-klik <em>Harga Aman Minimum</em>, simulasi bundling
              1×/2×/3×, dan diskon 50% biaya layanan Permen UMKM No. 3/2026.
            </p>
          </article>

          <article className="rounded-xl border border-line bg-surface p-5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent-tint text-accent">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-base font-bold text-ink">
              Stress-Test 300 Pembeli &amp; Risiko Monte Carlo
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              Simulasikan respons 4 segmen pembeli Indonesia, temukan Harga
              Optimal berbasis laba bersih (bukan omzet kotor), lihat rentang
              P10/P50/P90, lalu unduh CSV atau cetak laporan A4.
            </p>
          </article>
        </div>
      </section>

      {/* Credible Indonesian Context & Methodology */}
      <footer className="rounded-xl border border-line bg-subtle p-5 text-xs leading-relaxed text-ink-muted">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <h2 className="text-sm font-bold text-ink">
              Konteks UMKM &amp; Ekonomi Kreatif Indonesia (SDG 8)
            </h2>
            <p className="mt-1">
              Data <strong>BPS</strong> mencatat UMKM dan pelaku ekonomi kreatif
              menyerap sebagian besar tenaga kerja nasional, namun margin usaha
              mikro rentan tergerus struktur potongan kanal digital. Opsi{' '}
              <strong>Insentif SAPA UMKM (-50%)</strong> merujuk pada{' '}
              <strong>Permen UMKM No. 3 Tahun 2026</strong> mengenai dukungan
              potongan biaya layanan platform bagi produk UMK dalam negeri
              terverifikasi.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-bold text-ink">
              Transparansi Metodologi
            </h2>
            <p className="mt-1">
              Tarif kanal bawaan mencerminkan struktur biaya publik marketplace
              Indonesia 2026 dan dapat disesuaikan penuh lewat menu{' '}
              <em>Edit Tarif Kanal</em>. Mesin 300 pembeli dan rentang P10/P50/P90
              adalah simulator sensitivitas harga deterministik, bukan jaminan
              volume penjualan aktual.
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
