import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, MapPin, Sparkles, Timer } from 'lucide-react';
import { evaluateChannel, formatRupiah } from '../lib/core/channel-fees';
import { applyKloterToSku } from '../lib/core/kloter-engine';
import type { ChannelRule, KloterBatch } from '../lib/core/types';
import { SKU_PRESETS } from '../lib/storage/demo-store';

interface KloterLiveBoardProps {
  kloters: KloterBatch[];
  channelRules: ChannelRule[];
  activePresetId: string;
  productName: string;
  onFocus: (id: string) => void;
  onApplyToStudio: (batch: KloterBatch) => void;
}

const deadlineMs = (iso: string) => new Date(`${iso}T23:59:59+07:00`).getTime();
const isOpen = (k: KloterBatch) => k.status !== 'KUOTA_PENUH' && k.currentJoinedQty < k.moqTarget;
const fillPct = (k: KloterBatch) => Math.min(100, Math.round((k.currentJoinedQty / k.moqTarget) * 100));

function countdown(ms: number) {
  if (ms <= 0) return 'tutup';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d}h ${pad(h)}j ${pad(m)}m ${pad(sec)}d`;
}

/** Live header for Patungan: picks for this business + every batch still open. */
export function KloterLiveBoard({
  kloters,
  channelRules,
  activePresetId,
  productName,
  onFocus,
  onApplyToStudio,
}: KloterLiveBoardProps) {
  const [now, setNow] = useState(() => Date.now());
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    const feed = window.setInterval(() => setTick((t) => t + 1), 3600);
    return () => {
      window.clearInterval(clock);
      window.clearInterval(feed);
    };
  }, []);

  // Recommendations: batches whose material this product actually uses, ranked by margin gained
  const picks = useMemo(() => {
    const preset = SKU_PRESETS.find((p) => p.id === activePresetId) ?? SKU_PRESETS[0];
    const ruleId = preset.sku.enableFoodChannel ? 'gofood' : 'tokopedia';
    const rule = channelRules.find((r) => r.id === ruleId) ?? channelRules[0];
    const before = evaluateChannel(preset.sku, rule);
    const own = kloters.filter((k) => k.linkedPresetId === preset.id && isOpen(k));
    const pool = own.length ? own : kloters.filter(isOpen);
    return {
      matched: own.length > 0,
      channel: rule.shortName,
      items: pool
        .map((k) => {
          const after = evaluateChannel(applyKloterToSku(preset.sku, k), rule);
          return {
            batch: k,
            before: before.marginPct,
            after: after.marginPct,
            gainPerUnit: after.labaBersihPerUnit - before.labaBersihPerUnit,
          };
        })
        .sort((a, b) => b.after - b.before - (a.after - a.before))
        .slice(0, 2),
    };
  }, [kloters, channelRules, activePresetId]);

  const open = useMemo(
    () => kloters.filter(isOpen).sort((a, b) => deadlineMs(a.deadlineIso) - deadlineMs(b.deadlineIso)),
    [kloters]
  );
  const soonest = open[0];

  const feed = useMemo(
    () =>
      kloters.flatMap((k) =>
        k.participants.map((p) => ({ who: p.namaUsaha, qty: p.qty, satuan: k.satuan, barang: k.namaBarang, id: k.id }))
      ),
    [kloters]
  );
  const activity = feed.length ? feed[tick % feed.length] : null;
  const umkm = kloters.reduce((n, k) => n + k.participants.length, 0);

  const [top, ...rest] = picks.items;
  const shownIds = new Set(picks.items.map((i) => i.batch.id));
  const others = open
    .filter((k) => !shownIds.has(k.id))
    .map((k) => ({ batch: k, hemat: Math.round((1 - k.hargaGrosirUnit / k.hargaEceranUnit) * 100) }))
    .sort((a, b) => b.hemat - a.hemat)
    .slice(0, Math.max(0, 3 - rest.length));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* --------------------------------------------- Recommendations */}
      <section aria-label="Rekomendasi kloter" className="card p-6 sm:p-7 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Sparkles className="h-4 w-4 text-electric" strokeWidth={2} aria-hidden="true" />
            {picks.matched ? 'Cocok untuk usahamu' : 'Paling hemat minggu ini'}
          </p>
          <span className="badge badge-neutral min-w-0 max-w-full" title={productName}>
            <span className="truncate">{productName}</span>
          </span>
        </div>

        {top && (
          <div className="mt-5 rounded-[22px] surface-frost p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="mono text-ink-muted">
                  {top.batch.hppTargetField === 'biayaKemasan' ? 'untuk kemasan' : 'untuk bahan baku'} ·{' '}
                  {top.batch.kecamatan.toLowerCase()}
                </p>
                <h3 className="heading mt-2 text-xl text-ink">{top.batch.namaBarang}</h3>
                <p className="mt-1 text-sm text-ink-muted">
                  <span className="font-mono-num font-bold text-ink">{formatRupiah(top.batch.hargaGrosirUnit)}</span>/
                  {top.batch.satuan} <span className="line-through">{formatRupiah(top.batch.hargaEceranUnit)}</span>
                </p>
              </div>
              <div className="text-right">
                <p className="mono text-ink-muted">margin di {picks.channel.toLowerCase()}</p>
                <p className="metric mt-2 text-3xl text-ink">
                  <span className="text-lg text-ink-muted">{top.before.toFixed(1)}% → </span>
                  <span className="text-safe-fg">{top.after.toFixed(1)}%</span>
                </p>
                {top.gainPerUnit > 0 && (
                  <p className="mt-1 text-xs text-ink-muted">
                    +<span className="font-mono-num font-bold text-ink">{formatRupiah(top.gainPerUnit)}</span> laba per
                    produk
                  </p>
                )}
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => onApplyToStudio(top.batch)} className="btn btn-dark btn-sm magnetic">
                Pakai di Studio
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => onFocus(top.batch.id)} className="btn btn-ghost btn-sm">
                Lihat kloter
              </button>
              <span className="font-mono-num ml-auto text-xs text-ink-muted">
                {fillPct(top.batch)}% terisi · sisa{' '}
                {Math.max(0, Math.ceil((deadlineMs(top.batch.deadlineIso) - now) / 86_400_000))} hari
              </span>
            </div>
          </div>
        )}

        {rest.map((r) => (
          <button
            key={r.batch.id}
            type="button"
            onClick={() => onFocus(r.batch.id)}
            className="row-hover mt-2 flex w-full items-center justify-between gap-3 px-3 py-3 text-left"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-ink">{r.batch.namaBarang}</span>
              <span className="block text-xs text-ink-muted">{r.batch.kecamatan}</span>
            </span>
            <span className="font-mono-num shrink-0 text-sm">
              <span className="text-ink-muted">{r.before.toFixed(1)}% → </span>
              <span className="font-bold text-safe-fg">{r.after.toFixed(1)}%</span>
            </span>
          </button>
        ))}
        {others.length > 0 && (
          <>
            <p className="mono mt-6 text-ink-muted">kloter lain yang masih buka</p>
            <ul className="mt-2">
              {others.map((o) => (
                <li key={o.batch.id}>
                  <button
                    type="button"
                    onClick={() => onFocus(o.batch.id)}
                    className="row-hover flex w-full items-center justify-between gap-3 px-3 py-3 text-left"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">{o.batch.namaBarang}</span>
                      <span className="block text-xs text-ink-muted">
                        {o.batch.kecamatan} · {formatRupiah(o.batch.hargaGrosirUnit)}/{o.batch.satuan}
                      </span>
                    </span>
                    <span className="badge shrink-0 bg-frost font-mono-num text-electric">−{o.hemat}%</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* --------------------------------------------- Live: still open */}
      <section aria-label="Kloter yang masih buka" className="surface-ocean grain overflow-hidden rounded-[28px] p-6 text-white sm:p-7 lg:col-span-5">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-profit opacity-70" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-profit" />
            </span>
            Live · {open.length} kloter buka
          </p>
          <p className="font-mono-num text-xs text-white/60">{umkm} UMKM ikut</p>
        </div>

        {soonest && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-white/10 px-3.5 py-2.5 text-xs">
            <Timer className="h-4 w-4 shrink-0 text-ice" strokeWidth={1.75} aria-hidden="true" />
            <span className="min-w-0 truncate text-white/75">Tutup duluan: {soonest.namaBarang}</span>
            <span className="font-mono-num ml-auto shrink-0 font-bold text-white" aria-live="off">
              {countdown(deadlineMs(soonest.deadlineIso) - now)}
            </span>
          </div>
        )}

        <ul className="mt-3">
          {open.map((k) => (
            <li key={k.id}>
              <button
                type="button"
                onClick={() => onFocus(k.id)}
                className="group w-full rounded-2xl px-2 py-3 text-left transition-colors hover:bg-white/[0.08]"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm font-semibold">{k.namaBarang}</span>
                  <span className="font-mono-num shrink-0 text-xs text-white/70">{fillPct(k)}%</span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-white/55">
                  <MapPin className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                  {k.kecamatan} · sisa {Math.max(0, k.moqTarget - k.currentJoinedQty).toLocaleString('id-ID')} {k.satuan}
                </div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-ice transition-[width] duration-500"
                    style={{ width: `${fillPct(k)}%` }}
                  />
                </div>
              </button>
            </li>
          ))}
        </ul>

        {activity && (
          <p key={tick} className="rise mt-3 border-t border-white/10 pt-3 text-xs text-white/70">
            <span className="font-semibold text-white">{activity.who}</span> ikut {activity.qty.toLocaleString('id-ID')}{' '}
            {activity.satuan} · {activity.barang}
          </p>
        )}
      </section>
    </div>
  );
}
