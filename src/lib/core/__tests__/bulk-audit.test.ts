import { describe, it, expect } from 'vitest';
import channelRulesData from '../../../data/channel-rules.json';
import sampleCsvText from '../../../data/sample-katalog-umkm.csv?raw';
import type { ChannelRule } from '../types';
import {
  auditBulkCatalog,
  exportFixedCatalogCsv,
  parseBulkCatalogCsv,
} from '../bulk-audit';

const channelRules = channelRulesData as ChannelRule[];
const tokopediaRule = channelRules.find((r) => r.id === 'tokopedia')!;
const shopeeRule = channelRules.find((r) => r.id === 'shopee')!;

describe('bulk-audit: RFC 4180 CSV parser', () => {
  it('parses public/sample-katalog-umkm.csv into 12 valid Indonesian UMKM SKUs', () => {
    const rows = parseBulkCatalogCsv(sampleCsvText);
    expect(rows).toHaveLength(12);
    expect(rows[0]).toEqual({
      sku: 'SKN-001',
      namaProduk: 'Serum Niacinamide 10% 20ml',
      kategori: 'Skincare',
      hppModal: 38000,
      hargaJual: 79000,
      diskonPct: 25,
    });
  });

  it('handles UTF-8 BOM, CRLF line endings, quoted commas, and escaped double quotes', () => {
    const csv =
      '\uFEFFsku,nama_produk,kategori,hpp_modal,harga_jual,diskon_pct\r\n' +
      'SKU-1,"Batik ""Solo"", Premium",Fashion,55000,95000,10\r\n' +
      'SKU-2,"Kopi, Gula Aren",F&B,14000,28000,15\r\n';

    const rows = parseBulkCatalogCsv(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0].namaProduk).toBe('Batik "Solo", Premium');
    expect(rows[1].namaProduk).toBe('Kopi, Gula Aren');
  });

  it('returns empty array on blank or header-only CSV', () => {
    expect(parseBulkCatalogCsv('')).toEqual([]);
    expect(
      parseBulkCatalogCsv('sku,nama_produk,kategori,hpp_modal,harga_jual,diskon_pct\n')
    ).toEqual([]);
  });

  it('auto-detects and parses tab-separated (TSV) rows pasted from Excel or Google Sheets', () => {
    const tsv =
      'sku\tnama_produk\tkategori\thpp_modal\tharga_jual\tdiskon_pct\n' +
      'XL-01\tKopi Susu Literan\tF&B\t35000\t75000\t10\n' +
      'XL-02\tBrownies Panggang\tF&B\t28000\t55000\t15\n';

    const rows = parseBulkCatalogCsv(tsv);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      sku: 'XL-01',
      namaProduk: 'Kopi Susu Literan',
      kategori: 'F&B',
      hppModal: 35000,
      hargaJual: 75000,
      diskonPct: 10,
    });
    expect(rows[1].diskonPct).toBe(15);
  });

  it('auto-detects and parses semicolon-separated (;) rows from Indonesian/European Excel exports', () => {
    const semi =
      'sku;nama_produk;kategori;hpp_modal;harga_jual;diskon_pct\r\n' +
      'ID-01;Batik Cap Pekalongan;Fashion;48000;89000;10\r\n';

    const rows = parseBulkCatalogCsv(semi);
    expect(rows).toHaveLength(1);
    expect(rows[0].sku).toBe('ID-01');
    expect(rows[0].hppModal).toBe(48000);
    expect(rows[0].hargaJual).toBe(89000);
  });
});

describe('bulk-audit: batch margin audit & fixed CSV export', () => {
  it('classifies all 12 sample SKUs into RUGI_KRITIS, MARGIN_TIPIS, and AMAN with exact sum', () => {
    const rows = parseBulkCatalogCsv(sampleCsvText);
    const audit = auditBulkCatalog(rows, tokopediaRule, { targetMarginPct: 20 });

    expect(audit.totalSkus).toBe(12);
    expect(audit.rugiCount + audit.tipisCount + audit.amanCount).toBe(12);
    // Sample catalog intentionally contains all 3 buckets
    expect(audit.rugiCount).toBeGreaterThan(0);
    expect(audit.tipisCount).toBeGreaterThan(0);
    expect(audit.amanCount).toBeGreaterThan(0);

    for (const row of audit.rows) {
      expect(Number.isInteger(row.labaBersih)).toBe(true);
      expect(Number.isInteger(row.hargaBaruAmanRp)).toBe(true);
      expect(row.hargaBaruAmanRp).toBeGreaterThan(0);
    }
  });

  it('exports RFC 4180 fixed catalog CSV containing the Harga Baru Aman (Rp) column', () => {
    const rows = parseBulkCatalogCsv(sampleCsvText);
    const audit = auditBulkCatalog(rows, shopeeRule, { targetMarginPct: 20 });
    const csv = exportFixedCatalogCsv(audit);

    expect(csv).toContain('\r\n');
    const lines = csv.split('\r\n').filter((l) => l.length > 0);
    expect(lines).toHaveLength(13); // 1 header + 12 SKUs
    expect(lines[0]).toContain('Harga Baru Aman (Rp)');
    expect(lines[1]).toContain('SKN-001');
  });
});
