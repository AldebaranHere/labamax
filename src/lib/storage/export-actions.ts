import { buildStrategyCsv } from '../core/csv-export';
import type {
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

export function downloadStrategyCsv(
  sku: SkuInput,
  evaluations: ChannelEvaluation[],
  simulation?: BuyerSimulationResult
): string {
  const csvContent = buildStrategyCsv(sku, evaluations, simulation);
  const filename = `labamax-strategi-${slugifyFilename(sku.name)}.csv`;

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
