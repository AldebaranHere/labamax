import { useMemo, useState } from 'react';
import { ArrowRight, Calculator, ShieldCheck, Users } from 'lucide-react';
import { evaluateChannel, formatRupiah } from '../lib/core/channel-fees';
import type { ChannelEvaluation, ChannelId, ChannelRule } from '../lib/core/types';
import { SKU_PRESETS } from '../lib/storage/demo-store';
import { ChannelAvatar } from '../components/ChannelAvatar';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { SapaInfo } from '../components/SapaInfo';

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
      className={`print-in flex items-baseline justify-between gap-4 py-[0.22em] text-[0.85em] ${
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
    <div className="receipt px-[1.6em] pb-[1.6em] pt-[1.3em]">
      <div className="text-center">
        <p className="text-[0.72em] font-semibold uppercase tracking-[0.18em] text-ink-muted">
          Struk laba
        </p>
        <p className="mt-[0.2em] text-[0.92em] font-semibold text-ink">Batik Tulis Lokal · 1 pcs</p>
        <p className="text-[0.8em] text-ink-muted">via {ev.channelName}</p>
      </div>

      <div className="receipt-rule my-[0.85em]" />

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

        <div className="receipt-rule my-[0.85em]" />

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
            className={`font-mono-num whitespace-nowrap text-[2.25em] font-bold leading-none tracking-[-0.03em] ${
              loss ? 'text-danger-fg' : 'text-ink'
            }`}
          >
            <AnimatedNumber value={ev.labaBersihPerUnit} format={(n) => formatRupiah(n)} />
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

  // What SAPA would add on the channel shown (for the "?" explainer).
  const sapaSavingsRp = useMemo(() => {
    const rule = channelRules.find((r) => r.id === channelId);
    if (!rule) return 0;
    const sku = { ...batikBase, diskonPromoPct: promoPct, sapaUmkmVerified: true };
    return evaluateChannel(sku, rule).sapaSavingsRp;
  }, [batikBase, channelRules, channelId, promoPct]);
  const direct = evals.direct;
  const gap = direct && current ? direct.labaBersihPerUnit - current.labaBersihPerUnit : 0;

  return (
    <main>
      <section className="aurora relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-[clamp(2rem,5svh,4rem)] px-4 pb-[clamp(2rem,7svh,5rem)] pt-[clamp(1rem,3.5svh,2.5rem)] sm:px-6 lg:grid-cols-12 lg:gap-x-10 xl:gap-x-14">
          <div className="lg:col-span-5 lg:pt-[clamp(0rem,4svh,3rem)]">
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

            <h1 className="display mt-[clamp(0.75rem,2.5svh,1.5rem)] text-[length:clamp(2.25rem,min(9vw,8svh),4.5rem)] text-ink">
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

            <p className="mt-[clamp(0.75rem,2.5svh,1.5rem)] max-w-[33rem] text-[length:clamp(0.95rem,2.2svh,1.125rem)] leading-relaxed text-ink-muted">
              Komisi, biaya layanan, ongkir, sampai PPh 22 diam-diam memotong
              setiap penjualan. LABAMAX menghitung semuanya per kanal, lalu
              memberi tahu harga yang aman.
            </p>

            <div className="mt-[clamp(1rem,3.5svh,2rem)] flex flex-wrap items-center gap-3">
              <button type="button" onClick={onOpenStudio} className="btn btn-primary h-12 px-6 text-[15px]">
                Hitung labaku
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={onOpenSimulation} className="btn btn-ghost h-12 px-4 text-[15px] text-ink">
                Coba simulasi 300 pembeli
              </button>
            </div>

            <p className="mt-[clamp(0.5rem,2svh,1.25rem)] text-sm text-ink-muted">
              Gratis. Tanpa daftar. Data tetap di browser kamu.
            </p>
          </div>

          {/* Interactive receipt + control rail */}
          <div className="lg:col-span-7">
            <div
              className="mx-auto max-w-[27rem] lg:mx-0 lg:max-w-none"
              style={{ fontSize: 'clamp(12px, 1.8svh, 16px)' }}
            >
              <div className="mb-[0.9em]">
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

              <div className="flex flex-col gap-[1.4em] lg:flex-row lg:items-end lg:gap-[1.25em]">
                <div className="lg:w-[min(24rem,60%)] lg:shrink-0">
                  <Receipt ev={current} promoPct={promoPct} />
                </div>

                {/* Controls sit beside the total, so cause and effect share one glance */}
                <div className="flex flex-col gap-[0.9em] lg:min-w-0 lg:flex-1 lg:pb-[0.6em]">
                  <div
                    className="seg bg-surface/80 backdrop-blur lg:flex lg:w-full lg:flex-col"
                    role="group"
                    aria-label="Diskon promo"
                  >
                    {PROMO_STEPS.map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        aria-pressed={promoPct === pct}
                        onClick={() => setPromoPct(pct)}
                        className="seg-item tabular-nums lg:items-start"
                      >
                        {pct === 0 ? 'Tanpa promo' : `Promo ${pct}%`}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-[14px] bg-surface/80 px-3 py-[0.35em] shadow-[0_0_0_1px_var(--border-subtle)] backdrop-blur">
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
                    <SapaInfo savingsRp={sapaSavingsRp} channelName={current.shortName} />
                  </div>

                  {channelId !== 'direct' && gap > 0 && (
                    <button
                      type="button"
                      onClick={() => setChannelId('direct')}
                      className="flex w-full items-center justify-between gap-3 rounded-[16px] bg-[#EEF2FF] px-3.5 py-[0.7em] text-left text-sm text-[#3730A3] transition-colors hover:bg-[#E0E7FF]"
                    >
                      <span className="flex items-center gap-3">
                        <ChannelAvatar id="direct" size={30} />
                        <span>
                          <span className="block text-xs text-[#4338CA]">Kalau jual langsung via QRIS</span>
                          <span className="block font-semibold">
                            +<span className="font-mono-num">{formatRupiah(gap)}</span> per unit
                          </span>
                        </span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it helps */}
      <section
        aria-label="Cara LABAMAX membantu"
        className="flex min-h-[calc(100svh-7.5rem)] scroll-mt-[7.5rem] flex-col justify-center bg-surface md:min-h-[calc(100svh-4.25rem)] md:scroll-mt-[4.25rem]"
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-[clamp(1rem,4svh,4rem)] sm:px-6">
          <h2 className="display max-w-4xl text-[length:clamp(1.5rem,min(5vw,5svh),2.75rem)] text-ink">
            Satu pertanyaan, tiga cara menjawabnya:{' '}
            <span className="text-ink-muted">harga berapa yang aman?</span>
          </h2>

          <div className="mt-[clamp(0.9rem,3.5svh,3rem)] grid grid-cols-1 gap-[clamp(0.5rem,1.6svh,1rem)] md:grid-cols-3">
            {[
              {
                Icon: Calculator,
                color: '#047857',
                tint: '#ECFDF5',
                title: 'Bandingkan kanal',
                short: 'Laba bersih tiap kanal, berdampingan sampai Rupiah terakhir.',
                body: 'Lihat laba bersih Tokopedia, Shopee, GoFood, dan QRIS berdampingan. Setiap potongan dihitung sampai Rupiah terakhir.',
                cta: 'Buka studio',
                onClick: onOpenStudio,
              },
              {
                Icon: ShieldCheck,
                color: '#B45309',
                tint: '#FFFBEB',
                title: 'Dijaga dari rugi',
                short: 'Diberi tahu saat promo bikin rugi, lengkap dengan harga amannya.',
                body: 'Kalau promo membuat untungmu tipis atau minus, LABAMAX langsung memberi tahu dan menyarankan harga aman. Cukup satu ketukan.',
                cta: 'Lihat cara kerjanya',
                onClick: onOpenStudio,
              },
              {
                Icon: Users,
                color: '#4338CA',
                tint: '#EEF2FF',
                title: 'Uji ke 300 pembeli',
                short: '300 calon pembeli bereaksi pada hargamu. Cari laba tertinggi.',
                body: 'Mahasiswa, pemburu promo, pelanggan setia, dan pembeli hadiah bereaksi pada hargamu. Cari harga dengan laba tertinggi.',
                cta: 'Jalankan simulasi',
                onClick: onOpenSimulation,
              },
            ].map(({ Icon, color, tint, title, short, body, cta, onClick }) => (
              <article
                key={title}
                className="relative grid grid-cols-[auto_1fr] gap-x-4 rounded-[24px] bg-ground p-[clamp(0.85rem,2.4svh,1.5rem)] shadow-[0_0_0_1px_var(--border-subtle)] transition-shadow duration-150 hover:shadow-[0_0_0_1px_var(--border-strong),0_12px_32px_-16px_rgb(15_23_42/0.18)] md:flex md:flex-col"
              >
                <span
                  aria-hidden="true"
                  className="row-span-3 inline-flex h-[clamp(2.5rem,5.5svh,3rem)] w-[clamp(2.5rem,5.5svh,3rem)] items-center justify-center rounded-[16px]"
                  style={{ backgroundColor: tint, color }}
                >
                  <Icon className="h-6 w-6" strokeWidth={1.75} />
                </span>
                <h3 className="heading text-[length:clamp(1.05rem,2.4svh,1.25rem)] text-ink md:mt-[clamp(0.6rem,2.4svh,1.25rem)]">{title}</h3>
                <p className="mt-1 flex-1 text-[length:clamp(0.85rem,1.9svh,0.95rem)] leading-relaxed text-ink-muted md:mt-2">
                  <span className="md:hidden">{short}</span>
                  <span className="hidden md:inline">{body}</span>
                </p>
                <button
                  type="button"
                  onClick={onClick}
                  className="group mt-[clamp(0.25rem,1.5svh,1.25rem)] inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold after:absolute after:inset-0 after:rounded-[24px] after:content-[''] max-md:m-0 max-md:min-h-0 [@media(max-height:560px)]:m-0 [@media(max-height:560px)]:min-h-0"
                  style={{ color }}
                >
                  <span className="inline-flex items-center gap-1.5 max-md:sr-only [@media(max-height:560px)]:sr-only">
                    {cta}
                    <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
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
