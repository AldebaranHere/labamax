import { useMemo, useState } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { SapaInfo } from '../components/SapaInfo';
import { evaluateChannel, formatRupiah } from '../lib/core/channel-fees';
import { applyKloterToSku } from '../lib/core/kloter-engine';
import type { ChannelRule, GuardrailStatus } from '../lib/core/types';
import { getDefaultKloters, SKU_PRESETS } from '../lib/storage/demo-store';

interface LandingPageProps {
  channelRules: ChannelRule[];
  onOpenStudio: () => void;
  onOpenKloter: () => void;
  onOpenSimulation: () => void;
  onStartTour: () => void;
}

const PROMO_STEPS = [0, 10, 20] as const;
const TARGET_MARGIN = 20;
const SCALE = 40; // margin meter scale, %

const STATUS_COPY: Record<GuardrailStatus, { label: string; dot: string; tone: string }> = {
  AMAN: { label: 'Aman', dot: 'dot-safe', tone: 'text-safe-fg' },
  MARGIN_TIPIS: { label: 'Margin tipis', dot: 'dot-warn', tone: 'text-warn-fg' },
  RUGI_KRITIS: { label: 'Rugi', dot: 'dot-danger', tone: 'text-danger-fg' },
};

export function LandingPage({
  channelRules,
  onOpenStudio,
  onOpenKloter,
  onOpenSimulation,
  onStartTour,
}: LandingPageProps) {
  const [promoPct, setPromoPct] = useState<number>(10);
  const [sapa, setSapa] = useState<boolean>(false);
  const [kloterOn, setKloterOn] = useState<boolean>(false);

  const preset = SKU_PRESETS[0];
  const kloter = useMemo(
    () => getDefaultKloters().find((k) => k.linkedPresetId === preset.id) ?? null,
    [preset.id]
  );
  const rule = channelRules.find((r) => r.id === 'tokopedia') ?? channelRules[0];

  const { before, now } = useMemo(() => {
    const base = { ...preset.sku, diskonPromoPct: promoPct, sapaUmkmVerified: sapa };
    const withKloter = kloterOn && kloter ? applyKloterToSku(base, kloter) : base;
    return { before: evaluateChannel(base, rule), now: evaluateChannel(withKloter, rule) };
  }, [preset.sku, promoPct, sapa, kloterOn, kloter, rule]);

  const st = STATUS_COPY[now.status];
  const pin = (v: number) => `${Math.max(0, Math.min(100, (v / SCALE) * 100)).toFixed(2)}%`;

  return (
    <main className="page">
      {/* Hero: one screen, any zoom */}
      <section
        aria-label="Ringkasan LABAMAX"
        className="grid grid-cols-1 items-center gap-10 border-b border-ink pb-[clamp(2.5rem,7svh,4.5rem)] pt-[clamp(0rem,3svh,2rem)] lg:grid-cols-12 lg:gap-12"
      >
        <div className="lg:col-span-6">
          <h1 className="text-[length:clamp(2.5rem,min(6vw,9svh),5rem)] font-extrabold leading-[0.98] tracking-[-0.035em] text-ink">
            Jualan laris,
            <br />
            kok untungnya
            <br />
            <span className="text-accent">tipis?</span>
          </h1>
          <p className="mt-6 max-w-[30rem] text-[17px] leading-relaxed text-ink-muted">
            LABAMAX menghitung laba bersih tiap kanal dalam Rupiah bulat, memblokir promo yang bikin rugi, lalu
            menurunkan modal lewat patungan grosir sekecamatan.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button type="button" onClick={onOpenStudio} className="btn btn-primary">
              Hitung laba produkmu
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onStartTour}
              className="btn border-(--hair-strong) bg-surface pl-3.5 pr-4 text-ink shadow-[0_1px_2px_rgb(15_23_42/0.06),0_4px_12px_-4px_rgb(15_23_42/0.10)] hover:border-ink/25 hover:bg-subtle hover:shadow-[0_2px_4px_rgb(15_23_42/0.08),0_6px_16px_-4px_rgb(15_23_42/0.12)]"
            >
              <Compass className="h-4 w-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
              Tur Interaktif (60 detik)
            </button>
          </div>
          <div className="mt-2.5">
            <button
              type="button"
              onClick={onOpenKloter}
              className="min-h-11 text-sm font-semibold text-ink-muted underline decoration-(--hair-strong) underline-offset-[6px] transition-colors duration-150 hover:text-ink hover:decoration-ink"
            >
              Lihat patungan grosir
            </button>
          </div>
        </div>

        {/* Live rescue loop */}
        <div className="lg:col-span-6">
          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-(--hair) px-5 py-3.5 sm:px-6">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink" title={preset.sku.name}>{preset.sku.name}</p>
                <p className="font-mono-num text-xs text-ink-muted">
                  {formatRupiah(preset.sku.hargaJual)} · {rule.shortName}
                </p>
              </div>
              <span className={`inline-flex shrink-0 items-center gap-2 text-sm font-semibold ${st.tone}`}>
                <span className={`dot ${st.dot}`} aria-hidden="true" />
                {st.label}
              </span>
            </div>

            <div className="px-5 pt-5 sm:px-6">
              <p className="text-xs text-ink-muted">Laba bersih / pcs</p>
              <p
                className={`figure mt-1 text-[length:clamp(2.5rem,min(5vw,8svh),4rem)] ${
                  now.labaBersihPerUnit <= 0 ? 'text-danger-fg' : 'text-ink'
                }`}
                aria-live="polite"
              >
                <AnimatedNumber value={now.labaBersihPerUnit} format={formatRupiah} />
              </p>

              {/* Margin meter */}
              <div className="mt-5">
                <div className="relative h-2.5 rounded-full bg-subtle" aria-hidden="true">
                  <span
                    className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-500 ease-out ${
                      now.status === 'AMAN' ? 'bg-accent' : now.status === 'MARGIN_TIPIS' ? 'bg-[#D97706]' : 'bg-[#DC2626]'
                    }`}
                    style={{ width: pin(now.marginPct) }}
                  />
                  {kloterOn && (
                    <span
                      className="absolute -top-1 h-4.5 w-0.5 rounded bg-[#94A3B8]"
                      style={{ left: pin(before.marginPct) }}
                      title="Sebelum patungan"
                    />
                  )}
                  <span className="absolute -top-1.5 h-5.5 w-0.5 bg-ink" style={{ left: pin(TARGET_MARGIN) }} />
                </div>
                <div className="mt-2 flex justify-between text-xs text-ink-muted">
                  <span>
                    Margin{' '}
                    <span className="font-mono-num font-semibold text-ink">{now.marginPct.toFixed(1)}%</span>
                    {kloterOn && (
                      <span className="font-mono-num"> (dari {before.marginPct.toFixed(1)}%)</span>
                    )}
                  </span>
                  <span>
                    target <span className="font-mono-num">{TARGET_MARGIN}%</span>
                  </span>
                </div>
              </div>
            </div>

            {/* The three levers */}
            <ul className="mt-5 divide-y divide-(--hair) border-t border-(--hair)">
              <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6">
                <span className="text-sm font-medium text-ink">Promo toko</span>
                <div className="seg" role="group" aria-label="Diskon promo">
                  {PROMO_STEPS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={promoPct === p}
                      onClick={() => setPromoPct(p)}
                      className="seg-item font-mono-num"
                    >
                      {p === 0 ? 'Tanpa' : `${p}%`}
                    </button>
                  ))}
                </div>
              </li>
              <li className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                <span className="flex items-center gap-1.5 text-sm font-medium text-ink">
                  SAPA UMKM <SapaInfo savingsRp={now.sapaSavingsRp} channelName={rule.shortName} />
                </span>
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs text-ink-muted">
                  biaya layanan −50%
                  <input
                    type="checkbox"
                    role="switch"
                    name="landingSapa"
                    checked={sapa}
                    onChange={(e) => setSapa(e.target.checked)}
                    className="switch"
                  />
                </label>
              </li>
              {kloter && (
                <li className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                  <span className="min-w-0 text-sm font-medium text-ink">
                    Patungan kain, Kec. {kloter.kecamatan}
                    <span className="font-mono-num block text-xs font-normal text-ink-muted">
                      {formatRupiah(kloter.hargaEceranUnit)} → {formatRupiah(kloter.hargaGrosirUnit)} / {kloter.satuan}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    role="switch"
                    name="landingKloter"
                    aria-label="Pakai harga patungan grosir"
                    checked={kloterOn}
                    onChange={(e) => setKloterOn(e.target.checked)}
                    className="switch shrink-0"
                  />
                </li>
              )}
            </ul>
          </div>
        </div>
      </section>

      {/* Three tools, editorial columns */}
      <section aria-label="Tiga alat LABAMAX" className="grid grid-cols-1 md:grid-cols-3 md:divide-x md:divide-(--hair)">
        {[
          {
            title: 'Studio Harga',
            body: 'Laba bersih per kanal, ROAS minimum sebelum beriklan, dan guardrail yang memblokir promo rugi. Audit seluruh katalog lewat CSV.',
            cta: 'Buka Studio',
            onClick: onOpenStudio,
          },
          {
            title: 'Lab Simulasi',
            body: 'Lihat efek domino kenaikan bahan baku ke lima menu sekaligus, lalu uji harga ke 300 pembeli bersimulasi.',
            cta: 'Buka Lab',
            onClick: onOpenSimulation,
          },
          {
            title: 'Patungan Grosir',
            body: 'Gabung kloter sekecamatan untuk tembus MOQ pabrik. Begitu kuota 100%, HPP grosir langsung masuk ke Studio Harga.',
            cta: 'Lihat kloter',
            onClick: onOpenKloter,
          },
        ].map((col) => (
          <article key={col.title} className="flex flex-col border-b border-(--hair) py-8 md:border-b-0 md:px-8 md:first:pl-0 md:last:pr-0">
            <h2 className="text-xl font-semibold tracking-[-0.015em] text-ink">{col.title}</h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">{col.body}</p>
            <button
              type="button"
              onClick={col.onClick}
              className="mt-5 inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-accent hover:gap-2.5 motion-reduce:hover:gap-1.5"
              style={{ transition: 'gap 160ms ease' }}
            >
              {col.cta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </article>
        ))}
      </section>
    </main>
  );
}
