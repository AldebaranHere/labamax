import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import sampleCsvRaw from '../../public/sample-katalog-umkm.csv?raw';
import { auditBulkCatalog, parseBulkCatalogCsv } from '../lib/core/bulk-audit';
import { formatRupiah } from '../lib/core/channel-fees';
import type {
  BulkCatalogRowInput,
  ChannelId,
  ChannelRule,
  GuardrailStatus,
  PromoStack,
} from '../lib/core/types';
import { downloadFixedCatalogCsv } from '../lib/storage/export-actions';

interface BulkAuditPanelProps {
  channelRules: ChannelRule[];
  defaultChannelId: ChannelId;
  targetMarginPct: number;
  sapaUmkmVerified: boolean;
  promoStack?: PromoStack;
  onNotify?: (msg: string) => void;
}

function StatusPill({ status }: { status: GuardrailStatus }) {
  if (status === 'RUGI_KRITIS') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-danger-bg px-2 py-0.5 text-xs font-bold text-danger-fg">
        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
        Rugi
      </span>
    );
  }
  if (status === 'MARGIN_TIPIS') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-warn-bg px-2 py-0.5 text-xs font-bold text-warn-fg">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        Tipis
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded bg-safe-bg px-2 py-0.5 text-xs font-bold text-safe-fg">
      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
      Aman
    </span>
  );
}

export function BulkAuditPanel({
  channelRules,
  defaultChannelId,
  targetMarginPct,
  sapaUmkmVerified,
  promoStack,
  onNotify,
}: BulkAuditPanelProps) {
  const [selectedChannelId, setSelectedChannelId] =
    useState<ChannelId>(defaultChannelId);
  const [rows, setRows] = useState<BulkCatalogRowInput[]>(() =>
    parseBulkCatalogCsv(sampleCsvRaw)
  );
  const [sourceLabel, setSourceLabel] = useState<string>(
    'Contoh Katalog 12 SKU UMKM'
  );
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeRule = useMemo(
    () =>
      channelRules.find((r) => r.id === selectedChannelId) ?? channelRules[0],
    [channelRules, selectedChannelId]
  );

  const audit = useMemo(
    () =>
      auditBulkCatalog(rows, activeRule, {
        targetMarginPct,
        sapaUmkmVerified,
        promoStack,
      }),
    [rows, activeRule, targetMarginPct, sapaUmkmVerified, promoStack]
  );

  const ingestCsvText = (text: string, label: string) => {
    const parsed = parseBulkCatalogCsv(text);
    if (parsed.length === 0) {
      setErrorMsg(
        'File CSV kosong atau format header tidak dikenali. Gunakan kolom: sku,nama_produk,kategori,hpp_modal,harga_jual,diskon_pct.'
      );
      return;
    }
    setErrorMsg(null);
    setRows(parsed);
    setSourceLabel(label);
    onNotify?.(`Berhasil memuat ${parsed.length} SKU dari ${label}.`);
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        ingestCsvText(reader.result, file.name);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleLoadSample = () => {
    ingestCsvText(sampleCsvRaw, 'Contoh Katalog 12 SKU UMKM');
  };

  const handleDownloadFixed = () => {
    const filename = downloadFixedCatalogCsv(audit);
    onNotify?.(`CSV Harga Baru Aman diunduh: ${filename}`);
  };

  return (
    <section
      aria-label="Audit katalog banyak SKU via CSV"
      className="space-y-5"
    >
      {/* Upload & Channel Controls */}
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-ink">
              Audit Katalog Massal (CSV Seller Center)
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Unggah CSV produk Anda atau muat contoh 12 SKU untuk mendeteksi
              produk rugi sebelum kampanye 12.12 / payday.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-subtle"
            >
              <FileSpreadsheet
                className="h-4 w-4 text-accent"
                aria-hidden="true"
              />
              <span>Muat Contoh Katalog 12 SKU</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadFixed}
              disabled={audit.totalSkus === 0}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-bold text-white transition-transform hover:bg-accent-hover active:scale-[0.96] disabled:opacity-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Unduh CSV Harga Baru Aman</span>
            </button>
          </div>
        </div>

        {/* Drag and Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`mt-4 flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-5 text-center transition-colors ${
            isDragging
              ? 'border-accent bg-accent-tint'
              : 'border-line-strong bg-ground'
          }`}
        >
          <Upload className="h-5 w-5 text-accent" aria-hidden="true" />
          <p className="text-xs text-ink">
            Tarik file <code>.csv</code> ke sini, atau{' '}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="font-bold text-accent underline underline-offset-2"
            >
              pilih file dari perangkat
            </button>
          </p>
          <p className="font-mono-num text-[11px] text-ink-muted">
            Header: sku,nama_produk,kategori,hpp_modal,harga_jual,diskon_pct ·
            Sumber aktif: {sourceLabel}
          </p>
          <input
            ref={fileInputRef}
            id="bulk-csv-upload"
            name="bulkCsvFile"
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="mt-3 rounded-md border border-[#FCA5A5] bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-fg"
          >
            {errorMsg}
          </p>
        )}

        {/* Channel Switcher for Bulk Audit */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
          <div
            className="flex flex-wrap gap-1.5"
            role="tablist"
            aria-label="Pilih kanal audit massal"
          >
            {channelRules.map((rule) => {
              const active = rule.id === activeRule.id;
              return (
                <button
                  key={rule.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedChannelId(rule.id)}
                  className={`min-h-11 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-accent bg-accent-tint text-accent'
                      : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink'
                  }`}
                >
                  {rule.shortName}
                </button>
              );
            })}
          </div>
          <p className="font-mono-num text-xs text-ink-muted">
            Target margin: {targetMarginPct}% · Rata-rata margin:{' '}
            <strong className="text-ink">{audit.avgMarginPct}%</strong>
          </p>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-line bg-surface p-3.5">
          <span className="block text-xs text-ink-muted">Total SKU Diaudit</span>
          <span className="font-mono-num mt-1 block text-2xl font-extrabold text-ink">
            {audit.totalSkus}
          </span>
        </div>
        <div className="rounded-xl border border-[#FCA5A5] bg-danger-bg p-3.5 text-danger-fg">
          <span className="block text-xs font-semibold">Merah · Rugi Kritis</span>
          <span className="font-mono-num mt-1 block text-2xl font-extrabold">
            {audit.rugiCount}
          </span>
        </div>
        <div className="rounded-xl border border-[#FCD34D] bg-warn-bg p-3.5 text-warn-fg">
          <span className="block text-xs font-semibold">Kuning · Margin Tipis</span>
          <span className="font-mono-num mt-1 block text-2xl font-extrabold">
            {audit.tipisCount}
          </span>
        </div>
        <div className="rounded-xl border border-[#86EFAC] bg-safe-bg p-3.5 text-safe-fg">
          <span className="block text-xs font-semibold">Hijau · Margin Aman</span>
          <span className="font-mono-num mt-1 block text-2xl font-extrabold">
            {audit.amanCount}
          </span>
        </div>
      </div>

      {/* Audit Results Table */}
      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full min-w-[760px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-line bg-subtle text-ink-muted">
              <th className="px-3.5 py-2.5 font-semibold">SKU &amp; Produk</th>
              <th className="px-3 py-2.5 text-right font-semibold">HPP</th>
              <th className="px-3 py-2.5 text-right font-semibold">Harga Jual</th>
              <th className="px-3 py-2.5 text-right font-semibold">Diskon</th>
              <th className="px-3 py-2.5 text-right font-semibold">Potongan</th>
              <th className="px-3 py-2.5 text-right font-semibold">Laba Bersih</th>
              <th className="px-3 py-2.5 text-right font-semibold">Margin</th>
              <th className="px-3 py-2.5 font-semibold">Status</th>
              <th className="px-3.5 py-2.5 text-right font-semibold text-accent">
                Harga Baru Aman
              </th>
            </tr>
          </thead>
          <tbody>
            {audit.rows.map((row) => (
              <tr
                key={`${row.sku}-${row.namaProduk}`}
                className="border-b border-line last:border-b-0 hover:bg-ground"
              >
                <td className="px-3.5 py-2.5">
                  <span className="font-mono-num block text-[11px] text-ink-muted">
                    {row.sku} · {row.kategori}
                  </span>
                  <span className="font-semibold text-ink">{row.namaProduk}</span>
                </td>
                <td className="font-mono-num px-3 py-2.5 text-right text-ink">
                  {formatRupiah(row.hppModal)}
                </td>
                <td className="font-mono-num px-3 py-2.5 text-right text-ink">
                  {formatRupiah(row.hargaJual)}
                </td>
                <td className="font-mono-num px-3 py-2.5 text-right text-ink-muted">
                  {row.diskonPct}%
                </td>
                <td className="font-mono-num px-3 py-2.5 text-right text-ink-muted">
                  -{formatRupiah(row.totalPotongan)}
                </td>
                <td
                  className={`font-mono-num px-3 py-2.5 text-right font-bold ${
                    row.labaBersih <= 0 ? 'text-danger-fg' : 'text-ink'
                  }`}
                >
                  {formatRupiah(row.labaBersih)}
                </td>
                <td className="font-mono-num px-3 py-2.5 text-right font-semibold text-ink">
                  {row.marginPct.toFixed(1)}%
                </td>
                <td className="px-3 py-2.5">
                  <StatusPill status={row.status} />
                </td>
                <td className="font-mono-num px-3.5 py-2.5 text-right font-bold text-accent">
                  {formatRupiah(row.hargaBaruAmanRp)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
