import type {
  BuyerSimulationResult,
  ChannelEvaluation,
  SkuInput,
} from './types';

export function escapeCsvField(value: string | number | boolean): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsvRow(fields: Array<string | number | boolean>): string {
  return fields.map(escapeCsvField).join(',');
}

export function buildStrategyCsv(
  sku: SkuInput,
  evaluations: ChannelEvaluation[],
  simulation?: BuyerSimulationResult
): string {
  const rows: string[] = [];

  rows.push(
    toCsvRow([
      'Produk',
      'Kategori',
      'Kanal',
      'Qty Bundling',
      'SAPA UMKM (-50%)',
      'Harga Jual Unit (Rp)',
      'Diskon Promo (%)',
      'Kenaikan Bahan (%)',
      'Harga Setelah Promo Order (Rp)',
      'HPP Efektif Order (Rp)',
      'Total Potongan Kanal (Rp)',
      'Hemat SAPA UMKM (Rp)',
      'Laba Bersih Order (Rp)',
      'Laba Bersih Unit (Rp)',
      'Margin Bersih (%)',
      'Target Margin (%)',
      'Harga Aman Minimum (Rp)',
      'Status Guardrail',
    ])
  );

  for (const ev of evaluations) {
    rows.push(
      toCsvRow([
        sku.name,
        sku.category,
        ev.channelName,
        ev.bundleQty,
        sku.sapaUmkmVerified ? 'Aktif' : 'Nonaktif',
        Math.round(sku.hargaJual),
        sku.diskonPromoPct,
        sku.kenaikanBahanPct,
        ev.hargaSetelahPromo,
        ev.effectiveHpp,
        ev.totalPotongan,
        ev.sapaSavingsRp,
        ev.labaBersih,
        ev.labaBersihPerUnit,
        ev.marginPct,
        sku.targetMarginPct,
        ev.hargaAmanMinimum,
        ev.status,
      ])
    );
  }

  if (simulation) {
    rows.push('');
    rows.push(toCsvRow(['Ringkasan Simulasi 300 Pembeli', simulation.channelName]));
    rows.push(
      toCsvRow([
        'Total Pembeli',
        'Beli',
        'Tunggu Promo',
        'Batal Mahal',
        'Konversi (%)',
        'Estimasi Laba Bersih (Rp)',
        'Harga Optimal (Rp)',
        'Laba Optimal (Rp)',
        'P10 Hari Sepi (Rp)',
        'P50 Normal (Rp)',
        'P90 Ramai (Rp)',
      ])
    );
    rows.push(
      toCsvRow([
        simulation.totalBuyers,
        simulation.beliCount,
        simulation.tungguPromoCount,
        simulation.batalMahalCount,
        simulation.conversionPct,
        simulation.totalNetProfitRp,
        simulation.optimalPricePoint.hargaJual,
        simulation.optimalPricePoint.totalNetProfitRp,
        simulation.riskBand.p10NetProfitRp,
        simulation.riskBand.p50NetProfitRp,
        simulation.riskBand.p90NetProfitRp,
      ])
    );
  }

  return `${rows.join('\r\n')}\r\n`;
}
