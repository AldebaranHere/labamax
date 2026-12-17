// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { auditBulkCatalog, parseBulkCatalogCsv } from '../core/bulk-audit';
import { evaluateAllChannels } from '../core/channel-fees';
import { getDefaultChannelRules, SKU_PRESETS } from '../storage/demo-store';
import {
  downloadFixedCatalogCsv,
  downloadStrategyCsv,
} from '../storage/export-actions';

describe('export-actions CSV download helpers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('downloads strategy CSV with sanitized filename, BOM blob, and cleans up object URL', () => {
    vi.useFakeTimers();
    const createUrl = vi.fn(() => 'blob:labamax-test');
    const revokeUrl = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createUrl, writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeUrl, writable: true });

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const preset = SKU_PRESETS[0];
    const rules = getDefaultChannelRules();
    const evals = evaluateAllChannels(preset.sku, rules);

    const filename = downloadStrategyCsv(preset.sku, evals);
    expect(filename).toBe('labamax-strategi-kemeja-kain-batik-tulis-lokal.csv');
    expect(createUrl).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1000);
    expect(revokeUrl).toHaveBeenCalledWith('blob:labamax-test');
  });

  it('falls back to produk-umkm when SKU name has only non-alphanumeric symbols', () => {
    Object.defineProperty(URL, 'createObjectURL', { value: vi.fn(() => 'blob:fallback'), writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), writable: true });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const sku = { ...SKU_PRESETS[0].sku, name: '!!! --- ???' };
    const rules = getDefaultChannelRules();
    const filename = downloadStrategyCsv(sku, evaluateAllChannels(sku, rules));
    expect(filename).toBe('labamax-strategi-produk-umkm.csv');
  });

  it('downloads fixed catalog CSV using the audited channel id', () => {
    Object.defineProperty(URL, 'createObjectURL', { value: vi.fn(() => 'blob:fixed'), writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), writable: true });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const rows = parseBulkCatalogCsv(
      'sku,nama_produk,kategori,hpp_modal,harga_jual,diskon_pct\nSKU-1,Batik Uji,Fashion,50000,90000,10'
    );
    const rule = getDefaultChannelRules()[0];
    const audit = auditBulkCatalog(rows, rule, {
      targetMarginPct: 20,
      sapaUmkmVerified: false,
    });

    const filename = downloadFixedCatalogCsv(audit);
    expect(filename).toBe(`labamax-harga-aman-${rule.id}.csv`);
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });
});
