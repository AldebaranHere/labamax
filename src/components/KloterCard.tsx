import { useMemo, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileText,
  MapPin,
  Store,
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
  return `Sisa ${diffDays} hari (${deadlineIso})`;
}

export function KloterCard({
  batch,
  channelRules,
  isHighlighted,
  isAppliedToStudio,
  onRequestJoin,
  onOpenRecap,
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
      className={`flex flex-col rounded-xl border bg-surface p-4 sm:p-5 transition-colors ${
        isHighlighted
          ? 'border-accent ring-2 ring-accent/20'
          : 'border-line hover:border-line-strong'
      }`}
    >
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded bg-subtle px-2 py-0.5 text-xs font-semibold text-ink">
              <MapPin className="h-3 w-3 text-accent" aria-hidden="true" />
              Kec. {batch.kecamatan}
            </span>
            <span className="font-mono-num rounded bg-accent-tint px-2 py-0.5 text-xs font-bold text-accent">
              Hemat -{hematPct}%
            </span>
            {isAppliedToStudio && (
              <span className="rounded bg-safe-bg px-2 py-0.5 text-xs font-bold text-safe-fg">
                Aktif di Studio
              </span>
            )}
          </div>
          <h3 className="mt-2 text-base font-bold text-ink">
            {batch.namaBarang}
          </h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
            <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{batch.supplierName}</span>
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold ${
            isFull ? 'bg-safe-bg text-safe-fg' : 'bg-warn-bg text-warn-fg'
          }`}
        >
          {isFull ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Kuota Penuh 100%
            </>
          ) : (
            'Terbuka'
          )}
        </span>
      </div>

      {/* Price Comparison Strip */}
      <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg bg-subtle p-3">
        <div>
          <span className="block text-xs text-ink-muted">Harga Eceran</span>
          <span className="font-mono-num mt-0.5 block text-sm font-semibold text-ink-muted line-through">
            {formatRupiah(batch.hargaEceranUnit)} / {batch.satuan}
          </span>
        </div>
        <div className="text-right">
          <span className="block text-xs font-semibold text-accent">
            Harga Patungan MOQ
          </span>
          <span className="font-mono-num mt-0.5 block text-base font-extrabold text-accent">
            {formatRupiah(batch.hargaGrosirUnit)} / {batch.satuan}
          </span>
        </div>
      </div>

      {/* Concrete Margin Lift Pill */}
      <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-accent/25 bg-accent-tint/60 px-3 py-2 text-xs text-accent">
        <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          <strong>{marginLiftPreview.presetLabel}:</strong> HPP turun{' '}
          <strong className="font-mono-num">
            {formatRupiah(marginLiftPreview.hematPerUnit)}
          </strong>{' '}
          → Margin {marginLiftPreview.channelShort} naik{' '}
          <span className="font-mono-num">
            {marginLiftPreview.beforeMargin.toFixed(1)}%
          </span>{' '}
          →{' '}
          <strong className="font-mono-num">
            {marginLiftPreview.afterMargin.toFixed(1)}%
          </strong>
        </span>
      </div>

      {/* Quota Progress Bar */}
      <div className="mt-3">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="font-mono-num font-semibold text-ink">
            {batch.currentJoinedQty.toLocaleString('id-ID')} /{' '}
            {batch.moqTarget.toLocaleString('id-ID')} {batch.satuan} (
            {currentFillPct}%)
          </span>
          <span className="inline-flex items-center gap-1 text-ink-muted">
            <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDeadlineCountdown(batch.deadlineIso)}
          </span>
        </div>
        <div
          className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-subtle"
          role="progressbar"
          aria-valuenow={currentFillPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progres kuota ${batch.namaBarang}`}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isFull ? 'bg-accent' : 'bg-[#D97706]'
            }`}
            style={{ width: `${currentFillPct}%` }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {batch.participants.length} UMKM bergabung
          </span>
          <span className="font-mono-num">
            {isFull
              ? 'Siap kirim ke Drop Point'
              : `Sisa kuota: ${remaining.toLocaleString('id-ID')} ${batch.satuan}`}
          </span>
        </div>
      </div>

      {/* Join Controls OR Full Quota Actions */}
      {!isFull ? (
        <div className="mt-4 space-y-3 rounded-lg border border-line bg-ground p-3.5">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor={`kloter-qty-${batch.id}`}
                className="text-xs font-semibold text-ink"
              >
                Jumlah Ambil Anda ({batch.satuan})
              </label>
              <span className="font-mono-num text-sm font-bold text-accent">
                {effectiveQty.toLocaleString('id-ID')} {batch.satuan}
                {savings.projectedFillPct >= 100 ? ' (Tembus 100%!)' : ''}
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

          <dl className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded border border-line bg-surface p-2">
              <dt className="text-ink-muted">Total Hemat Anda</dt>
              <dd className="font-mono-num mt-0.5 font-bold text-accent">
                +{formatRupiah(savings.totalHematRp)}
              </dd>
            </div>
            <div className="rounded border border-line bg-surface p-2">
              <dt className="text-ink-muted">
                DP Komitmen ({batch.dpPercent}%)
              </dt>
              <dd className="font-mono-num mt-0.5 font-bold text-ink">
                {formatRupiah(savings.dpKomitmenRp)}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => onRequestJoin(batch, effectiveQty)}
            className="min-h-11 w-full rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white transition-transform hover:bg-accent-hover active:scale-[0.96]"
          >
            Gabung Kloter (DP {batch.dpPercent}%)
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-2.5 rounded-lg border border-[#86EFAC] bg-safe-bg/60 p-3.5">
          <p className="text-xs font-semibold text-safe-fg">
            Kuota 100% terpenuhi! Harga grosir{' '}
            <span className="font-mono-num">
              {formatRupiah(batch.hargaGrosirUnit)}/{batch.satuan}
            </span>{' '}
            terkunci dan rekap tagihan + Drop Point siap dibuka.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onApplyToStudio(batch)}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md bg-accent px-3.5 py-2 text-xs font-bold text-white transition-transform hover:bg-accent-hover active:scale-[0.96]"
            >
              <span>Terapkan HPP Patungan ke Studio Harga</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onOpenRecap(batch)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-2 text-xs font-semibold text-ink hover:bg-subtle"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Rekap &amp; Drop Point</span>
            </button>
          </div>
        </div>
      )}

      {!isFull && (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 text-xs">
          <button
            type="button"
            onClick={() => onOpenRecap(batch)}
            className="min-h-11 font-medium text-ink-muted underline-offset-2 hover:text-ink hover:underline"
          >
            Lihat Drop Point &amp; Peserta
          </button>

          <button
            type="button"
            onClick={() => onApplyToStudio(batch)}
            className="min-h-11 font-semibold text-accent underline-offset-2 hover:underline"
          >
            Simulasikan HPP di Studio →
          </button>
        </div>
      )}
    </article>
  );
}
