import { useMemo, useRef, useState } from 'react';
import { ClipboardPaste, Download, FileSpreadsheet, Upload } from 'lucide-react';
import sampleCsvRaw from '../data/sample-katalog-umkm.csv?raw';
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
  const [dot, label, tone] =
    status === 'RUGI_KRITIS'
      ? ['dot-danger', 'Merah', 'text-danger-fg']
      : status === 'MARGIN_TIPIS'
        ? ['dot-warn', 'Kuning', 'text-warn-fg']
        : ['dot-safe', 'Hijau', 'text-safe-fg'];
  return (
    <span className={`inline-flex items-center gap-2 text-xs font-semibold ${tone}`}>
      <span className={`dot ${dot}`} aria-hidden="true" />
      {label}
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
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<GuardrailStatus | 'ALL'>('ALL');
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

  const filteredRows =
    filter === 'ALL' ? audit.rows : audit.rows.filter((r) => r.status === filter);
  const total = Math.max(1, audit.totalSkus);
  const TRIAGE: Array<{ key: GuardrailStatus; label: string; count: number; color: string; dot: string }> = [
    { key: 'RUGI_KRITIS', label: 'Merah · rugi', count: audit.rugiCount, color: '#DC2626', dot: 'dot-danger' },
    { key: 'MARGIN_TIPIS', label: 'Kuning · tipis', count: audit.tipisCount, color: '#D97706', dot: 'dot-warn' },
    { key: 'AMAN', label: 'Hijau · aman', count: audit.amanCount, color: '#16A34A', dot: 'dot-safe' },
  ];

  return (
    <section aria-label="Audit katalog banyak SKU via CSV" className="space-y-6">
      {/* Source + channel */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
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
          className={`flex flex-col justify-between gap-4 rounded-[18px] border border-dashed p-5 transition-colors lg:col-span-7 ${
            isDragging ? 'border-accent bg-accent-tint' : 'border-(--hair-strong) bg-surface'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-subtle text-ink" aria-hidden="true">
              <Upload className="h-5 w-5" />
            </span>
            <div>
              <h2 className="sec-title">Audit seluruh katalog</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
                Tarik CSV dari Seller Center ke sini, atau{' '}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="font-semibold text-ink underline decoration-(--hair-strong) underline-offset-4 hover:decoration-ink"
                >
                  pilih file
                </button>
                . Semua dihitung di browser kamu.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono-num text-[11px] text-ink-muted">
              sku, nama_produk, kategori, hpp_modal, harga_jual, diskon_pct
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-expanded={showPasteBox}
                onClick={() => setShowPasteBox((prev) => !prev)}
                className="btn btn-outline btn-sm"
              >
                <ClipboardPaste className="h-4 w-4 text-accent" aria-hidden="true" />
                Tempel dari Excel / Sheets
              </button>
              <button type="button" onClick={handleLoadSample} className="btn btn-outline btn-sm">
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                Muat contoh 12 SKU
              </button>
            </div>
          </div>
          {showPasteBox && (
            <div className="space-y-2.5 rounded-lg border border-accent/35 bg-ground p-3.5">
              <label
                htmlFor="bulk-excel-paste"
                className="block text-xs font-semibold text-ink"
              >
                Tempel langsung dari Excel / Google Sheets (Tab, Titik Koma, atau Koma otomatis terdeteksi)
              </label>
              <textarea
                id="bulk-excel-paste"
                name="bulkExcelPaste"
                rows={4}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={'sku\tnama_produk\tkategori\thpp_modal\tharga_jual\tdiskon_pct\nXL-01\tKopi Susu Literan\tF&B\t35000\t75000\t10'}
                className="font-mono-num w-full rounded-md border border-line bg-surface p-2.5 text-base text-ink sm:text-xs"
              />
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPasteText('');
                    setShowPasteBox(false);
                  }}
                  className="btn btn-outline btn-sm"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    ingestCsvText(pasteText, 'Tempelan Excel / Sheets');
                    setShowPasteBox(false);
                  }}
                  className="btn btn-primary btn-sm"
                >
                  Audit Data Tempelan
                </button>
              </div>
            </div>
          )}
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

        <div className="flex flex-col justify-between gap-4 rounded-[18px] border border-white/12 bg-[#181A20] p-5 text-white lg:col-span-5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-mono-num text-[11px] uppercase tracking-[0.08em] text-[#94A3B8]">Sumber</span>
            <span className="truncate text-sm font-medium">{sourceLabel}</span>
          </div>
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="font-mono-num block text-[11px] uppercase tracking-[0.08em] text-[#94A3B8]">SKU diaudit</span>
              <span className="figure mt-1 block text-5xl">{audit.totalSkus}</span>
            </div>
            <div className="text-right">
              <span className="font-mono-num block text-[11px] uppercase tracking-[0.08em] text-[#94A3B8]">Rata-rata margin</span>
              <span className="figure mt-1 block text-3xl">{audit.avgMarginPct}%</span>
              <span className="font-mono-num text-[11px] text-[#94A3B8]">target {targetMarginPct}%</span>
            </div>
          </div>
        </div>
      </div>

      {errorMsg && (
        <p role="alert" className="rounded-xl border border-[#FCA5A5] bg-danger-bg px-4 py-3 text-sm font-medium text-danger-fg">
          {errorMsg}
        </p>
      )}

      {/* Triage: one proportional bar, the counts double as filters */}
      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="seg" role="tablist" aria-label="Pilih kanal audit massal">
            {channelRules.map((rule) => (
              <button
                key={rule.id}
                type="button"
                role="tab"
                aria-selected={rule.id === activeRule.id}
                onClick={() => setSelectedChannelId(rule.id)}
                className="seg-item"
              >
                {rule.shortName}
              </button>
            ))}
          </div>
          <button type="button" onClick={handleDownloadFixed} disabled={audit.totalSkus === 0} className="btn btn-primary">
            <Download className="h-4 w-4" aria-hidden="true" />
            Unduh CSV harga baru aman
          </button>
        </div>

        <div className="mt-5 flex h-3 w-full gap-[3px] overflow-hidden rounded-full" role="img" aria-label={`${audit.rugiCount} rugi, ${audit.tipisCount} tipis, ${audit.amanCount} aman`}>
          {TRIAGE.map((t) => (
            <span key={t.key} className="bar-seg block h-full" style={{ flexGrow: t.count / total, flexBasis: 0, backgroundColor: t.color }} />
          ))}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-6" role="group" aria-label="Saring berdasarkan status">
          {TRIAGE.map((t) => {
            const active = filter === t.key;
            return (
              <button
                key={t.key}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(active ? 'ALL' : t.key)}
                className={`group flex min-h-11 flex-col items-start rounded-xl px-2 py-1.5 text-left transition-colors sm:px-3 ${
                  active ? 'bg-surface shadow-[0_0_0_1.5px_var(--ink-primary)]' : 'hover:bg-surface/70'
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-medium text-ink-muted group-hover:text-ink">
                  <span className={`dot ${t.dot}`} aria-hidden="true" />
                  {t.label}
                </span>
                <span className="figure mt-1 text-3xl text-ink sm:text-4xl">{t.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Ledger */}
      <div className="overflow-x-auto rounded-2xl border border-ink/90">
        <table className="ledger min-w-205">
          <thead>
            <tr>
              <th className="text-left">SKU · produk</th>
              <th className="text-right">HPP</th>
              <th className="text-right">Harga</th>
              <th className="text-right">Disk</th>
              <th className="text-right">Potongan</th>
              <th className="text-right">Laba</th>
              <th className="text-right">Margin</th>
              <th className="text-left">Status</th>
              <th className="text-right">Harga baru aman</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((row) => (
              <tr key={`${row.sku}-${row.namaProduk}`} data-status={row.status}>
                <td>
                  <span className="font-mono-num block text-[11px] text-ink-muted">
                    {row.sku} · {row.kategori}
                  </span>
                  <span className="font-medium text-ink">{row.namaProduk}</span>
                </td>
                <td className="num text-ink-muted">{formatRupiah(row.hppModal)}</td>
                <td className="num text-ink">{formatRupiah(row.hargaJual)}</td>
                <td className="num text-ink-muted">{row.diskonPct}%</td>
                <td className="num text-ink-muted">−{formatRupiah(row.totalPotongan)}</td>
                <td className={`num font-semibold ${row.labaBersih <= 0 ? 'text-danger-fg' : 'text-ink'}`}>
                  {formatRupiah(row.labaBersih)}
                </td>
                <td className={`num font-semibold ${row.status === 'RUGI_KRITIS' ? 'text-danger-fg' : row.status === 'MARGIN_TIPIS' ? 'text-warn-fg' : 'text-safe-fg'}`}>
                  {row.marginPct.toFixed(1)}%
                </td>
                <td>
                  <StatusPill status={row.status} />
                </td>
                <td className="num">
                  <span className="rounded-md bg-accent-tint px-2 py-1 font-semibold text-accent">
                    {formatRupiah(row.hargaBaruAmanRp)}
                  </span>
                </td>
              </tr>
            ))}
            {filteredRows.length === 0 && (
              <tr>
                <td colSpan={9} className="py-8 text-center text-sm text-ink-muted">
                  Tidak ada SKU dengan status ini.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
