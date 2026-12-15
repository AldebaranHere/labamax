import { describe, it, expect } from 'vitest';
import channelRulesData from '../../../data/channel-rules.json';
import skuPresetsData from '../../../data/sku-presets.json';
import type { ChannelRule, SkuInput, SkuPreset } from '../types';
import {
  mulberry32,
  runMonteCarloRiskBand,
  runPriceSweep,
  simulateBuyers,
  TOTAL_BUYERS,
} from '../buyer-simulator';

const channelRules = channelRulesData as ChannelRule[];
const skuPresets = skuPresetsData as SkuPreset[];

const tokopediaRule = channelRules.find((r) => r.id === 'tokopedia')!;
const directRule = channelRules.find((r) => r.id === 'direct')!;
const batikPreset = skuPresets[0];
const batikSku: SkuInput = { ...batikPreset.sku };

describe('buyer-simulator: seeded mulberry32 PRNG', () => {
  it('produces identical sequences for identical seeds', () => {
    const rngA = mulberry32(42);
    const rngB = mulberry32(42);

    const seqA = Array.from({ length: 20 }, () => rngA());
    const seqB = Array.from({ length: 20 }, () => rngB());

    expect(seqA).toEqual(seqB);
  });

  it('produces distinct sequences for different seeds', () => {
    const rngA = mulberry32(42);
    const rngB = mulberry32(99);

    const seqA = Array.from({ length: 10 }, () => rngA());
    const seqB = Array.from({ length: 10 }, () => rngB());

    expect(seqA).not.toEqual(seqB);
  });

  it('always returns values in [0, 1)', () => {
    const rng = mulberry32(2026);
    for (let i = 0; i < 500; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('buyer-simulator: 300-buyer cohort simulation', () => {
  it('simulates exactly 300 buyers with exact cohort breakdown (105/90/60/45)', () => {
    const result = simulateBuyers(
      batikSku,
      tokopediaRule,
      batikPreset.referencePriceRp,
      1337
    );

    expect(TOTAL_BUYERS).toBe(300);
    expect(result.totalBuyers).toBe(300);
    expect(result.buyers).toHaveLength(300);

    const byCohort = Object.fromEntries(
      result.cohorts.map((c) => [c.cohort, c.total])
    );
    expect(byCohort).toEqual({
      mahasiswa: 105,
      pemburu_promo: 90,
      pelanggan_loyal: 60,
      pembeli_hadiah: 45,
    });
  });

  it('conserves buyer count: beli + tungguPromo + batalMahal === 300', () => {
    const result = simulateBuyers(
      batikSku,
      tokopediaRule,
      batikPreset.referencePriceRp,
      1337
    );

    expect(
      result.beliCount + result.tungguPromoCount + result.batalMahalCount
    ).toBe(300);

    const cohortBeliSum = result.cohorts.reduce((s, c) => s + c.beli, 0);
    const cohortTungguSum = result.cohorts.reduce(
      (s, c) => s + c.tungguPromo,
      0
    );
    const cohortBatalSum = result.cohorts.reduce((s, c) => s + c.batalMahal, 0);

    expect(cohortBeliSum).toBe(result.beliCount);
    expect(cohortTungguSum).toBe(result.tungguPromoCount);
    expect(cohortBatalSum).toBe(result.batalMahalCount);
  });

  it('is 100% deterministic for identical inputs and seed', () => {
    const run1 = simulateBuyers(
      batikSku,
      tokopediaRule,
      batikPreset.referencePriceRp,
      2027
    );
    const run2 = simulateBuyers(
      batikSku,
      tokopediaRule,
      batikPreset.referencePriceRp,
      2027
    );

    expect(run1).toEqual(run2);
  });

  it('reduces conversion when selling price increases sharply', () => {
    const lowPrice = simulateBuyers(
      { ...batikSku, hargaJual: 75000, diskonPromoPct: 0 },
      directRule,
      batikPreset.referencePriceRp,
      100
    );
    const highPrice = simulateBuyers(
      { ...batikSku, hargaJual: 135000, diskonPromoPct: 0 },
      directRule,
      batikPreset.referencePriceRp,
      100
    );

    expect(lowPrice.beliCount).toBeGreaterThan(highPrice.beliCount);
    expect(highPrice.batalMahalCount).toBeGreaterThan(lowPrice.batalMahalCount);
  });

  it('boosts Pemburu Promo conversion when diskonPromoPct >= 10% at same net price', () => {
    // Same net price (Rp 90.000): 0% promo on Rp 90.000 vs 10% promo on Rp 100.000
    const noPromo = simulateBuyers(
      { ...batikSku, hargaJual: 90000, diskonPromoPct: 0 },
      directRule,
      batikPreset.referencePriceRp,
      555
    );
    const withPromo = simulateBuyers(
      { ...batikSku, hargaJual: 100000, diskonPromoPct: 10 },
      directRule,
      batikPreset.referencePriceRp,
      555
    );

    const noPromoHunters = noPromo.cohorts.find(
      (c) => c.cohort === 'pemburu_promo'
    )!;
    const withPromoHunters = withPromo.cohorts.find(
      (c) => c.cohort === 'pemburu_promo'
    )!;

    expect(withPromoHunters.beli).toBeGreaterThanOrEqual(noPromoHunters.beli);
  });

  it('computes integer Rupiah totalNetProfitRp equal to beliCount * labaBersihPerUnit', () => {
    const result = simulateBuyers(
      batikSku,
      tokopediaRule,
      batikPreset.referencePriceRp,
      42
    );

    expect(Number.isInteger(result.totalNetProfitRp)).toBe(true);
    expect(result.totalNetProfitRp).toBe(
      result.beliCount * result.labaBersihPerUnit
    );
  });
});

describe('buyer-simulator: 15-point price sweep & 25-trial Monte Carlo risk band', () => {
  it('generates exactly 15 ascending price points from ~0.7x to ~1.5x reference price', () => {
    const sweep = runPriceSweep(
      batikSku,
      tokopediaRule,
      batikPreset.referencePriceRp,
      42
    );

    expect(sweep).toHaveLength(15);
    expect(sweep[0].hargaJual).toBe(Math.round(90000 * 0.7));
    expect(sweep[14].hargaJual).toBe(Math.round(90000 * 1.5));

    for (let i = 1; i < sweep.length; i++) {
      expect(sweep[i].hargaJual).toBeGreaterThan(sweep[i - 1].hargaJual);
    }
  });

  it('selects optimalPricePoint that maximizes totalNetProfitRp across the 15-point sweep', () => {
    const result = simulateBuyers(
      batikSku,
      tokopediaRule,
      batikPreset.referencePriceRp,
      42
    );

    const maxProfit = Math.max(
      ...result.priceSweep.map((p) => p.totalNetProfitRp)
    );
    expect(result.optimalPricePoint.totalNetProfitRp).toBe(maxProfit);
  });

  it('computes 25-trial Monte Carlo P10 <= P50 <= P90 risk bands deterministically', () => {
    const bandA = runMonteCarloRiskBand(
      batikSku,
      tokopediaRule,
      batikPreset.referencePriceRp,
      42,
      25
    );
    const bandB = runMonteCarloRiskBand(
      batikSku,
      tokopediaRule,
      batikPreset.referencePriceRp,
      42,
      25
    );

    expect(bandA).toEqual(bandB);
    expect(bandA.trials).toBe(25);
    expect(bandA.p10NetProfitRp).toBeLessThanOrEqual(bandA.p50NetProfitRp);
    expect(bandA.p50NetProfitRp).toBeLessThanOrEqual(bandA.p90NetProfitRp);
    expect(bandA.p10ConvertedBuyers).toBeLessThanOrEqual(
      bandA.p50ConvertedBuyers
    );
    expect(bandA.p50ConvertedBuyers).toBeLessThanOrEqual(
      bandA.p90ConvertedBuyers
    );
  });

  it('keeps P10/P50/P90 integer Rupiah values even when unit profit is negative', () => {
    const lossSku: SkuInput = {
      ...batikSku,
      hargaJual: 65000,
      diskonPromoPct: 20,
    };
    const band = runMonteCarloRiskBand(
      lossSku,
      tokopediaRule,
      batikPreset.referencePriceRp,
      42,
      25
    );

    expect(Number.isInteger(band.p10NetProfitRp)).toBe(true);
    expect(Number.isInteger(band.p50NetProfitRp)).toBe(true);
    expect(Number.isInteger(band.p90NetProfitRp)).toBe(true);
    expect(band.p10NetProfitRp).toBeLessThanOrEqual(band.p50NetProfitRp);
    expect(band.p50NetProfitRp).toBeLessThanOrEqual(band.p90NetProfitRp);
  });

  it('gives Pelanggan Loyal higher or equal conversion on Direct QRIS than marketplace at premium price', () => {
    const premiumSku: SkuInput = {
      ...batikSku,
      hargaJual: 105000,
      diskonPromoPct: 0,
    };
    const tokpedSim = simulateBuyers(
      premiumSku,
      tokopediaRule,
      batikPreset.referencePriceRp,
      77
    );
    const directSim = simulateBuyers(
      premiumSku,
      directRule,
      batikPreset.referencePriceRp,
      77
    );

    const tokpedLoyal = tokpedSim.cohorts.find(
      (c) => c.cohort === 'pelanggan_loyal'
    )!;
    const directLoyal = directSim.cohorts.find(
      (c) => c.cohort === 'pelanggan_loyal'
    )!;

    expect(directLoyal.beli).toBeGreaterThanOrEqual(tokpedLoyal.beli);
  });

  it('runs 1,000 seeded Monte Carlo trials deterministically in under 15ms with valid P10 <= P50 <= P90', () => {
    const t0 = performance.now();
    const simA = simulateBuyers(
      batikSku,
      tokopediaRule,
      batikPreset.referencePriceRp,
      2026
    );
    const elapsedMs = performance.now() - t0;
    const simB = simulateBuyers(
      batikSku,
      tokopediaRule,
      batikPreset.referencePriceRp,
      2026
    );

    expect(simA.riskBand.trialCount).toBe(1000);
    expect(simA.riskBand.trials).toBe(1000);
    expect(elapsedMs).toBeLessThan(15);
    expect(simA.riskBand).toEqual(simB.riskBand);
    expect(simA.riskBand.p10NetProfitRp).toBeLessThanOrEqual(
      simA.riskBand.p50NetProfitRp
    );
    expect(simA.riskBand.p50NetProfitRp).toBeLessThanOrEqual(
      simA.riskBand.p90NetProfitRp
    );
  });
});
