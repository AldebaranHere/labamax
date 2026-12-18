import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUpRight, Calculator, Compass, Presentation } from 'lucide-react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { PitchDeck } from '../components/PitchDeck';
import labamaxTypeLogo from '../Labamax Type.svg';
import { TestimonialsSection } from '../components/TestimonialsSection';
import { ScrollRevealText } from '../components/ScrollRevealText';
import { simulateBuyers } from '../lib/core/buyer-simulator';
import { evaluateAllChannels, evaluateChannel, formatRupiah } from '../lib/core/channel-fees';
import { applyKloterToSku } from '../lib/core/kloter-engine';
import { buildPitchDeck } from '../data/pitch-deck';
import type { ChannelRule, KloterBatch, PriceSweepPoint } from '../lib/core/types';
import { formatPct } from '../lib/ui/status';
import { smoothScrollToElement } from '../lib/ui/motion';
import { SKU_PRESETS } from '../lib/storage/demo-store';

interface LandingPageProps {
  channelRules: ChannelRule[];
  kloters: KloterBatch[];
  onOpenStudio: () => void;
  onOpenKloter: () => void;
  onOpenSimulation: () => void;
  onStartTour?: () => void;
}

const PROMO_STEPS = [0, 10, 20] as const;
const rp = (n: number) => formatRupiah(n);
const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

export function LandingPage({
  channelRules,
  kloters,
  onOpenStudio,
  onOpenKloter,
  onOpenSimulation,
  onStartTour,
}: LandingPageProps) {
  const [promoPct, setPromoPct] = useState<number>(10);
  const [sapa, setSapa] = useState<boolean>(false);

  // Headline highlights further down the page sweep in when they scroll into view
  useEffect(() => {
    const marks = Array.from(document.querySelectorAll<HTMLElement>('.hl-mark-late'));
    if (!('IntersectionObserver' in window)) {
      marks.forEach((m) => m.classList.add('is-seen'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-seen');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.6 }
    );
    marks.forEach((m) => io.observe(m));
    return () => io.disconnect();
  }, []);

  const preset = SKU_PRESETS[0];
  const base = preset.sku;
  const tokpedRule = channelRules.find((r) => r.id === 'tokopedia') ?? channelRules[0];

  // Live receipt (reacts to the chips)
  const ev = useMemo(
    () => evaluateChannel({ ...base, diskonPromoPct: promoPct, sapaUmkmVerified: sapa }, tokpedRule),
    [base, tokpedRule, promoPct, sapa]
  );
  const diskonRp = ev.hargaKotorOrder - ev.hargaSetelahPromo;
  const masukRekening = ev.hargaSetelahPromo - ev.totalPotongan;

  // Fixed story scenario (preset as shipped) so the paragraph never contradicts itself
  const story = useMemo(() => evaluateChannel(base, tokpedRule), [base, tokpedRule]);
  const sim = useMemo(() => simulateBuyers(base, tokpedRule, preset.referencePriceRp), [base, tokpedRule, preset]);
  const kloter = kloters.find((k) => k.linkedPresetId === preset.id) ?? kloters[0];

  // "Meet LABAMAX" deck: same engines, same demo product, so numbers agree with the app
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [receiptFocused, setReceiptFocused] = useState(false);
  const deck = useMemo(() => {
    const kloterEv = kloter ? evaluateChannel(applyKloterToSku(base, kloter), tokpedRule) : null;
    const shockPct = 10;
    const shock = evaluateChannel({ ...base, kenaikanBahanPct: shockPct }, tokpedRule);
    return buildPitchDeck({
      productName: preset.label,
      channelName: story.channelName,
      hargaJual: base.hargaJual,
      diskonPromoRp: story.hargaKotorOrder - story.hargaSetelahPromo,
      hargaSetelahPromo: story.hargaSetelahPromo,
      modalRp: story.effectiveHpp,
      potongan: story.breakdown.filter((b) => !b.isSavings && b.amountRp > 0),
      totalPotongan: story.totalPotongan,
      labaBersihPerUnit: story.labaBersihPerUnit,
      marginPct: story.marginPct,
      maxAdSpendRp: story.maxAdSpendRp,
      hargaAman: story.hargaAmanMinimum,
      targetMarginPct: base.targetMarginPct,
      optimalMarginPct: evaluateChannel({ ...base, hargaJual: sim.optimalPricePoint.hargaJual }, tokpedRule).marginPct,
      channels: evaluateAllChannels(base, channelRules).map((c) => ({
        name: c.shortName,
        labaPerUnit: c.labaBersihPerUnit,
        marginPct: c.marginPct,
      })),
      sim: {
        buyers: sim.totalBuyers,
        sweep: sim.priceSweep.map((p) => ({ harga: p.hargaJual, profit: p.totalNetProfitRp })),
        current: { harga: sim.hargaJual, profit: sim.totalNetProfitRp },
        optimal: {
          harga: sim.optimalPricePoint.hargaJual,
          profit: sim.optimalPricePoint.totalNetProfitRp,
          converted: sim.optimalPricePoint.convertedBuyers,
        },
      },
      shock: { pct: shockPct, labaPerUnit: shock.labaBersihPerUnit, marginPct: shock.marginPct },
      kloter:
        kloter && kloterEv
          ? {
            name: kloter.namaBarang,
            kecamatan: kloter.kecamatan,
            satuan: kloter.satuan,
            eceran: kloter.hargaEceranUnit,
            grosir: kloter.hargaGrosirUnit,
            joined: kloter.currentJoinedQty,
            moq: kloter.moqTarget,
            marginAfterPct: kloterEv.marginPct,
          }
          : null,
    });
  }, [base, tokpedRule, channelRules, preset, story, sim, kloter]);

  const ratePct = (ruleId: string, feeId: string) => {
    const v = channelRules.find((r) => r.id === ruleId)?.fees.find((f) => f.id === feeId)?.ratePct;
    return v === undefined ? null : `${String(v).replace('.', ',')}%`;
  };
  const floatTags = [
    { label: 'Komisi Tokopedia', value: ratePct('tokopedia', 'platform_commission'), pos: 'left-0 top-10', depth: 34, fd: '0s' },
    { label: 'Komisi GoFood', value: ratePct('gofood', 'food_commission'), pos: 'left-10 top-56', depth: -26, fd: '1.5s' },
    { label: 'QRIS', value: ratePct('direct', 'qris_mdr'), pos: 'right-4 top-16', depth: -38, fd: '0.8s' },
    { label: 'SAPA UMKM', value: '−50% biaya layanan', pos: 'right-0 top-60', depth: 24, fd: '2.2s' },
  ].filter((t) => t.value !== null);

  const storyText = `Kemeja batik ${rp(base.hargaJual)} di Tokopedia. Setelah diskon dan potongan, sisa ${rp(story.labaBersihPerUnit)}. Belum termasuk iklan.`;


  return (
    <main className="pb-28 md:pb-0">
      {/* ------------------------------------------------------------ Hero */}
      <section aria-label="Pembuka" className="relative overflow-hidden pt-12 sm:pt-20">
        <span
          aria-hidden="true"
          data-depth="-40"
          className="pointer-events-none absolute inset-x-0 top-4 select-none text-center font-display text-[34vw] font-extrabold leading-none tracking-[-0.07em] text-midnight/[0.03] sm:top-0 lg:text-[24rem]"
        >
          laba
        </span>

        {/* Floating fee tags (desktop): real rates from the stored channel rules */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-12 mx-auto hidden h-80 max-w-6xl px-8 lg:block">
          {floatTags.map((t, i) => (
            <span
              key={t.label}
              data-depth={t.depth}
              className={`float-tag float-y rise absolute ${t.pos}`}
              style={{ '--fd': t.fd, '--d': `${400 + i * 90}ms` } as CSSProperties}
            >
              {t.label} <b>{t.value}</b>
            </span>
          ))}
        </div>

        <div className="relative mx-auto max-w-4xl px-5 text-center sm:px-8">
          <p className="mono rise text-ink-muted" style={delay(0)}>
            untuk penjual UMKM
          </p>
          <h1 className="display rise mt-5 text-[2.75rem] text-ink sm:text-6xl lg:text-[5.5rem]" style={delay(80)}>
            Laris <span className="hl-mark">belum tentu</span> untung.
          </h1>
          <p className="rise mx-auto mt-6 max-w-lg text-lg leading-relaxed text-ink-muted" style={delay(160)}>
            Lihat uang yang benar-benar masuk setelah komisi, biaya, dan promo.
          </p>
          <div className="rise mt-7 flex flex-wrap items-center justify-center gap-2.5" style={delay(240)}>
            <button type="button" onClick={onOpenStudio} className="chip lift min-h-11 gap-1.5 px-4 text-sm text-ink">
              <Calculator className="h-4 w-4 text-electric" strokeWidth={2} aria-hidden="true" />
              Hitung labaku
            </button>
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('nota');
                if (el) smoothScrollToElement(el, 96);
              }}
              className="chip lift min-h-11 gap-1.5 px-4 text-sm text-ink"
            >
              <ArrowDown className="h-4 w-4 text-electric" strokeWidth={2} aria-hidden="true" />
              Lihat contoh
            </button>
            {onStartTour && (
              <button type="button" onClick={onStartTour} className="chip lift min-h-11 gap-1.5 px-4 text-sm text-ink">
                <Compass className="h-4 w-4 text-electric" strokeWidth={2} aria-hidden="true" />
                Lihat cara pakainya
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('meet');
                if (el) smoothScrollToElement(el, 64);
              }}
              className="chip lift min-h-11 gap-1.5 px-4 text-sm text-ink"
            >
              <Presentation className="h-4 w-4 text-electric" strokeWidth={2} aria-hidden="true" />
              Meet Labamax
            </button>
          </div>
        </div>

        {/* Stage: glacier panel with the receipt standing in it */}
        <div
          id="nota"
          className="rise relative mx-auto mt-14 max-w-6xl scroll-mt-24 overflow-visible px-3 pt-8 sm:mt-20 sm:px-8 sm:pt-12"
          style={delay(320)}
        >
          <div
            aria-hidden="true"
            className="surface-glacier grain filament absolute inset-x-3 bottom-40 top-0 rounded-[36px] sm:inset-x-8 sm:rounded-[44px]"
          >
            <div className="scrim absolute inset-0 rounded-[inherit]" />
            <div className="beams absolute inset-0 rounded-[inherit]" />
          </div>

          {receiptFocused &&
            typeof document !== 'undefined' &&
            createPortal(
              <div
                onClick={() => setReceiptFocused(false)}
                className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                <article
                  aria-label="Contoh rincian penghasilan satu pesanan (fokus)"
                  onClick={(e) => {
                    e.stopPropagation();
                    setReceiptFocused(false);
                  }}
                  className="receipt w-full max-w-[420px] cursor-pointer rotate-0 scale-100 px-6 pb-7 pt-6 shadow-[0_32px_80px_-16px_rgb(0_0_0/0.55)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-7"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="mono text-ink-muted">nota penghasilan</p>
                    <p className="mono text-ink-muted">tokopedia</p>
                  </div>
                  <p className="heading mt-3 text-lg text-ink">Kemeja batik tulis, 1 pcs</p>
                  <div className="receipt-rule mt-4" />
                  <dl className="mt-1 text-sm">
                    <div className="kv">
                      <dt>Harga produk</dt>
                      <dd>{rp(ev.hargaKotorOrder)}</dd>
                    </div>
                    {diskonRp > 0 && (
                      <div className="kv">
                        <dt>Diskon toko {promoPct}%</dt>
                        <dd>−{rp(diskonRp)}</dd>
                      </div>
                    )}
                    {ev.breakdown.map((item) => (
                      <div key={item.id} className="kv">
                        <dt>{item.label}</dt>
                        <dd className={item.isSavings ? '!text-safe-fg' : ''}>
                          {item.amountRp < 0 ? `+${rp(Math.abs(item.amountRp))}` : `−${rp(item.amountRp)}`}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <div className="receipt-rule mt-1" />
                  <dl className="text-sm">
                    <div className="kv">
                      <dt className="font-medium !text-ink">Masuk ke rekening</dt>
                      <dd>{rp(masukRekening)}</dd>
                    </div>
                    <div className="kv">
                      <dt>Modal</dt>
                      <dd>−{rp(ev.effectiveHpp)}</dd>
                    </div>
                  </dl>
                  <div className="receipt-rule mt-1" />
                  <div className="mt-5 flex items-end justify-between gap-4">
                    <div>
                      <p className="mono text-ink-muted">laba bersih</p>
                      <p className={`metric mt-2 text-[2.5rem] ${ev.labaBersih <= 0 ? 'text-danger-fg' : 'text-ink'}`}>
                        {rp(ev.labaBersihPerUnit)}
                      </p>
                    </div>
                    <p className="mono pb-1 text-right text-ink-muted">
                      margin {formatPct(ev.marginPct)}
                      <br />
                      target {base.targetMarginPct}%
                    </p>
                  </div>
                </article>
              </div>,
              document.body
            )}

          <div className="relative mx-auto flex max-w-5xl flex-col items-center justify-between gap-10 px-4 sm:px-8 lg:flex-row lg:items-start">
            {/* Left column: diskon | sapa HStack + tilted receipt */}
            <div data-depth="10" className="relative flex w-full max-w-[440px] flex-col items-center lg:items-start">
              <div className="mb-5 flex w-fit max-w-full flex-nowrap items-center justify-center gap-2 overflow-x-auto lg:justify-start">
              <div className="flex gap-1 rounded-full bg-white/90 p-1 shadow-sm backdrop-blur" role="group" aria-label="Diskon toko">
                {PROMO_STEPS.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    aria-pressed={promoPct === pct}
                    onClick={() => setPromoPct(pct)}
                    className={`font-mono-num min-h-10 min-w-14 rounded-full px-3 text-sm font-semibold transition-colors ${promoPct === pct ? 'bg-midnight text-white' : 'text-midnight hover:bg-white/70'
                      }`}
                  >
                    {pct === 0 ? 'Tanpa diskon' : `−${pct}%`}
                  </button>
                ))}
              </div>
              <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-white/90 px-3 text-sm font-medium text-midnight shadow-sm backdrop-blur">
                <input
                  type="checkbox"
                  role="switch"
                  checked={sapa}
                  onChange={(e) => setSapa(e.target.checked)}
                  className="switch scale-90"
                />
                SAPA UMKM
              </label>
            </div>

            <article
              aria-label="Contoh rincian penghasilan satu pesanan"
              onClick={() => setReceiptFocused(true)}
              className={`receipt w-full max-w-[380px] cursor-pointer -rotate-[1.5deg] px-6 pb-7 pt-6 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:rotate-0 sm:px-7 ${
                receiptFocused ? 'pointer-events-none opacity-0' : 'opacity-100'
              }`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <p className="mono text-ink-muted">nota penghasilan</p>
                <p className="mono text-ink-muted">tokopedia</p>
              </div>
              <p className="heading mt-3 text-lg text-ink">Kemeja batik tulis, 1 pcs</p>

              <div className="receipt-rule mt-4" />
              <dl className="mt-1 text-sm">
                <div className="kv">
                  <dt>Harga produk</dt>
                  <dd>{rp(ev.hargaKotorOrder)}</dd>
                </div>
                {diskonRp > 0 && (
                  <div className="kv">
                    <dt>Diskon toko {promoPct}%</dt>
                    <dd>−{rp(diskonRp)}</dd>
                  </div>
                )}
                {ev.breakdown.map((item) => (
                  <div key={item.id} className="kv">
                    <dt>{item.label}</dt>
                    <dd className={item.isSavings ? '!text-safe-fg' : ''}>
                      {item.amountRp < 0 ? `+${rp(Math.abs(item.amountRp))}` : `−${rp(item.amountRp)}`}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="receipt-rule mt-1" />
              <dl className="text-sm">
                <div className="kv">
                  <dt className="font-medium !text-ink">Masuk ke rekening</dt>
                  <dd>{rp(masukRekening)}</dd>
                </div>
                <div className="kv">
                  <dt>Modal</dt>
                  <dd>−{rp(ev.effectiveHpp)}</dd>
                </div>
              </dl>
              <div className="receipt-rule mt-1" />

              <div className="mt-5 flex items-end justify-between gap-4">
                <div>
                  <p className="mono text-ink-muted">laba bersih</p>
                  <p className={`metric mt-2 text-[2.5rem] ${ev.labaBersih <= 0 ? 'text-danger-fg' : 'text-ink'}`}>
                    <AnimatedNumber value={ev.labaBersihPerUnit} startFrom={0} format={(n) => rp(n)} />
                  </p>
                </div>
                <p className="mono pb-1 text-right text-ink-muted">
                  margin {formatPct(ev.marginPct)}
                  <br />
                  target {base.targetMarginPct}%
                </p>
              </div>
            </article>
            </div>

            {/* Right column: harga jual & masuk rekening stacked vertically, right-aligned */}
            <div data-depth="-14" className="pointer-events-none hidden flex-col items-end gap-8 pt-16 text-right text-white lg:flex">
              <div>
                <p className="mono text-white/70">harga jual</p>
                <p className="metric mt-2 text-5xl">{rp(ev.hargaKotorOrder)}</p>
              </div>
              <div>
                <p className="mono text-white/70">masuk rekening</p>
                <p className="metric mt-2 text-5xl">
                  <AnimatedNumber value={masukRekening} format={(n) => rp(n)} />
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------- Story (scroll reveal) */}
      <section aria-label="Cerita satu produk" className="mx-auto max-w-4xl px-5 py-28 sm:px-8 sm:py-40">
        <ScrollRevealText
          text={storyText}
          className="font-display text-[1.75rem] font-semibold leading-[1.22] tracking-[-0.025em] sm:text-[2.6rem]"
        />
        <p className="mono mt-8 text-ink-muted">
          tarif Tokopedia 2026 · bisa diubah di Studio Harga
        </p>
      </section>

      {/* ----------------------------- Three checks: dark bento, each with its own visual */}
      <section
        aria-label="Tiga hal sebelum pasang harga"
        className="grain text-white"
        style={{
          background:
            'radial-gradient(55% 70% at 88% 105%, rgb(8 125 193 / 0.28), transparent 65%), radial-gradient(40% 50% at 8% 0%, rgb(114 185 231 / 0.10), transparent 70%), linear-gradient(165deg, #080F1E 0%, #0E1C3D 55%, #152A55 100%)',
        }}
      >
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="display max-w-xl text-4xl sm:text-[3.25rem]">Cek tiga hal sebelum pasang harga.</h2>
            <p className="mono text-white/55">contoh: kemeja batik tulis · tokopedia</p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* 01 — safe price ruler */}
            <CheckCard
              n="01"
              tool="studio harga"
              q="Harga aman?"
              a={rp(story.hargaAmanMinimum)}
              note={`agar margin ${base.targetMarginPct}%`}
              onClick={onOpenStudio}
              className="lg:col-span-5 lg:row-span-2"
            >
              <Breakdown
                price={story.hargaKotorOrder}
                parts={[
                  { label: 'Modal', value: story.effectiveHpp, cls: 'bg-white/25' },
                  { label: 'Promo', value: story.hargaKotorOrder - story.hargaSetelahPromo, cls: 'bg-glacier/70' },
                  { label: 'Potongan', value: story.totalPotongan, cls: 'bg-glacier' },
                  { label: 'Laba', value: Math.max(0, story.labaBersih), cls: 'bg-profit' },
                ]}
              />
              <SafeRuler current={base.hargaJual} safe={story.hargaAmanMinimum} />
            </CheckCard>

            {/* 02 — profit curve */}
            <CheckCard
              n="02"
              tool="lab simulasi"
              q="Harga paling untung?"
              a={rp(sim.optimalPricePoint.hargaJual)}
              note={`${sim.optimalPricePoint.convertedBuyers} dari 300 pembeli beli`}
              onClick={onOpenSimulation}
              className="lg:col-span-7"
              aside
            >
              <ProfitCurve
                points={sim.priceSweep}
                optimal={sim.optimalPricePoint.hargaJual}
                current={base.hargaJual}
              />
            </CheckCard>

            {/* 03 — group buy */}
            {kloter && (
              <CheckCard
                n="03"
                tool="patungan grosir"
                q="Lebih murah kalau patungan?"
                a={rp(kloter.hargaGrosirUnit)}
                note={`per ${kloter.satuan} · ${kloter.kecamatan}`}
                onClick={onOpenKloter}
                className="lg:col-span-7"
                aside
              >
                <GroupBuy
                  eceran={kloter.hargaEceranUnit}
                  grosir={kloter.hargaGrosirUnit}
                  joined={kloter.currentJoinedQty}
                  target={kloter.moqTarget}
                  satuan={kloter.satuan}
                  umkm={kloter.participants.length}
                />
              </CheckCard>
            )}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------- Meet LABAMAX (pitch deck) */}
      <section
        id="meet"
        aria-labelledby="meet-title"
        className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl scroll-mt-16 flex-col justify-center px-5 pb-12 pt-5 sm:px-8 sm:pb-14 sm:pt-6"
      >
        <div className="overflow-hidden text-center">
          <h2
            id="meet-title"
            className={`display inline-flex flex-wrap items-center justify-center gap-3 text-[clamp(1.625rem,3.4svh,2.5rem)] leading-[1.06] text-ink transition-all duration-300 ease-out ${
              activeSlideIndex === 0
                ? 'pointer-events-none translate-y-4 opacity-0'
                : 'translate-y-0 opacity-100'
            }`}
          >
            <span>Kenalan sama</span>
            <img
              src={labamaxTypeLogo}
              alt="LABAMAX"
              className="inline-block h-[3.2em] w-auto object-contain"
            />
          </h2>
        </div>
        <div className="mt-4 sm:mt-5">
          <PitchDeck
            slides={deck}
            onSlideChange={setActiveSlideIndex}
            actions={[
              { label: 'Hitung labaku', onClick: onOpenStudio, primary: true },
              ...(onStartTour ? [{ label: 'Lihat cara pakainya', onClick: onStartTour }] : []),
            ]}
          />
        </div>
      </section>

      {/* ------------------------------------------- People using LABAMAX */}
      <TestimonialsSection />

      {/* --------------------------------------------------------- Sources */}
      <footer>
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 py-14 text-sm leading-relaxed text-ink-muted sm:px-8 md:grid-cols-12 md:gap-12">
          <p className="mono text-ink md:col-span-3">sumber &amp; batasan</p>
          <p className="md:col-span-5">
            64 juta+ UMKM (KemenkopUKM). SAPA UMKM: Permen UMKM No. 3/2026. Patungan: Tella &amp; Virolainen (2005),
            Nollet &amp; Beaulieu (2005).
          </p>
          <p className="md:col-span-4">
            Tarif kanal publik 2026, bisa diubah. Simulasi 300 pembeli adalah uji sensitivitas, bukan jaminan.
          </p>
        </div>
      </footer>
    </main>
  );
}

/* ------------------------------------------------------------------ */

function CheckCard({
  n,
  tool,
  q,
  a,
  note,
  onClick,
  className = '',
  aside = false,
  children,
}: {
  n: string;
  tool: string;
  q: string;
  a: string;
  note: string;
  onClick: () => void;
  className?: string;
  aside?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`spot lift group flex flex-col justify-between gap-8 rounded-[28px] border border-white/10 bg-white/[0.045] p-6 text-left transition-colors duration-300 hover:border-white/25 hover:bg-white/[0.07] sm:p-7 ${aside ? 'md:flex-row md:items-end' : ''
        } ${className}`}
    >
      <div className={aside ? 'md:w-[46%] md:shrink-0' : ''}>
        <div className="flex items-center justify-between gap-3">
          <p className="mono text-white/55">
            {n} · {tool}
          </p>
          <span className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-ice transition-all duration-300 group-hover:rotate-45 group-hover:border-ice/60 group-hover:bg-ice group-hover:text-midnight">
            <ArrowUpRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </span>
        </div>
        <h3 className="heading mt-6 text-2xl text-white/90 sm:text-[1.75rem]">{q}</h3>
        <p className="metric mt-4 text-4xl text-white sm:text-5xl">{a}</p>
        <p className="mt-2 text-sm text-white/60">{note}</p>
      </div>
      <div className={aside ? 'md:flex-1' : ''}>{children}</div>
    </button>
  );
}

/** Where one sale's money goes, as one stacked bar. */
function Breakdown({ price, parts }: { price: number; parts: Array<{ label: string; value: number; cls: string }> }) {
  const shown = parts.filter((p) => p.value > 0);
  return (
    <div aria-hidden="true" className="mb-10">
      <p className="mono text-white/55">dari {formatRupiah(price)} hari ini</p>
      <div className="mt-3 flex h-3 gap-[3px] overflow-hidden rounded-full">
        {shown.map((p) => (
          <span key={p.label} className={`h-full rounded-full ${p.cls}`} style={{ flexGrow: p.value, flexBasis: 0 }} />
        ))}
      </div>
      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 text-sm min-[420px]:grid-cols-2">
        {shown.map((p) => (
          <div key={p.label} className="flex items-center justify-between gap-2">
            <dt className="flex items-center gap-2 text-white/60">
              <span className={`h-2 w-2 rounded-full ${p.cls}`} />
              {p.label}
            </dt>
            <dd className="font-mono-num whitespace-nowrap font-bold text-white">{formatRupiah(p.value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Price ruler: where the current price sits against the safe minimum. */
function SafeRuler({ current, safe }: { current: number; safe: number }) {
  const min = Math.min(current, safe) * 0.7;
  const max = Math.max(current, safe) * 1.18;
  const at = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  const below = current < safe;
  const ticks = Array.from({ length: 25 }, (_, i) => i);
  return (
    <div aria-hidden="true">
      <div className="relative h-24">
        {/* tick ruler */}
        <div className="absolute inset-x-0 bottom-8 flex items-end justify-between">
          {ticks.map((i) => (
            <span key={i} className={`w-px bg-white/25 ${i % 4 === 0 ? 'h-4' : 'h-2'}`} />
          ))}
        </div>
        {/* safe zone */}
        <div
          className="absolute bottom-8 top-6 rounded-md bg-profit/20 transition-[left] duration-500"
          style={{ left: at(safe), right: 0 }}
        />
        <div className="absolute bottom-8 top-4 w-0.5 bg-profit" style={{ left: at(safe) }}>
          <span className="mono absolute -top-1 left-2 -translate-y-full whitespace-nowrap text-[#7FE3C0]">aman ≥</span>
        </div>
        {/* current price marker */}
        <div className="absolute bottom-8 top-10 flex -translate-x-1/2 flex-col items-center" style={{ left: at(current) }}>
          <span className={`h-3 w-3 rounded-full ring-4 ${below ? 'bg-caution ring-caution/25' : 'bg-white ring-white/20'}`} />
          <span className="w-px flex-1 bg-white/60" />
        </div>
        <span
          className="mono absolute bottom-0 -translate-x-1/2 whitespace-nowrap text-white/75"
          style={{ left: at(current) }}
        >
          sekarang {formatRupiah(current)}
        </span>
      </div>
      <p className="mt-4 text-sm text-white/60">
        {below ? (
          <>
            Kurang <span className="font-mono-num font-bold text-caution">{formatRupiah(safe - current)}</span> dari
            harga aman.
          </>
        ) : (
          'Harga sekarang sudah aman.'
        )}
      </p>
    </div>
  );
}

/** Total profit across the price sweep, optimal point lit. */
function ProfitCurve({ points, optimal, current }: { points: PriceSweepPoint[]; optimal: number; current: number }) {
  if (points.length < 2) return null;
  const xs = points.map((p) => p.hargaJual);
  const ys = points.map((p) => p.totalNetProfitRp);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(0, ...ys);
  const y1 = Math.max(...ys);
  const W = 300;
  const H = 110;
  const px = (v: number) => ((v - x0) / (x1 - x0 || 1)) * W;
  const py = (v: number) => H - 8 - ((v - y0) / (y1 - y0 || 1)) * (H - 20);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${px(p.hargaJual).toFixed(1)} ${py(p.totalNetProfitRp).toFixed(1)}`).join(' ');
  const area = `${line} L${W} ${H} L0 ${H} Z`;
  const opt = points.find((p) => p.hargaJual === optimal) ?? points[0];
  const curX = Math.max(0, Math.min(W, px(current)));
  return (
    <div aria-hidden="true" className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-32 w-full overflow-visible">
        <defs>
          <linearGradient id="curve-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#C5F3F8" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#C5F3F8" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#curve-fill)" />
        <path d={line} fill="none" stroke="#C5F3F8" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        <line x1={curX} x2={curX} y1="0" y2={H} stroke="white" strokeOpacity="0.35" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
      </svg>
      <span
        className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ice shadow-[0_0_0_6px_rgb(197_243_248/0.18),0_0_24px_rgb(197_243_248/0.7)] transition-transform duration-300 group-hover:scale-125"
        style={{ left: `${(px(opt.hargaJual) / W) * 100}%`, top: `${(py(opt.totalNetProfitRp) / H) * 100}%` }}
      />
      <div className="mono mt-2 flex justify-between gap-2 whitespace-nowrap text-white/50">
        <span>{formatRupiah(x0)}</span>
        <span className="hidden sm:inline">┆ sekarang</span>
        <span>{formatRupiah(x1)}</span>
      </div>
    </div>
  );
}

/** Retail vs group price, and how full the batch is. */
function GroupBuy({
  eceran,
  grosir,
  joined,
  target,
  satuan,
  umkm,
}: {
  eceran: number;
  grosir: number;
  joined: number;
  target: number;
  satuan: string;
  umkm: number;
}) {
  const fill = Math.min(100, Math.round((joined / target) * 100));
  const hemat = Math.round((1 - grosir / eceran) * 100);
  return (
    <div aria-hidden="true">
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <p className="mono text-white/50">eceran</p>
          <div className="mt-2 h-10 rounded-xl bg-white/10" />
          <p className="font-mono-num mt-2 text-sm text-white/50 line-through">{formatRupiah(eceran)}</p>
        </div>
        <div className="flex-1">
          <p className="mono flex items-center gap-2 text-ice">
            grosir <span className="rounded-full bg-ice px-1.5 py-px font-bold text-midnight">−{hemat}%</span>
          </p>
          <div className="mt-2 h-10 origin-left rounded-xl bg-ice/80 transition-transform duration-500 group-hover:scale-x-[0.96]" style={{ width: `${100 - hemat}%` }} />
          <p className="font-mono-num mt-2 text-sm text-white">{formatRupiah(grosir)}</p>
        </div>
      </div>
      <div className="mt-5">
        <div className="flex justify-between text-xs text-white/60">
          <span className="font-mono-num">
            {joined.toLocaleString('id-ID')}/{target.toLocaleString('id-ID')} {satuan} terkumpul
          </span>
          <span className="flex items-center gap-1">
            {Array.from({ length: Math.min(umkm, 4) }, (_, i) => (
              <span key={i} className="-ml-1.5 h-5 w-5 rounded-full border-2 border-[#13285A] bg-glacier first:ml-0" />
            ))}
            <span className="ml-1">{umkm} UMKM</span>
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-ice" style={{ width: `${fill}%` }} />
        </div>
      </div>
    </div>
  );
}
