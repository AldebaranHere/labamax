import { describe, it, expect } from 'vitest';
import channelRulesData from '../../../data/channel-rules.json';
import kloterCatalogData from '../../../data/kloter-catalog.json';
import type { ChannelRule, KloterBatch } from '../types';
import {
  LINKED_UMKM_MENU,
  SHARED_INGREDIENTS,
  simulateMaterialShock,
} from '../material-shock';

const channelRules = channelRulesData as ChannelRule[];
const kloterCatalog = kloterCatalogData as KloterBatch[];
const gofoodRule = channelRules.find((r) => r.id === 'gofood')!;
const shopeeRule = channelRules.find((r) => r.id === 'shopee')!;

describe('material-shock: shared-ingredient cost-shock ripple simulator', () => {
  it('models 5 linked UMKM menu items mapped to 4 shared ingredients', () => {
    expect(LINKED_UMKM_MENU).toHaveLength(5);
    expect(SHARED_INGREDIENTS.map((i) => i.id)).toEqual([
      'susu_uht',
      'biji_kopi',
      'cup_sablon',
      'gula_aren',
    ]);
  });

  it('returns zero HPP delta and zero breaches when all ingredient shocks are 0%', () => {
    const report = simulateMaterialShock({}, gofoodRule);

    expect(report.items).toHaveLength(5);
    expect(report.breachedCount).toBe(0);
    for (const item of report.items) {
      expect(item.hppDeltaRp).toBe(0);
      expect(item.shockedHpp).toBe(item.baseHpp);
      expect(item.shockedLabaBersih).toBe(item.baseLabaBersih);
      expect(item.breached).toBe(false);
    }
  });

  it('ripples susu_uht +15% and cup_sablon +15% across all affected menu items deterministically', () => {
    const reportA = simulateMaterialShock(
      { susu_uht: 15, cup_sablon: 15 },
      gofoodRule,
      { targetMarginPct: 20, kloters: kloterCatalog }
    );
    const reportB = simulateMaterialShock(
      { susu_uht: 15, cup_sablon: 15 },
      gofoodRule,
      { targetMarginPct: 20, kloters: kloterCatalog }
    );

    expect(reportA).toEqual(reportB);

    const kopiSusu = reportA.items.find((i) => i.id === 'kopi-susu-gula-aren')!;
    const americano = reportA.items.find((i) => i.id === 'iced-americano')!;

    // Kopi Susu uses both susu_uht (4500) and cup_sablon (2500) -> +675 + +375 = +1050
    expect(kopiSusu.hppDeltaRp).toBe(1050);
    // Americano uses cup_sablon (2500) but NOT susu_uht -> +375 only
    expect(americano.hppDeltaRp).toBe(375);
    expect(kopiSusu.shockedLabaBersih).toBe(
      kopiSusu.baseLabaBersih - kopiSusu.hppDeltaRp
    );
    expect(Number.isInteger(kopiSusu.shockedHpp)).toBe(true);
  });

  it('links shocked ingredients to matching Patungan Grosir kloters (cup_sablon & biji_kopi)', () => {
    const report = simulateMaterialShock(
      { cup_sablon: 20, biji_kopi: 15 },
      shopeeRule,
      { kloters: kloterCatalog }
    );

    expect(report.recommendedKloterIds).toContain('kloter-cup-sablon-tembalang');
    expect(report.recommendedKloterIds).toContain(
      'kloter-biji-kopi-semarang-selatan'
    );
  });

  it('flags breached SKUs when severe ingredient shock pushes healthy items into MARGIN_TIPIS or RUGI_KRITIS', () => {
    const report = simulateMaterialShock(
      { susu_uht: 35, biji_kopi: 35, cup_sablon: 30, gula_aren: 30 },
      shopeeRule,
      { targetMarginPct: 20 }
    );

    expect(report.breachedCount).toBeGreaterThan(0);
    for (const item of report.items) {
      expect(item.shockedMarginPct).toBeLessThan(item.baseMarginPct);
      expect(item.hargaAmanBaruRp).toBeGreaterThan(0);
    }
  });
});
