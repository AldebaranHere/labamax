import { useMemo, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileText,
  MapPin,
  QrCode,
  Store,
  Users,
} from 'lucide-react';
import { evaluateChannel, formatRupiah } from '../lib/core/channel-fees';
import {
  applyKloterToSku,
  calculateKloterSavings,
} from '../lib/core/kloter-engine';
import type { ChannelRule, KloterBatch } from '../lib/core/types';
import { SKU_PRESETS } from '../lib/storage/demo-store';

interface KloterCardProps {
  batch: KloterBatch;
  channelRules: ChannelRule[];
  isHighlighted?: boolean;
  isAppliedToStudio?: boolean;
  onRequestJoin: (batch: KloterBatch, desiredQty: number) => void;
  onOpenRecap: (batch: KloterBatch) => void;
  onOpenShare: (batch: KloterBatch) => void;
  onApplyToStudio: (batch: KloterBatch) => void;
}

function sliderProgressStyle(
  value: number,
  min: number,
  max: number
): CSSProperties {
  const clamped = Math.min(max, Math.max(min, value));
  const pct = max > min ? ((clamped - min) / (max - min)) * 100 : 100;
  return { '--slider-progress': `${pct.toFixed(1)}%` } as CSSProperties;
}

function formatDeadlineCountdown(deadlineIso: string): string {
  const target = new Date(`${deadlineIso}T23:59:59+07:00`).getTime();
  const now = Date.now();
  const diffDays = Math.max(
    0,
    Math.ceil((target - now) / (1000 * 60 * 60 * 24))
  );
  if (diffDays === 0) return 'Tutup hari ini';
  if (diffDays === 1) return 'Sisa 1 hari';
  return `Sisa ${diffDays} hari`;
}

export function KloterCard({
  batch,
  channelRules,
  isHighlighted,
  isAppliedToStudio,
  onRequestJoin,
  onOpenRecap,
  onOpenShare,
  onApplyToStudio,
}: KloterCardProps) {
  const remaining = Math.max(0, batch.moqTarget - batch.currentJoinedQty);
  const isFull = batch.status === 'KUOTA_PENUH' || remaining === 0;

  const step = batch.moqTarget >= 500 ? 50 : batch.moqTarget >= 100 ? 10 : 1;
  const minQty = Math.min(remaining, step);
  // Start below the gap, so the seller drags across 100% themselves.
  const defaultQty =
    remaining > 0 ? Math.max(minQty, Math.floor((remaining * 0.6) / step) * step) : 0;

  const [desiredQty, setDesiredQty] = useState<number>(defaultQty);

  const effectiveQty = isFull
    ? 0
    : Math.min(remaining, Math.max(minQty, desiredQty));

  const savings = useMemo(
    () => calculateKloterSavings(batch, effectiveQty),
    [batch, effectiveQty]
  );

  // Live margin lift preview on the linked preset's signature channel
  const marginLiftPreview = useMemo(() => {
    const preset =
      SKU_PRESETS.find((p) => p.id === batch.linkedPresetId) ?? SKU_PRESETS[0];
    const targetChannelId = preset.sku.enableFoodChannel
      ? 'gofood'
      : 'tokopedia';
    const rule =
      channelRules.find((r) => r.id === targetChannelId) ?? channelRules[0];
    const before = evaluateChannel(preset.sku, rule);
    const after = evaluateChannel(applyKloterToSku(preset.sku, batch), rule);
    return {
      presetLabel: preset.label,
      channelShort: rule.shortName,
      hematPerUnit: Math.max(0, batch.hargaEceranUnit - batch.hargaGrosirUnit),
      beforeMargin: before.marginPct,
      afterMargin: after.marginPct,
    };
  }, [batch, channelRules]);

  const currentFillPct = Math.min(
    100,
    Number(((batch.currentJoinedQty / batch.moqTarget) * 100).toFixed(1))
  );
  const hematPct = Math.round(
    ((batch.hargaEceranUnit - batch.hargaGrosirUnit) / batch.hargaEceranUnit) *
      100
  );

  const joinedPct = Math.min(100, (batch.currentJoinedQty / batch.moqTarget) * 100);
  const ghostPct = Math.max(0, Math.min(100 - joinedPct, (effectiveQty / batch.moqTarget) * 100));
  const crosses = !isFull && savings.projectedFillPct >= 100;
  const full = isFull || crosses;

  return (
    <article
      className={`panel flex flex-col p-5 sm:p-6 transition-shadow ${
        isHighlighted ? 'shadow-[0_0_0_2px_var(--accent)]' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1 font-medium text-ink">
              <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Kec. {batch.kecamatan}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Store className="h-3.5 w-3.5" aria-hidden="true" />
              {batch.supplierName}
            </span>
          </p>
          <h2 className="mt-1.5 text-lg font-semibold leading-snug text-ink wrap-break-word">{batch.namaBarang}</h2>
        </div>
        {isAppliedToStudio ? (
          <span className="badge-safe shrink-0">Aktif di Studio</span>
        ) : (
          <span className="font-mono-num shrink-0 rounded-md bg-accent-tint px-2 py-1 text-xs font-semibold text-accent">
            −{hematPct}%
          </span>
        )}
      </div>

      {/* Price + margin lift on one hairline row */}
      <dl className="mt-4 grid grid-cols-3 gap-2 border-y border-(--hair) py-3">
        <div className="min-w-0">
          <dt className="text-[11px] text-ink-muted">Eceran</dt>
          <dd className="font-mono-num mt-0.5 text-xs text-ink-muted line-through decoration-[#94A3B8] wrap-anywhere sm:text-sm">
            {formatRupiah(batch.hargaEceranUnit)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="truncate text-[11px] font-medium text-accent">Patungan / {batch.satuan}</dt>
          <dd className="font-mono-num mt-0.5 text-sm font-semibold text-accent wrap-anywhere sm:text-base">{formatRupiah(batch.hargaGrosirUnit)}</dd>
        </div>
        <div className="min-w-0 text-right">
          <dt className="truncate text-[11px] text-ink-muted">
            Margin {marginLiftPreview.presetLabel.split(' ')[0]} · {marginLiftPreview.channelShort}
          </dt>
          <dd className="font-mono-num mt-0.5 text-xs sm:text-sm">
            <span className="text-ink-muted">{marginLiftPreview.beforeMargin.toFixed(1)}</span>
            <span className="text-ink-muted"> → </span>
            <strong className="text-ink">{marginLiftPreview.afterMargin.toFixed(1)}%</strong>
          </dd>
        </div>
      </dl>

      {/* Quota */}
      <div className="mt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
          <p className="whitespace-nowrap leading-none">
            <span className="figure text-2xl text-ink sm:text-3xl">
              {Math.min(batch.moqTarget, batch.currentJoinedQty + (isFull ? 0 : effectiveQty)).toLocaleString('id-ID')}
            </span>
            <span className="font-mono-num text-sm text-ink-muted">
              {' '}/ {batch.moqTarget.toLocaleString('id-ID')} {batch.satuan}
            </span>
          </p>
          {full ? (
            <span key={`full-${crosses}`} className="check-in inline-flex items-center gap-1 text-sm font-semibold text-accent">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {isFull ? 'Kuota penuh' : 'Tembus MOQ!'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDeadlineCountdown(batch.deadlineIso)}
            </span>
          )}
        </div>
        <div
          key={`q-${full}`}
          className={`quota mt-3 ${full ? 'quota-pop' : ''}`}
          data-full={full}
          role="progressbar"
          aria-valuenow={Math.round(Math.min(100, isFull ? 100 : savings.projectedFillPct))}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Kuota ${batch.namaBarang} termasuk jumlah ambilanmu`}
        >
          <span className="quota-fill" style={{ width: `${joinedPct}%` }} />
          {!isFull && <span className="quota-ghost" style={{ left: `${joinedPct}%`, width: `${ghostPct}%` }} />}
          <span className="quota-ticks" aria-hidden="true" />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {batch.participants.length} UMKM · {currentFillPct}% terisi
          </span>
          <span className="font-mono-num">
            {isFull ? 'Siap kirim ke drop point' : `sisa ${remaining.toLocaleString('id-ID')} ${batch.satuan}`}
          </span>
        </div>
      </div>

      {!isFull ? (
        <div className="mt-5 space-y-4">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor={`kloter-qty-${batch.id}`} className="text-sm font-medium text-ink">
                Jumlah ambilanmu
              </label>
              <span className={`font-mono-num rounded-md px-1.5 py-0.5 text-sm font-semibold ${crosses ? 'bg-accent text-white' : 'bg-subtle text-ink'}`}>
                {effectiveQty.toLocaleString('id-ID')} {batch.satuan}
              </span>
            </div>
            <input
              id={`kloter-qty-${batch.id}`}
              name={`kloterQty_${batch.id}`}
              type="range"
              min={minQty}
              max={remaining}
              step={step}
              value={effectiveQty}
              aria-valuetext={`${effectiveQty} ${batch.satuan}`}
              style={sliderProgressStyle(effectiveQty, minQty, remaining)}
              onChange={(e) => setDesiredQty(Number(e.target.value))}
              className="studio-slider"
            />
          </div>

          <dl className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <dt className="text-ink-muted">Kamu hemat</dt>
              <dd className="figure mt-0.5 text-xl text-accent">+{formatRupiah(savings.totalHematRp)}</dd>
            </div>
            <div className="text-right">
              <dt className="text-ink-muted">DP komitmen {batch.dpPercent}%</dt>
              <dd className="figure mt-0.5 text-xl text-ink">{formatRupiah(savings.dpKomitmenRp)}</dd>
            </div>
          </dl>

          {/* The 100% moment: recap opens inline */}
          <div className="reveal" data-open={crosses} inert={!crosses}>
            <div>
              <div className="rounded-[14px] border border-accent/30 bg-accent-tint/50 p-4 text-xs">
                <p className="font-semibold text-accent">Harga grosir terkunci kalau kamu gabung sekarang.</p>
                <dl className="mt-3 space-y-1.5 text-ink-muted">
                  <div className="flex justify-between gap-3">
                    <dt>DP {batch.dpPercent}% hari ini</dt>
                    <dd className="font-mono-num font-semibold text-ink">{formatRupiah(savings.dpKomitmenRp)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Pelunasan saat barang tiba</dt>
                    <dd className="font-mono-num font-semibold text-ink">{formatRupiah(savings.sisaTagihanRp)}</dd>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-accent/20 pt-1.5">
                    <dt>Drop point</dt>
                    <dd className="text-right font-medium text-ink">{batch.dropPointAddress}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              <button type="button" onClick={() => onOpenShare(batch)} className="btn btn-ghost btn-sm">
                <QrCode className="h-4 w-4 text-accent" aria-hidden="true" />
                Bagikan QR / WA
              </button>
              <button type="button" onClick={() => onOpenRecap(batch)} className="btn btn-ghost btn-sm">
                <FileText className="h-4 w-4" aria-hidden="true" />
                Peserta &amp; drop point
              </button>
            </div>
            <button type="button" onClick={() => onRequestJoin(batch, effectiveQty)} className="btn btn-outline-accent">
              {crosses ? 'Gabung & kunci harga' : `Gabung · DP ${batch.dpPercent}%`}
            </button>
          </div>
        </div>
      ) : (
        <div className="check-in mt-5 space-y-3">
          <p className="text-[13px] text-ink-muted">
            Harga grosir <span className="font-mono-num font-semibold text-ink">{formatRupiah(batch.hargaGrosirUnit)}/{batch.satuan}</span>{' '}
            terkunci. Rekap tagihan DP {batch.dpPercent}% dan drop point siap.
          </p>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onApplyToStudio(batch)}
              className={`btn w-full ${isAppliedToStudio ? 'btn-outline' : 'btn-primary'}`}
            >
              {isAppliedToStudio ? 'Buka di Studio Harga' : 'Terapkan HPP Patungan ke Studio Harga'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button type="button" onClick={() => onOpenRecap(batch)} className="btn btn-outline w-full">
                <FileText className="h-4 w-4" aria-hidden="true" />
                Rekap &amp; drop point
              </button>
              <button type="button" onClick={() => onOpenShare(batch)} className="btn btn-outline w-full">
                <QrCode className="h-4 w-4 text-accent" aria-hidden="true" />
                Bagikan QR / WA
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
