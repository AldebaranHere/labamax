import { calculateChannelMargin } from './channel-fees';
import { escapeCsvField } from './csv-export';
import type {
  BulkAuditRowResult,
  BulkAuditSummary,
  BulkCatalogRowInput,
  ChannelRule,
  PromoStack,
  SkuInput,
} from './types';

function detectDelimiter(input: string): string {
  const firstLine = input.split(/\r?\n/).find((line) => line.trim().length > 0) ?? '';
  if (firstLine.includes('\t')) return '\t';
  const semicolons = (firstLine.match(/;/g) ?? []).length;
  const commas = (firstLine.match(/,/g) ?? []).length;
  if (semicolons > commas) return ';';
  return ',';
}

function parseCsvRecords(input: string): string[][] {
  const cleaned = input.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(cleaned);
  const records: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];

    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (cleaned[i + 1] === '\n') {
        i += 1;
      }
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        records.push(row);
      }
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        records.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) {
      records.push(row);
    }
  }

  return records;
}

function parseNumericCell(value: string | undefined): number {
  if (!value) return 0;
  const cleaned = value.replace(/[^\d.-]/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function parseBulkCatalogCsv(csvText: string): BulkCatalogRowInput[] {
  const records = parseCsvRecords(csvText);
  if (records.length <= 1) return [];

  const headerMap = new Map<string, number>();
  records[0].forEach((col, idx) => {
    headerMap.set(col.toLowerCase().trim(), idx);
  });

  const idxSku = headerMap.get('sku') ?? 0;
  const idxNama = headerMap.get('nama_produk') ?? 1;
  const idxKategori = headerMap.get('kategori') ?? 2;
  const idxHpp = headerMap.get('hpp_modal') ?? 3;
  const idxHarga = headerMap.get('harga_jual') ?? 4;
  const idxDiskon = headerMap.get('diskon_pct') ?? 5;

  const rows: BulkCatalogRowInput[] = [];
  for (let i = 1; i < records.length; i++) {
    const rec = records[i];
    const sku = rec[idxSku] ?? `SKU-${i}`;
    const namaProduk = rec[idxNama] ?? '';
    if (!namaProduk) continue;

    rows.push({
      sku,
      namaProduk,
      kategori: rec[idxKategori] ?? 'UMKM',
      hppModal: Math.max(0, Math.round(parseNumericCell(rec[idxHpp]))),
      hargaJual: Math.max(0, Math.round(parseNumericCell(rec[idxHarga]))),
      diskonPct: Math.min(
        80,
        Math.max(0, parseNumericCell(rec[idxDiskon]))
      ),
    });
  }

  return rows;
}

export interface BulkAuditOptions {
  targetMarginPct?: number;
  sapaUmkmVerified?: boolean;
  promoStack?: PromoStack;
}

export function auditBulkCatalog(
  rows: BulkCatalogRowInput[],
  channelRule: ChannelRule,
  options: BulkAuditOptions = {}
): BulkAuditSummary {
  const targetMarginPct = options.targetMarginPct ?? 20;
  const sapaUmkmVerified = options.sapaUmkmVerified ?? false;

  const auditedRows: BulkAuditRowResult[] = rows.map((row) => {
    const skuInput: SkuInput = {
      name: row.namaProduk,
      category: row.kategori,
      hppBahan: row.hppModal,
      biayaKemasan: 0,
      biayaOperasionalUnit: 0,
      hargaJual: row.hargaJual,
      diskonPromoPct: row.diskonPct,
      kenaikanBahanPct: 0,
      targetMarginPct,
      bundleQty: 1,
      sapaUmkmVerified,
      enableFoodChannel: channelRule.isFoodChannel,
      promoStack: options.promoStack,
    };

    const ev = calculateChannelMargin(skuInput, channelRule);
    return {
      ...row,
      channelId: channelRule.id,
      channelName: channelRule.name,
      hargaSetelahPromo: ev.hargaSetelahPromo,
      totalPotongan: ev.totalPotongan,
      labaBersih: ev.labaBersih,
      marginPct: ev.marginPct,
      hargaBaruAmanRp: ev.hargaAmanMinimum,
      roasFloor: ev.roasFloor,
      status: ev.status,
    };
  });

  let rugiCount = 0;
  let tipisCount = 0;
  let amanCount = 0;
  let marginSum = 0;

  for (const r of auditedRows) {
    if (r.status === 'RUGI_KRITIS') rugiCount += 1;
    else if (r.status === 'MARGIN_TIPIS') tipisCount += 1;
    else amanCount += 1;
    marginSum += r.marginPct;
  }

  return {
    channelId: channelRule.id,
    channelName: channelRule.name,
    targetMarginPct,
    totalSkus: auditedRows.length,
    rugiCount,
    tipisCount,
    amanCount,
    avgMarginPct:
      auditedRows.length > 0
        ? Number((marginSum / auditedRows.length).toFixed(2))
        : 0,
    rows: auditedRows,
  };
}

export function exportFixedCatalogCsv(audit: BulkAuditSummary): string {
  const toRow = (fields: Array<string | number | boolean>) =>
    fields.map(escapeCsvField).join(',');

  const lines: string[] = [
    toRow([
      'sku',
      'nama_produk',
      'kategori',
      'hpp_modal',
      'harga_jual',
      'diskon_pct',
      'Kanal',
      'Potongan Kanal (Rp)',
      'Laba Bersih (Rp)',
      'Margin (%)',
      'Status',
      'Harga Baru Aman (Rp)',
    ]),
  ];

  for (const r of audit.rows) {
    lines.push(
      toRow([
        r.sku,
        r.namaProduk,
        r.kategori,
        r.hppModal,
        r.hargaJual,
        r.diskonPct,
        r.channelName,
        r.totalPotongan,
        r.labaBersih,
        r.marginPct,
        r.status,
        r.hargaBaruAmanRp,
      ])
    );
  }

  return `${lines.join('\r\n')}\r\n`;
}
