import { describe, it, expect } from 'vitest';
import channelRulesData from '../../../data/channel-rules.json';
import skuPresetsData from '../../../data/sku-presets.json';
import type { ChannelRule, SkuInput, SkuPreset } from '../types';
import { evaluateAllChannels } from '../channel-fees';
import { simulateBuyers } from '../buyer-simulator';
import { buildStrategyCsv, escapeCsvField } from '../csv-export';

const channelRules = channelRulesData as ChannelRule[];
const skuPresets = skuPresetsData as SkuPreset[];
const batikPreset = skuPresets[0];
const batikSku: SkuInput = { ...batikPreset.sku };

describe('csv-export: RFC 4180 compliance & strategy export', () => {
  it('leaves plain strings and numbers unquoted', () => {
    expect(escapeCsvField('Shopee')).toBe('Shopee');
    expect(escapeCsvField(90000)).toBe('90000');
  });

  it('quotes fields containing commas, double quotes, or newlines per RFC 4180', () => {
    expect(escapeCsvField('Batik, Tulis')).toBe('"Batik, Tulis"');
    expect(escapeCsvField('Kopi "Susu"')).toBe('"Kopi ""Susu"""');
    expect(escapeCsvField('Baris 1\nBaris 2')).toBe('"Baris 1\nBaris 2"');
  });

  it('uses CRLF line endings and includes header + one row per active channel', () => {
    const evals = evaluateAllChannels(batikSku, channelRules);
    const csv = buildStrategyCsv(batikSku, evals);

    expect(csv).toContain('\r\n');
    const lines = csv.split('\r\n').filter((l) => l.length > 0);
    // 1 header + 3 active channels (Tokopedia, Shopee, Direct)
    expect(lines).toHaveLength(4);
    expect(lines[0]).toContain('Kanal');
    expect(lines[0]).toContain('Harga Aman Minimum (Rp)');
    expect(lines[1]).toContain('Tokopedia / TikTok Shop');
    expect(lines[2]).toContain('Shopee');
    expect(lines[3]).toContain('Jual Langsung (Direct / QRIS)');
  });

  it('properly escapes SKU names containing commas and quotes in the exported CSV', () => {
    const trickySku: SkuInput = {
      ...batikSku,
      name: 'Batik "Premium", Solo',
    };
    const evals = evaluateAllChannels(trickySku, channelRules);
    const csv = buildStrategyCsv(trickySku, evals);

    expect(csv).toContain('"Batik ""Premium"", Solo"');
  });

  it('appends 300-buyer simulation & P10/P50/P90 summary section when simulation is provided', () => {
    const evals = evaluateAllChannels(batikSku, channelRules);
    const sim = simulateBuyers(
      batikSku,
      channelRules[0],
      batikPreset.referencePriceRp,
      42
    );
    const csv = buildStrategyCsv(batikSku, evals, sim);

    expect(csv).toContain('Ringkasan Simulasi 300 Pembeli');
    expect(csv).toContain('Harga Optimal (Rp)');
    expect(csv).toContain('P10 Hari Sepi (Rp)');
    expect(csv).toContain('P50 Normal (Rp)');
    expect(csv).toContain('P90 Ramai (Rp)');
  });
});
