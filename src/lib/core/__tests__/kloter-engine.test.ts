import { describe, it, expect } from 'vitest';
import channelRulesData from '../../../data/channel-rules.json';
import kloterCatalogData from '../../../data/kloter-catalog.json';
import skuPresetsData from '../../../data/sku-presets.json';
import type {
  ChannelRule,
  KloterBatch,
  SkuInput,
  SkuPreset,
} from '../types';
import {
  applyKloterToSku,
  calculateKloterSavings,
  generateKloterRecap,
  joinKloter,
} from '../kloter-engine';
import { compareEceranVsKloter } from '../buyer-simulator';
import { evaluateChannel } from '../channel-fees';

const kloterCatalog = kloterCatalogData as KloterBatch[];
const skuPresets = skuPresetsData as SkuPreset[];
const channelRules = channelRulesData as ChannelRule[];

const cupKloter = kloterCatalog.find(
  (k) => k.id === 'kloter-cup-sablon-tembalang'
)!;
const batikKloter = kloterCatalog.find(
  (k) => k.id === 'kloter-kain-batik-banyumanik'
)!;
const hampersKloter = kloterCatalog.find(
  (k) => k.id === 'kloter-hardbox-hampers-pedurungan'
)!;
const bijiKopiKloter = kloterCatalog.find(
  (k) => k.id === 'kloter-biji-kopi-semarang-selatan'
)!;

const batikSku: SkuInput = { ...skuPresets[0].sku };
const kopiSku: SkuInput = { ...skuPresets[1].sku };
const hampersSku: SkuInput = { ...skuPresets[2].sku };

const tokopediaRule = channelRules.find((r) => r.id === 'tokopedia')!;
const gofoodRule = channelRules.find((r) => r.id === 'gofood')!;

describe('kloter-catalog.json integrity', () => {
  it('contains 4 Semarang kloters linked to valid SKU presets with consistent participant sums', () => {
    expect(kloterCatalog).toHaveLength(4);
    const presetIds = new Set(skuPresets.map((p) => p.id));

    for (const batch of kloterCatalog) {
      expect(presetIds.has(batch.linkedPresetId)).toBe(true);
      const participantQtySum = batch.participants.reduce(
        (sum, p) => sum + p.qty,
        0
      );
      expect(participantQtySum).toBe(batch.currentJoinedQty);
      expect(batch.hargaGrosirUnit).toBeLessThan(batch.hargaEceranUnit);
      expect(batch.status).toBe('TERBUKA');
    }
  });
});

describe('kloter-engine: calculateKloterSavings', () => {
  it('computes exact integer-Rupiah savings, 30% DP commitment, and projected fill % on Cup Sablon Tembalang', () => {
    // 250 pcs: Eceran 250*2500 = 625_000; Grosir 250*1450 = 362_500; Hemat = 262_500 (42%)
    // 30% DP = Math.round(362_500 * 0.3) = 108_750; Sisa = 253_750; Fill = (750+250)/1000 = 100%
    const res = calculateKloterSavings(cupKloter, 250);

    expect(res.qty).toBe(250);
    expect(res.totalEceranRp).toBe(625000);
    expect(res.totalGrosirRp).toBe(362500);
    expect(res.totalHematRp).toBe(262500);
    expect(res.hematPct).toBe(42);
    expect(res.dpKomitmenRp).toBe(108750);
    expect(res.sisaTagihanRp).toBe(253750);
    expect(res.dpKomitmenRp + res.sisaTagihanRp).toBe(res.totalGrosirRp);
    expect(res.projectedFillPct).toBe(100);
    expect(Number.isInteger(res.dpKomitmenRp)).toBe(true);
  });

  it('caps projectedFillPct at 100% when desiredQty exceeds remaining capacity', () => {
    const res = calculateKloterSavings(cupKloter, 500);
    expect(res.projectedFillPct).toBe(100);
  });

  it('handles zero or negative desiredQty safely without NaN', () => {
    const res = calculateKloterSavings(cupKloter, 0);
    expect(res.qty).toBe(0);
    expect(res.totalGrosirRp).toBe(0);
    expect(res.totalHematRp).toBe(0);
    expect(res.dpKomitmenRp).toBe(0);
    expect(res.sisaTagihanRp).toBe(0);
    expect(res.projectedFillPct).toBe(75);
  });

  it('computes exact integer-Rupiah savings on Kain Primisima Banyumanik (40 meter)', () => {
    // 40 * 52_000 = 2_080_000; 40 * 36_500 = 1_460_000; Hemat = 620_000; DP 30% = 438_000
    const res = calculateKloterSavings(batikKloter, 40);
    expect(res.totalEceranRp).toBe(2080000);
    expect(res.totalGrosirRp).toBe(1460000);
    expect(res.totalHematRp).toBe(620000);
    expect(res.dpKomitmenRp).toBe(438000);
    expect(res.sisaTagihanRp).toBe(1022000);
    expect(res.projectedFillPct).toBe(100);
  });
});

describe('kloter-engine: joinKloter', () => {
  it('appends participant with exact 30% DP and keeps TERBUKA when quota not yet full', () => {
    const result = joinKloter(cupKloter, 'Kopi Kampus Undip', 100);

    expect(result.acceptedQty).toBe(100);
    expect(result.reachedFullQuota).toBe(false);
    expect(result.batch.status).toBe('TERBUKA');
    expect(result.batch.currentJoinedQty).toBe(850);
    expect(result.batch.participants).toHaveLength(
      cupKloter.participants.length + 1
    );
    expect(result.participant).toEqual({
      namaUsaha: 'Kopi Kampus Undip',
      qty: 100,
      dpPaidRp: 43500,
      sisaTagihanRp: 101500,
    });
    // Does not mutate input batch
    expect(cupKloter.currentJoinedQty).toBe(750);
  });

  it('transitions status from TERBUKA to KUOTA_PENUH when joining reaches 100% MOQ', () => {
    const result = joinKloter(cupKloter, 'Kopi Senja Tembalang', 250);

    expect(result.acceptedQty).toBe(250);
    expect(result.reachedFullQuota).toBe(true);
    expect(result.batch.currentJoinedQty).toBe(1000);
    expect(result.batch.status).toBe('KUOTA_PENUH');
  });

  it('caps requested qty cleanly to remaining MOQ capacity', () => {
    // Remaining capacity on cupKloter is 250 (1000 - 750)
    const result = joinKloter(cupKloter, 'Kedai Besar', 400);

    expect(result.acceptedQty).toBe(250);
    expect(result.batch.currentJoinedQty).toBe(1000);
    expect(result.batch.status).toBe('KUOTA_PENUH');
    expect(result.participant.qty).toBe(250);
    expect(result.participant.dpPaidRp).toBe(108750);
  });

  it('throws or rejects when joining an already full kloter (remaining === 0)', () => {
    const full = joinKloter(cupKloter, 'Penutup Kloter', 250).batch;
    expect(() => joinKloter(full, 'Telat Gabung', 50)).toThrow();
  });

  it('trims participant name and falls back cleanly if blank', () => {
    const result = joinKloter(batikKloter, '   ', 40);
    expect(result.participant.namaUsaha.length).toBeGreaterThan(0);
    expect(result.batch.status).toBe('KUOTA_PENUH');
  });
});

describe('kloter-engine: generateKloterRecap', () => {
  it('computes exact batch billing totals and drop-point recap after quota hits 100%', () => {
    const joined = joinKloter(cupKloter, 'Kedai Kita', 250).batch;
    const recap = generateKloterRecap(joined);

    expect(recap.status).toBe('KUOTA_PENUH');
    expect(recap.totalJoinedQty).toBe(1000);
    expect(recap.fillPct).toBe(100);
    expect(recap.totalBatchValueRp).toBe(1450000);
    expect(recap.totalEceranValueRp).toBe(2500000);
    expect(recap.totalBatchHematRp).toBe(1050000);
    expect(recap.totalDpCollectedRp + recap.totalSisaTagihanRp).toBe(
      recap.totalBatchValueRp
    );
    expect(recap.dropPointAddress).toContain('Tembalang');
    expect(recap.participants).toHaveLength(4);
  });

  it('generates valid partial recap while kloter is still TERBUKA', () => {
    const recap = generateKloterRecap(hampersKloter);
    expect(recap.status).toBe('TERBUKA');
    expect(recap.totalJoinedQty).toBe(220);
    expect(recap.fillPct).toBe(73.3);
    expect(recap.totalBatchValueRp).toBe(220 * 8400);
    expect(recap.totalDpCollectedRp + recap.totalSisaTagihanRp).toBe(
      recap.totalBatchValueRp
    );
  });
});

describe('kloter-engine: applyKloterToSku', () => {
  it('updates biayaKemasan when applying Cup Sablon kloter to Kopi Susu SKU without mutating original', () => {
    const updated = applyKloterToSku(kopiSku, cupKloter);

    expect(updated.biayaKemasan).toBe(1450);
    expect(updated.hppBahan).toBe(kopiSku.hppBahan);
    expect(updated.activeKloterApplied).toEqual({
      batchId: cupKloter.id,
      namaBarang: cupKloter.namaBarang,
      kecamatan: cupKloter.kecamatan,
      hppTargetField: 'biayaKemasan',
      hargaEceranUnit: 2500,
      hargaGrosirUnit: 1450,
      hematPerUnitRp: 1050,
    });
    // Original SKU remains untouched
    expect(kopiSku.biayaKemasan).toBe(2500);
  });

  it('updates hppBahan when applying Kain Primisima kloter to Batik Tulis SKU and flips Tokopedia margin AMAN', () => {
    const before = evaluateChannel(batikSku, tokopediaRule);
    const updatedSku = applyKloterToSku(batikSku, batikKloter);
    const after = evaluateChannel(updatedSku, tokopediaRule);

    expect(updatedSku.hppBahan).toBe(36500);
    expect(updatedSku.biayaKemasan).toBe(batikSku.biayaKemasan);
    expect(before.status).toBe('MARGIN_TIPIS');
    expect(after.labaBersihPerUnit).toBe(before.labaBersihPerUnit + 15500);
    expect(after.marginPct).toBeGreaterThanOrEqual(batikSku.targetMarginPct);
    expect(after.status).toBe('AMAN');
  });

  it('updates biayaKemasan when applying Hardbox kloter to Hampers SKU', () => {
    const updated = applyKloterToSku(hampersSku, hampersKloter);
    expect(updated.biayaKemasan).toBe(8400);
    expect(updated.activeKloterApplied?.hematPerUnitRp).toBe(5600);
  });
});

describe('buyer-simulator: compareEceranVsKloter (Before vs. After Real-Case Impact)', () => {
  it('calculates exact deterministic monthly profit lift and margin gain for Batik Eceran vs. Kloter MOQ', () => {
    const kloterBatikSku = applyKloterToSku(batikSku, batikKloter);
    const cmp = compareEceranVsKloter(
      batikSku,
      kloterBatikSku,
      tokopediaRule,
      300
    );

    expect(cmp.monthlyOrders).toBe(300);
    expect(cmp.labaUnitKloter).toBe(cmp.labaUnitEceran + 15500);
    expect(cmp.tambahanLabaBulanan).toBe(15500 * 300); // Rp 4.650.000/bln!
    expect(cmp.labaBulananKloter - cmp.labaBulananEceran).toBe(
      cmp.tambahanLabaBulanan
    );
    expect(cmp.marginGainPct).toBeGreaterThan(15);
    expect(cmp.bepUnitEceran).not.toBeNull();
    expect(cmp.bepUnitKloter).not.toBeNull();
    expect(cmp.bepUnitKloter!).toBeLessThan(cmp.bepUnitEceran!);
  });

  it('rescues negative GoFood Kopi Susu promo (30%) from null BEP to finite profitable BEP via Biji Kopi + Cup kloter', () => {
    const stressedKopi: SkuInput = { ...kopiSku, diskonPromoPct: 30 };
    const rescuedKopi = applyKloterToSku(
      applyKloterToSku(stressedKopi, cupKloter),
      bijiKopiKloter
    );

    const cmp = compareEceranVsKloter(
      stressedKopi,
      rescuedKopi,
      gofoodRule,
      300
    );

    expect(cmp.labaUnitEceran).toBeLessThan(0);
    expect(cmp.bepUnitEceran).toBeNull();
    expect(cmp.labaUnitKloter).toBeGreaterThan(0);
    expect(cmp.bepUnitKloter).not.toBeNull();
    expect(cmp.bepUnitKloter!).toBeGreaterThan(0);
    expect(cmp.tambahanLabaBulanan).toBeGreaterThan(1000000);
  });

  it('is 100% deterministic with integer Rupiah monthly figures', () => {
    const kloterKopi = applyKloterToSku(kopiSku, cupKloter);
    const run1 = compareEceranVsKloter(kopiSku, kloterKopi, gofoodRule, 300);
    const run2 = compareEceranVsKloter(kopiSku, kloterKopi, gofoodRule, 300);

    expect(run1).toEqual(run2);
    expect(Number.isInteger(run1.labaBulananEceran)).toBe(true);
    expect(Number.isInteger(run1.labaBulananKloter)).toBe(true);
    expect(Number.isInteger(run1.tambahanLabaBulanan)).toBe(true);
  });
});
