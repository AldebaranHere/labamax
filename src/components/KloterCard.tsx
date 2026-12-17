import { useMemo, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileText,
  MapPin,
  QrCode,
  TrendingUp,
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
  const defaultQty = remaining > 0 ? remaining : 0;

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

  return (
    <article
      id={`kloter-${batch.id}`}
      className={`card lift scroll-mt-24 group/card flex flex-col p-6 sm:p-7 ${
        isHighlighted ? 'shadow-[0_0_0_2px_var(--electric)]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="flex min-w-0 items-center gap-1.5 text-sm text-ink-muted">
          <MapPin className="h-4 w-4 shrink-0 text-electric transition-transform duration-300 group-hover/card:-translate-y-0.5" strokeWidth={1.75} aria-hidden="true" />
          <span className="truncate">            {batch.kecamatan} · {batch.supplierName}
          </span>
        </p>
        <span className={`badge shrink-0 ${isFull ? 'badge-safe' : 'badge-neutral'}`}>
          {isFull ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              Kuota penuh
            </>
          ) : isAppliedToStudio ? (
            'Aktif di Studio'
          ) : (
            'Terbuka'
          )}
        </span>
      </div>

      <h3 className="heading mt-3 text-xl text-ink">{batch.namaBarang}</h3>

      <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="metric text-[2rem] text-ink">{formatRupiah(batch.hargaGrosirUnit)}</span>
        <span className="text-sm text-ink-muted">/ {batch.satuan}</span>
        <span className="font-mono-num text-sm text-ink-muted line-through">
          {formatRupiah(batch.hargaEceranUnit)}
        </span>
        <span className="badge bg-frost font-mono-num text-electric">−{hematPct}%</span>
      </div>

      <p className="mt-3 flex items-start gap-2 text-sm text-ink-muted">
        <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-electric" strokeWidth={1.75} aria-hidden="true" />
        <span>          Margin {marginLiftPreview.presetLabel.toLowerCase()}{' '}
          <span className="font-mono-num">{marginLiftPreview.beforeMargin.toFixed(1)}%</span> →{' '}
          <span className="font-mono-num font-semibold text-safe-fg">
            {marginLiftPreview.afterMargin.toFixed(1)}%
          </span>
        </span>
      </p>

      {/* Quota progress */}
      <div className="mt-6">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="font-mono-num font-medium text-ink">
            {batch.currentJoinedQty.toLocaleString('id-ID')} / {batch.moqTarget.toLocaleString('id-ID')}{' '}
            {batch.satuan}
          </span>
          <span className="inline-flex items-center gap-1.5 text-ink-muted">
            <CalendarClock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            {formatDeadlineCountdown(batch.deadlineIso)}
          </span>
        </div>
        <div
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-subtle"
          role="progressbar"
          aria-valuenow={currentFillPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progres kuota ${batch.namaBarang}`}
        >
          <div
            className={`relative h-full overflow-hidden rounded-full transition-all duration-500 ${isFull ? 'bg-profit' : 'bg-electric'} after:absolute after:inset-0 after:-translate-x-full after:bg-gradient-to-r after:from-transparent after:via-white/50 after:to-transparent after:transition-transform after:duration-1000 group-hover/card:after:translate-x-full`}
            style={{ width: `${currentFillPct}%` }}
          />
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
          <Users className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />          {batch.participants.length} UMKM ·{' '}
          <span className="font-mono-num">            {isFull ? 'siap kirim' : `sisa ${remaining.toLocaleString('id-ID')} ${batch.satuan}`}
          </span>
        </p>
      </div>

      {!isFull ? (
        <div className="mt-6 border-t border-line pt-6">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor={`kloter-qty-${batch.id}`} className="text-sm font-medium text-ink">              Ambil
            </label>
            <span className="font-mono-num text-sm font-semibold text-ink">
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
          {savings.projectedFillPct >= 100 && (
            <p className="-mt-1 text-xs text-electric">Porsimu menggenapkan kuota.</p>
          )}

          <dl className="mt-3">
            <div className="kv">
              <dt>Kamu hemat</dt>
              <dd className="!text-safe-fg">+{formatRupiah(savings.totalHematRp)}</dd>
            </div>
            <div className="kv">              <dt>DP {batch.dpPercent}%</dt>
              <dd>{formatRupiah(savings.dpKomitmenRp)}</dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => onRequestJoin(batch, effectiveQty)}
            className="btn btn-dark magnetic mt-4 w-full"
          >
            Gabung kloter
          </button>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="-ml-3 flex items-center">
              <button type="button" onClick={() => onOpenShare(batch)} className="btn btn-ghost btn-sm">
                <QrCode className="h-4 w-4 text-electric" strokeWidth={1.75} aria-hidden="true" />
                Bagikan
              </button>
              <button type="button" onClick={() => onOpenRecap(batch)} className="btn btn-ghost btn-sm">
                Peserta
              </button>
            </div>
            <button type="button" onClick={() => onApplyToStudio(batch)} className="btn btn-ghost btn-sm -mr-3 text-electric">              Coba di Studio
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 border-t border-line pt-6">
          <p className="text-sm text-ink">            Kuota penuh. Harga{' '}
            <span className="font-mono-num font-semibold">
              {formatRupiah(batch.hargaGrosirUnit)}/{batch.satuan}
            </span>{' '}            terkunci.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => onApplyToStudio(batch)} className="btn btn-dark flex-1">              Pakai di Studio
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => onOpenRecap(batch)} className="btn btn-secondary">
              <FileText className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Rekap
            </button>
            <button type="button" onClick={() => onOpenShare(batch)} className="btn btn-secondary">
              <QrCode className="h-4 w-4 text-electric" strokeWidth={1.75} aria-hidden="true" />
              Bagikan
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
