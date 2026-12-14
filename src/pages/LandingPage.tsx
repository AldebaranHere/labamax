import { useMemo, useState } from 'react';
import { ArrowRight, Calculator, ShieldCheck, Users } from 'lucide-react';
import { evaluateChannel, formatRupiah } from '../lib/core/channel-fees';
import type { ChannelEvaluation, ChannelId, ChannelRule } from '../lib/core/types';
import { SKU_PRESETS } from '../lib/storage/demo-store';
import { ChannelAvatar } from '../components/ChannelAvatar';

interface LandingPageProps {
  channelRules: ChannelRule[];
  onOpenStudio: () => void;
  onOpenSimulation: () => void;
}

const PROMO_STEPS = [0, 10, 20] as const;
const RECEIPT_CHANNELS: ChannelId[] = ['tokopedia', 'shopee', 'direct'];

function ReceiptLine({
  label,
  value,
  index,
  tone = 'muted',
}: {
  label: string;
  value: string;
  index: number;
  tone?: 'muted' | 'ink' | 'save';
}) {
  return (
    <div
      className={`print-in flex items-baseline justify-between gap-4 py-1 text-[13px] ${
        tone === 'ink' ? 'text-ink' : tone === 'save' ? 'text-accent' : 'text-ink-muted'
      }`}
      style={{ animationDelay: `${index * 45}ms` }}
    >
      <span className="truncate">{label}</span>
      <span className="font-mono-num shrink-0 text-ink">{value}</span>
    </div>
  );
}

function Receipt({ ev, promoPct }: { ev: ChannelEvaluation; promoPct: number }) {
  const loss = ev.labaBersih <= 0;
  const promoRp = ev.hargaKotorOrder - ev.hargaSetelahPromo;
  let i = 0;
  return (
    <div className="receipt px-6 pb-7 pt-6 sm:px-7">
      <div className="text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
          Struk laba
        </p>
        <p className="mt-1 text-sm font-semibold text-ink">Batik Tulis Lokal · 1 pcs</p>
        <p className="text-xs text-ink-muted">via {ev.channelName}</p>
      </div>

      <div className="receipt-rule my-4" />

      {/* key re-prints the lines whenever channel or promo changes */}
      <div key={`${ev.channelId}-${promoPct}-${ev.totalPotongan}`}>
        <ReceiptLine index={i++} label="Harga jual" value={formatRupiah(ev.hargaKotorOrder)} tone="ink" />
        {promoRp > 0 && (
          <ReceiptLine index={i++} label={`Promo ${promoPct}%`} value={`−${formatRupiah(promoRp)}`} />
        )}
        {ev.breakdown.map((item) => (
          <ReceiptLine
            key={item.id}
            index={i++}
            label={item.label}
            value={
              item.amountRp < 0
                ? `+${formatRupiah(Math.abs(item.amountRp))}`
                : `−${formatRupiah(item.amountRp)}`
            }
            tone={item.isSavings ? 'save' : 'muted'}
          />
        ))}
        <ReceiptLine index={i++} label="Modal (HPP)" value={`−${formatRupiah(ev.effectiveHpp)}`} />

        <div className="receipt-rule my-4" />

        <div
          className="print-in flex items-end justify-between gap-4"
          style={{ animationDelay: `${i * 45 + 60}ms` }}
        >
          <div>
            <p className="text-xs font-semibold text-ink-muted">Masuk ke kantongmu</p>
            <span
              className={`badge mt-1.5 ${
                loss ? 'badge-danger' : ev.status === 'MARGIN_TIPIS' ? 'badge-warn' : 'badge-safe'
              }`}
            >
              {loss ? 'Rugi' : ev.status === 'MARGIN_TIPIS' ? 'Margin tipis' : 'Aman'} ·{' '}
              <span className="font-mono-num">{ev.marginPct.toFixed(1)}%</span>
            </span>
          </div>
          <p
            className={`font-mono-num text-[2.25rem] font-bold leading-none tracking-[-0.03em] ${
              loss ? 'text-danger-fg' : 'text-ink'
            }`}
          >
            {formatRupiah(ev.labaBersihPerUnit)}
          </p>
        </div>
      </div>
    </div>
  );
}

export function LandingPage({
  channelRules,
  onOpenStudio,
  onOpenSimulation,
}: LandingPageProps) {
  const [promoPct, setPromoPct] = useState<number>(10);
  const [sapa, setSapa] = useState<boolean>(false);
  const [channelId, setChannelId] = useState<ChannelId>('tokopedia');

  const batikBase = SKU_PRESETS[0].sku;

  const evals = useMemo(() => {
    const sku = { ...batikBase, diskonPromoPct: promoPct, sapaUmkmVerified: sapa };
    const out = {} as Record<ChannelId, ChannelEvaluation>;
    for (const id of RECEIPT_CHANNELS) {
      const rule = channelRules.find((r) => r.id === id);
      if (rule) out[id] = evaluateChannel(sku, rule);
    }
    return out;
  }, [batikBase, channelRules, promoPct, sapa]);

  const current = evals[channelId] ?? evals.tokopedia;
  const direct = evals.direct;
  const gap = direct && current ? direct.labaBersihPerUnit - current.labaBersihPerUnit : 0;

  return (
    <main>
      <section className="aurora relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 pb-20 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-12 lg:gap-16 lg:pb-28 lg:pt-20">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-surface/80 py-1 pl-1 pr-3 text-xs font-medium text-ink-muted shadow-[0_0_0_1px_var(--border-subtle)] backdrop-blur">
              <span className="flex -space-x-1.5">
                {(['tokopedia', 'shopee', 'gofood', 'direct'] as ChannelId[]).map((id) => (
                  <span key={id} className="rounded-[8px] ring-2 ring-white">
                    <ChannelAvatar id={id} size={22} />
                  </span>
                ))}
              </span>
              Tokopedia, Shopee, GoFood & QRIS
            </div>

            <h1 className="display mt-6 text-[2.75rem] text-ink sm:text-6xl lg:text-[4.5rem]">
              Jualan laris<span className="-ml-[0.1em]">,</span> kok untungnya{' '}
              <span className="relative whitespace-nowrap text-accent">
                tipis
                <svg
                  aria-hidden="true"
                  viewBox="0 0 120 12"
                  preserveAspectRatio="none"
                  className="absolute -bottom-1 left-0 h-3 w-full text-[#F59E0B]"
                >
                  <path d="M2 8 C 30 2, 60 2, 118 7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
              <span className="ml-[0.02em]">?</span>
            </h1>

            <p className="mt-6 max-w-[33rem] text-lg leading-relaxed text-ink-muted">
              Komisi, biaya layanan, ongkir, sampai PPh 22 diam-diam memotong
              setiap penjualan. LABAMAX menghitung semuanya per kanal, lalu
              memberi tahu harga yang aman.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" onClick={onOpenStudio} className="btn btn-primary h-12 px-6 text-[15px]">
                Hitung labaku
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={onOpenSimulation} className="btn btn-ghost h-12 px-4 text-[15px] text-ink">
                Coba simulasi 300 pembeli
              </button>
            </div>

            <p className="mt-5 text-sm text-ink-muted">
              Gratis. Tanpa daftar. Data tetap di browser kamu.
            </p>
          </div>

          {/* Interactive receipt */}
          <div className="lg:col-span-6">
            <div className="mx-auto max-w-[27rem]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="seg bg-surface/80 backdrop-blur" role="tablist" aria-label="Pilih kanal struk">
                  {RECEIPT_CHANNELS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={channelId === id}
                      onClick={() => setChannelId(id)}
                      className="seg-item flex-row gap-1.5"
                    >
                      <ChannelAvatar id={id} size={18} />
                      {evals[id]?.shortName === 'Direct QRIS' ? 'QRIS' : evals[id]?.shortName}
                    </button>
                  ))}
                </div>
              </div>

              <Receipt ev={current} promoPct={promoPct} />

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                <div className="seg bg-surface/80 backdrop-blur" role="group" aria-label="Diskon promo">
                  {PROMO_STEPS.map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      aria-pressed={promoPct === pct}
                      onClick={() => setPromoPct(pct)}
                      className="seg-item tabular-nums"
                    >
                      {pct === 0 ? 'Tanpa promo' : `Promo ${pct}%`}
                    </button>
                  ))}
                </div>
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                  <input
                    type="checkbox"
                    role="switch"
                    checked={sapa}
                    onChange={(e) => setSapa(e.target.checked)}
                    className="switch"
                  />
                  SAPA UMKM −50%
                </label>
              </div>

              {channelId !== 'direct' && gap > 0 && (
                <button
                  type="button"
                  onClick={() => setChannelId('direct')}
                  className="mt-4 flex w-full items-center justify-between gap-3 rounded-[16px] bg-[#EEF2FF] px-4 py-3 text-left text-sm text-[#3730A3] transition-colors hover:bg-[#E0E7FF]"
                >
                  <span className="flex items-center gap-3">
                    <ChannelAvatar id="direct" size={32} />
                    <span>
                      <span className="block text-xs text-[#4338CA]">Kalau jual langsung via QRIS</span>
                      <span className="block font-semibold">
                        kamu dapat <span className="font-mono-num">+{formatRupiah(gap)}</span> lebih per unit
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* How it helps */}
      <section aria-label="Cara LABAMAX membantu" className="bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="display max-w-2xl text-3xl text-ink sm:text-[2.75rem]">
            Satu pertanyaan, tiga cara menjawabnya:{' '}
            <span className="text-ink-muted">harga berapa yang aman?</span>
          </h2>

          <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                Icon: Calculator,
                color: '#047857',
                tint: '#ECFDF5',
                title: 'Bandingkan kanal',
                body: 'Lihat laba bersih Tokopedia, Shopee, GoFood, dan QRIS berdampingan. Setiap potongan dihitung sampai Rupiah terakhir.',
                cta: 'Buka studio',
                onClick: onOpenStudio,
              },
              {
                Icon: ShieldCheck,
                color: '#B45309',
                tint: '#FFFBEB',
                title: 'Dijaga dari rugi',
                body: 'Kalau promo membuat untungmu tipis atau minus, LABAMAX langsung memberi tahu dan menyarankan harga aman. Cukup satu ketukan.',
                cta: 'Lihat cara kerjanya',
                onClick: onOpenStudio,
              },
              {
                Icon: Users,
                color: '#4338CA',
                tint: '#EEF2FF',
                title: 'Uji ke 300 pembeli',
                body: 'Mahasiswa, pemburu promo, pelanggan setia, dan pembeli hadiah bereaksi pada hargamu. Cari harga dengan laba tertinggi.',
                cta: 'Jalankan simulasi',
                onClick: onOpenSimulation,
              },
            ].map(({ Icon, color, tint, title, body, cta, onClick }) => (
              <article key={title} className="flex flex-col rounded-[24px] bg-ground p-6 shadow-[0_0_0_1px_var(--border-subtle)]">
                <span
                  aria-hidden="true"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-[16px]"
                  style={{ backgroundColor: tint, color }}
                >
                  <Icon className="h-6 w-6" strokeWidth={1.75} />
                </span>
                <h3 className="heading mt-5 text-xl text-ink">{title}</h3>
                <p className="mt-2 flex-1 text-[15px] leading-relaxed text-ink-muted">{body}</p>
                <button
                  type="button"
                  onClick={onClick}
                  className="group mt-5 inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold"
                  style={{ color }}
                >
                  {cta}
                  <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 text-sm leading-relaxed text-ink-muted md:grid-cols-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">Untuk UMKM & ekonomi kreatif (SDG 8)</h2>
            <p className="mt-2">
              Data BPS mencatat UMKM menyerap sebagian besar tenaga kerja
              nasional, tetapi margin usaha mikro mudah tergerus potongan kanal
              digital. Opsi SAPA UMKM (−50%) merujuk pada Permen UMKM No. 3
              Tahun 2026 tentang dukungan potongan biaya layanan untuk produk
              UMK dalam negeri terverifikasi.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-ink">Cara kami menghitung</h2>
            <p className="mt-2">
              Tarif bawaan mengikuti struktur biaya publik marketplace Indonesia
              2026 dan bisa kamu ubah lewat <em>Edit Tarif Kanal</em>. Mesin 300
              pembeli dan rentang P10/P50/P90 adalah simulator sensitivitas
              harga yang deterministik, bukan jaminan volume penjualan.
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
