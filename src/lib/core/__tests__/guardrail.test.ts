import { describe, it, expect } from 'vitest';
import channelRulesData from '../../../data/channel-rules.json';
import skuPresetsData from '../../../data/sku-presets.json';
import type { ChannelRule, SkuInput, SkuPreset } from '../types';
import { evaluateAllChannels } from '../channel-fees';
import { classifyMarginStatus, evaluateGuardrail } from '../guardrail';

const channelRules = channelRulesData as ChannelRule[];
const skuPresets = skuPresetsData as SkuPreset[];

const batikSku: SkuInput = { ...skuPresets[0].sku };
const kopiSku: SkuInput = { ...skuPresets[1].sku };

describe('guardrail: fail-closed margin classification', () => {
  it('classifies zero or negative net profit as RUGI_KRITIS', () => {
    expect(classifyMarginStatus(0, 0, 20)).toBe('RUGI_KRITIS');
    expect(classifyMarginStatus(-1500, -5, 20)).toBe('RUGI_KRITIS');
  });

  it('classifies positive profit below targetMarginPct as MARGIN_TIPIS', () => {
    expect(classifyMarginStatus(3575, 4.41, 20)).toBe('MARGIN_TIPIS');
    expect(classifyMarginStatus(1000, 19.99, 20)).toBe('MARGIN_TIPIS');
  });

  it('classifies net profit meeting or exceeding targetMarginPct as AMAN', () => {
    expect(classifyMarginStatus(20000, 20, 20)).toBe('AMAN');
    expect(classifyMarginStatus(25000, 28.5, 20)).toBe('AMAN');
  });

  it('triggers RUGI_KRITIS fail-closed guardrail when deep promo causes negative net profit', () => {
    const lossSku: SkuInput = {
      ...kopiSku,
      diskonPromoPct: 30,
      enableFoodChannel: true,
    };
    const evaluations = evaluateAllChannels(lossSku, channelRules);
    const summary = evaluateGuardrail(evaluations, lossSku);

    expect(summary.overallStatus).toBe('RUGI_KRITIS');
    expect(summary.worstChannelId).toBe('gofood');
    expect(summary.headline).toContain('rugi');
    expect(summary.recommendedSafePrice).toBeGreaterThan(lossSku.hargaJual);
    expect(summary.savingsPer100Units).toBeGreaterThan(0);
  });

  it('triggers MARGIN_TIPIS on default Batik preset where Tokopedia is thin but positive', () => {
    const evaluations = evaluateAllChannels(batikSku, channelRules);
    const summary = evaluateGuardrail(evaluations, batikSku);

    expect(summary.overallStatus).toBe('MARGIN_TIPIS');
    expect(summary.worstChannelId).toBe('tokopedia');
    expect(summary.recommendedSafePrice).toBeGreaterThan(batikSku.hargaJual);
  });

  it('returns AMAN across all channels once recommendedSafePrice is applied', () => {
    const initialEvals = evaluateAllChannels(batikSku, channelRules);
    const initialGuardrail = evaluateGuardrail(initialEvals, batikSku);

    const safeSku: SkuInput = {
      ...batikSku,
      hargaJual: initialGuardrail.recommendedSafePrice,
    };
    const safeEvals = evaluateAllChannels(safeSku, channelRules);
    const safeGuardrail = evaluateGuardrail(safeEvals, safeSku);

    expect(safeGuardrail.overallStatus).toBe('AMAN');
    expect(safeGuardrail.channels.every((c) => c.status === 'AMAN')).toBe(true);
  });

  it('keeps recommendedSafePrice equal to current hargaJual when all channels are already AMAN', () => {
    const healthySku: SkuInput = {
      ...batikSku,
      hargaJual: 150000,
      diskonPromoPct: 0,
      targetMarginPct: 15,
    };
    const evaluations = evaluateAllChannels(healthySku, channelRules);
    const summary = evaluateGuardrail(evaluations, healthySku);

    expect(summary.overallStatus).toBe('AMAN');
    expect(summary.recommendedSafePrice).toBe(healthySku.hargaJual);
  });

  it('produces per-channel guardrail diagnostics matching the number of active channels', () => {
    const evaluations = evaluateAllChannels(
      { ...kopiSku, enableFoodChannel: true },
      channelRules
    );
    const summary = evaluateGuardrail(evaluations, kopiSku);

    expect(summary.channels).toHaveLength(4);
    for (const ch of summary.channels) {
      expect(ch.message.length).toBeGreaterThan(10);
      expect(Number.isInteger(ch.hargaAmanMinimum)).toBe(true);
    }
  });

  it('handles empty evaluations array gracefully without throwing', () => {
    const summary = evaluateGuardrail([], kopiSku);
    expect(summary.overallStatus).toBe('AMAN');
    expect(summary.channels).toHaveLength(0);
    expect(summary.recommendedSafePrice).toBe(kopiSku.hargaJual);
  });

  it('breaks ties by marginPct when two channels have identical labaBersihPerUnit', () => {
    const evals = evaluateAllChannels(kopiSku, channelRules);
    const tiedA = { ...evals[0], labaBersihPerUnit: 5000, marginPct: 12 };
    const tiedB = { ...evals[1], labaBersihPerUnit: 5000, marginPct: 8 };
    const summary = evaluateGuardrail([tiedA, tiedB], kopiSku);
    expect(summary.worstChannelId).toBe(tiedB.channelId);
  });
});
