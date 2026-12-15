import { exportFixedCatalogCsv } from '../core/bulk-audit';
import { buildStrategyCsv } from '../core/csv-export';
import type {
  BulkAuditSummary,
  BuyerSimulationResult,
  ChannelEvaluation,
  SkuInput,
} from '../core/types';

function slugifyFilename(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'produk-umkm';
}

function triggerCsvDownload(csvContent: string, filename: string): string {
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([`\uFEFF${csvContent}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return filename;
}

export function downloadStrategyCsv(
  sku: SkuInput,
  evaluations: ChannelEvaluation[],
  simulation?: BuyerSimulationResult
): string {
  const csvContent = buildStrategyCsv(sku, evaluations, simulation);
  const filename = `labamax-strategi-${slugifyFilename(sku.name)}.csv`;
  return triggerCsvDownload(csvContent, filename);
}

export function downloadFixedCatalogCsv(audit: BulkAuditSummary): string {
  const csvContent = exportFixedCatalogCsv(audit);
  const filename = `labamax-harga-aman-${audit.channelId}.csv`;
  return triggerCsvDownload(csvContent, filename);
}
