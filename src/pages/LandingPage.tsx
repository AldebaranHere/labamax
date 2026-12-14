import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { evaluateChannel, formatRupiah } from '../lib/core/channel-fees';
import type { ChannelEvaluation, ChannelRule } from '../lib/core/types';
import { SKU_PRESETS } from '../lib/storage/demo-store';
import { ProfitBar, ProfitLegend } from '../components/ProfitBar';

interface LandingPageProps {
  channelRules: ChannelRule[];
  onOpenStudio: () => void;
  onOpenSimulation: () => void;
}

const PROMO_STEPS = [0, 10, 20] as const;

function statusBadge(status: ChannelEvaluation['status']) {
  if (status === 'RUGI_KRITIS')
    return <span className="badge badge-danger">Rugi</span>;
  if (status === 'MARGIN_TIPIS')
    return <span className="badge badge-warn">Margin tipis</span>;
  return <span className="badge badge-safe">Aman</span>;
}

function ChannelRow({ ev, highlight }: { ev: ChannelEvaluation; highlight?: boolean }) {
  const isLoss = ev.labaBersih <= 0;
  return (
    <div className="py-4 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-ink">{ev.channelName}</h3>
            {statusBadge(ev.status)}
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            Potongan{' '}
            <span className="font-mono-num text-ink">
              {formatRupiah(ev.totalPotongan)}
            </span>{' '}
            · margin{' '}
            <span className="font-mono-num text-ink">
              {ev.marginPct.toFixed(1)}%
            </span>
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p
            className={`font-mono-num text-2xl font-semibold tracking-tight ${
              isLoss ? 'text-danger-fg' : highlight ? 'text-accent' : 'text-ink'
            }`}
          >
            {formatRupiah(ev.labaBersihPerUnit)}
          </p>
          <p className="text-[11px] text-ink-muted">laba bersih / unit</p>
        </div>
      </div>
      <div className="mt-3">
        <ProfitBar
          grossRp={ev.hargaKotorOrder}
          hppRp={ev.effectiveHpp}
          promoRp={ev.hargaKotorOrder - ev.hargaSetelahPromo}
          feesRp={ev.totalPotongan}
          labaRp={ev.labaBersih}
        />
      </div>
    </div>
  );
}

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
    <main>
      {/* Hero */}
      <section
        aria-label="Ringkasan produk dan pratinjau interaktif"
        className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-12 lg:gap-14 lg:pb-24 lg:pt-24"
      >
        <div className="lg:col-span-6">
          <h1 className="display text-[2.6rem] text-ink sm:text-6xl lg:text-[4.25rem]">
            Hitung laba bersih sebelum promo{' '}
            <span className="text-accent">
              memakannya<span className="-ml-[0.08em]">.</span>
            </span>
          </h1>

          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-ink-muted">
            Komisi, biaya layanan, PPh 22, dan voucher dipotong dari setiap
            penjualan. LABAMAX menghitungnya per kanal dalam Rupiah bulat, lalu
            menguji harga Anda pada 300 pembeli simulasi.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              type="button"
              onClick={onOpenStudio}
              className="btn btn-primary h-12 px-5 text-[15px]"
            >
              Buka Studio Margin
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenSimulation}
              className="btn btn-ghost h-12 px-3 text-[15px] text-ink"
            >
              Coba simulasi 300 pembeli
            </button>
          </div>

          <p className="mt-6 text-sm text-ink-muted">
            Gratis, tanpa login. Data tetap di browser Anda.
          </p>
        </div>

        {/* Signature: where your Rp 90.000 goes */}
        <div className="lg:col-span-6">
          <div className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-ink-muted">
                  Batik Tulis Lokal · HPP{' '}
                  <span className="font-mono-num">Rp 62.000</span>
                </p>
                <h2 className="heading mt-1 text-lg text-ink sm:text-xl">
                  Ke mana{' '}
                  <span className="font-mono-num">Rp 90.000</span> Anda pergi?
                </h2>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div
                className="seg"
                role="group"
                aria-label="Diskon promo pratinjau"
              >
                {PROMO_STEPS.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    aria-pressed={previewPromoPct === pct}
                    onClick={() => setPreviewPromoPct(pct)}
                    className="seg-item min-w-[4.5rem] tabular-nums"
                  >
                    {pct === 0 ? 'Tanpa promo' : `Promo ${pct}%`}
                  </button>
                ))}
              </div>

              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  role="switch"
                  checked={previewSapa}
                  onChange={(e) => setPreviewSapa(e.target.checked)}
                  className="switch"
                />
                SAPA UMKM −50%
              </label>
            </div>

            <div className="mt-6 divide-y divide-line">
              <ChannelRow ev={tokpedEval} />
              <ChannelRow ev={directEval} highlight />
            </div>

            <ProfitLegend className="mt-5" />

            <p
              className="mt-4 flex flex-wrap items-baseline justify-between gap-2 rounded-[10px] bg-accent-tint px-4 py-3 text-sm text-safe-fg"
              aria-live="polite"
            >
              <span>Jual langsung via QRIS menyisakan lebih banyak</span>
              <strong className="font-mono-num text-base font-semibold">
                {profitGapRp >= 0 ? '+' : ''}
                {formatRupiah(profitGapRp)} / unit
              </strong>
            </p>
          </div>
        </div>
      </section>

      {/* What it does */}
      <section
        aria-label="Tiga alat utama LABAMAX"
        className="border-t border-line bg-surface"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <h2 className="display max-w-2xl text-3xl text-ink sm:text-4xl">
            Tiga alat untuk satu keputusan: harga berapa yang aman?
          </h2>

          <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-3">
            {[
              {
                title: 'Studio margin per kanal',
                body: 'Tokopedia/TikTok Shop, Shopee, GoFood, dan QRIS berdampingan. Setiap potongan dihitung sampai Rupiah terakhir, termasuk plafon biaya layanan dan PPh 22.',
                cta: 'Buka studio',
                onClick: onOpenStudio,
              },
              {
                title: 'Penjaga anti-rugi',
                body: 'Saat promo menekan laba di bawah target, LABAMAX memberi tahu dan menyarankan harga aman. Satu klik untuk menerapkannya.',
                cta: 'Lihat penjaga',
                onClick: onOpenStudio,
              },
              {
                title: 'Uji 300 pembeli',
                body: 'Empat segmen pembeli Indonesia bereaksi pada harga Anda. Temukan harga dengan laba bersih tertinggi, bukan omzet tertinggi.',
                cta: 'Jalankan simulasi',
                onClick: onOpenSimulation,
              },
            ].map((item) => (
              <article key={item.title} className="border-t-2 border-ink pt-5">
                <h3 className="heading text-lg text-ink">{item.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
                  {item.body}
                </p>
                <button
                  type="button"
                  onClick={item.onClick}
                  className="group mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent"
                >
                  {item.cta}
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Methodology */}
      <footer className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 text-sm leading-relaxed text-ink-muted md:grid-cols-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Konteks UMKM &amp; ekonomi kreatif (SDG 8)
            </h2>
            <p className="mt-2">
              Data BPS mencatat UMKM menyerap sebagian besar tenaga kerja
              nasional, tetapi margin usaha mikro mudah tergerus potongan kanal
              digital. Opsi SAPA UMKM (−50%) merujuk pada Permen UMKM No. 3
              Tahun 2026 tentang dukungan potongan biaya layanan untuk produk
              UMK dalam negeri terverifikasi.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Transparansi metodologi
            </h2>
            <p className="mt-2">
              Tarif bawaan mengikuti struktur biaya publik marketplace Indonesia
              2026 dan bisa Anda ubah lewat <em>Edit Tarif Kanal</em>. Mesin 300
              pembeli dan rentang P10/P50/P90 adalah simulator sensitivitas
              harga yang deterministik, bukan jaminan volume penjualan.
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
