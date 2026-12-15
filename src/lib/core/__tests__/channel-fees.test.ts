import { describe, it, expect } from 'vitest';
import channelRulesData from '../../../data/channel-rules.json';
import skuPresetsData from '../../../data/sku-presets.json';
import type { ChannelRule, SkuInput, SkuPreset } from '../types';
import {
  calculateEffectiveHpp,
  calculateHargaSetelahPromo,
  evaluateAllChannels,
  evaluateChannel,
  formatRupiah,
  solveSafeMinimumPrice,
} from '../channel-fees';

const channelRules = channelRulesData as ChannelRule[];
const skuPresets = skuPresetsData as SkuPreset[];

const tokopediaRule = channelRules.find((r) => r.id === 'tokopedia')!;
const shopeeRule = channelRules.find((r) => r.id === 'shopee')!;
const gofoodRule = channelRules.find((r) => r.id === 'gofood')!;
const directRule = channelRules.find((r) => r.id === 'direct')!;

const batikSku: SkuInput = { ...skuPresets[0].sku };
const kopiSku: SkuInput = { ...skuPresets[1].sku };

describe('channel-fees: integer-Rupiah calculations', () => {
  it('computes effectiveHpp with integer Rupiah rounding and bundleQty scaling', () => {
    const sku: SkuInput = {
      ...batikSku,
      hppBahan: 52001,
      kenaikanBahanPct: 15, // 52001 * 1.15 = 59801.15 -> 59801
      biayaKemasan: 5500,
      biayaOperasionalUnit: 4500,
      bundleQty: 2,
    };

    const effectiveHpp = calculateEffectiveHpp(sku);
    expect(Number.isInteger(effectiveHpp)).toBe(true);
    expect(effectiveHpp).toBe((59801 + 5500 + 4500) * 2);
  });

  it('computes hargaSetelahPromo with integer Rupiah rounding', () => {
    const sku: SkuInput = {
      ...batikSku,
      hargaJual: 90333,
      diskonPromoPct: 13, // 90333 * 0.87 = 78589.71 -> 78590
      bundleQty: 1,
    };

    const promoPrice = calculateHargaSetelahPromo(sku);
    expect(Number.isInteger(promoPrice)).toBe(true);
    expect(promoPrice).toBe(78590);
  });

  it('calculates exact Tokopedia/TikTok Shop fee stack on Batik preset', () => {
    const res = evaluateChannel(batikSku, tokopediaRule);

    // hargaSetelahPromo = 90_000 * 0.9 = 81_000
    // 9% = 7_290, 8% = 6_480, fixed = 1_250, 0.5% PPh22 = 405 => total = 15_425
    expect(res.hargaSetelahPromo).toBe(81000);
    expect(res.effectiveHpp).toBe(62000);
    expect(res.totalPotongan).toBe(15425);
    expect(res.labaBersih).toBe(81000 - 15425 - 62000); // 3_575
    expect(Number.isInteger(res.labaBersih)).toBe(true);
    expect(res.breakdown.reduce((sum, item) => sum + item.amountRp, 0)).toBe(
      res.totalPotongan
    );
  });

  it('calculates exact Shopee fee stack on Batik preset', () => {
    const res = evaluateChannel(batikSku, shopeeRule);

    // 8% of 81_000 = 6_480; 4.5% of 81_000 = 3_645; fixed = 1_250; 0.5% PPh22 = 405 => 11_780
    expect(res.totalPotongan).toBe(11780);
    expect(res.labaBersih).toBe(81000 - 11780 - 62000);
    expect(res.breakdown.reduce((sum, item) => sum + item.amountRp, 0)).toBe(
      res.totalPotongan
    );
  });

  it('calculates exact GoFood/ShopeeFood fee stack on Kopi preset', () => {
    const res = evaluateChannel(kopiSku, gofoodRule);

    // 28_000 * 0.8 = 22_400; 20% = 4_480; fixed = 1_000 => total = 5_480
    expect(res.hargaSetelahPromo).toBe(22400);
    expect(res.effectiveHpp).toBe(16000);
    expect(res.totalPotongan).toBe(5480);
    expect(res.labaBersih).toBe(920);
  });

  it('calculates exact Direct QRIS fee (0.7% MDR only)', () => {
    const res = evaluateChannel(batikSku, directRule);

    // 0.7% of 81_000 = 567
    expect(res.totalPotongan).toBe(567);
    expect(res.labaBersih).toBe(81000 - 567 - 62000);
    expect(res.status).toBe('AMAN');
  });

  it('enforces Tokopedia Rp 60.000 per-item dynamic service fee cap', () => {
    const expensiveSku: SkuInput = {
      ...batikSku,
      hargaJual: 1200000,
      diskonPromoPct: 0,
      bundleQty: 1,
    };

    const res = evaluateChannel(expensiveSku, tokopediaRule);
    const dynamicFee = res.breakdown.find((b) => b.id === 'dynamic_service_fee')!;
    // 8% of 1_200_000 = 96_000 -> capped at 60_000
    expect(dynamicFee.amountRp).toBe(60000);
  });

  it('scales Tokopedia Rp 60.000 per-item cap with bundleQty', () => {
    const expensiveBundle: SkuInput = {
      ...batikSku,
      hargaJual: 1200000,
      diskonPromoPct: 0,
      bundleQty: 3,
    };

    const res = evaluateChannel(expensiveBundle, tokopediaRule);
    const dynamicFee = res.breakdown.find((b) => b.id === 'dynamic_service_fee')!;
    // 3 items * 60_000 cap = 180_000
    expect(dynamicFee.amountRp).toBe(180000);
  });

  it('enforces Shopee Rp 40.000 per-item Gratis Ongkir XTRA cap', () => {
    const expensiveSku: SkuInput = {
      ...batikSku,
      hargaJual: 1200000,
      diskonPromoPct: 0,
      bundleQty: 1,
    };

    const res = evaluateChannel(expensiveSku, shopeeRule);
    const ongkirFee = res.breakdown.find((b) => b.id === 'gratis_ongkir_xtra')!;
    // 4.5% of 1_200_000 = 54_000 -> capped at 40_000
    expect(ongkirFee.amountRp).toBe(40000);
  });

  it('applies 50% variable service-fee discount under Permen UMKM No. 3/2026 (sapaUmkmVerified) on Tokopedia', () => {
    const normalRes = evaluateChannel(
      { ...batikSku, sapaUmkmVerified: false },
      tokopediaRule
    );
    const sapaRes = evaluateChannel(
      { ...batikSku, sapaUmkmVerified: true },
      tokopediaRule
    );

    const savingsLine = sapaRes.breakdown.find(
      (b) => b.id === 'sapa_umkm_discount'
    );
    expect(savingsLine).toBeDefined();
    expect(savingsLine!.label).toContain('SAPA UMKM');
    expect(savingsLine!.isSavings).toBe(true);
    expect(savingsLine!.amountRp).toBeLessThan(0);

    // Variable fees on 81_000: 9% (7_290) + 8% (6_480) -> halved to 3_645 + 3_240 = 6_885 saved
    expect(sapaRes.sapaSavingsRp).toBe(6885);
    expect(sapaRes.totalPotongan).toBe(normalRes.totalPotongan - 6885);
    expect(sapaRes.labaBersih).toBe(normalRes.labaBersih + 6885);
    expect(
      sapaRes.breakdown.reduce((sum, item) => sum + item.amountRp, 0)
    ).toBe(sapaRes.totalPotongan);
  });

  it('applies 50% variable service-fee discount under sapaUmkmVerified on Shopee without cutting PPh 22 or fixed order fee', () => {
    const normalRes = evaluateChannel(
      { ...batikSku, sapaUmkmVerified: false },
      shopeeRule
    );
    const sapaRes = evaluateChannel(
      { ...batikSku, sapaUmkmVerified: true },
      shopeeRule
    );

    // 8% of 81_000 = 6_480 -> 4% = 3_240 (saved 3_240)
    // 4.5% of 81_000 = 3_645 -> 2.25% = 1_823 (saved 1_822)
    expect(sapaRes.sapaSavingsRp).toBe(5062);
    expect(sapaRes.totalPotongan).toBe(normalRes.totalPotongan - 5062);
  });

  it('does NOT apply sapaUmkmVerified discount on GoFood or Direct QRIS', () => {
    const gofoodNormal = evaluateChannel(
      { ...kopiSku, sapaUmkmVerified: false },
      gofoodRule
    );
    const gofoodSapa = evaluateChannel(
      { ...kopiSku, sapaUmkmVerified: true },
      gofoodRule
    );
    const directNormal = evaluateChannel(
      { ...batikSku, sapaUmkmVerified: false },
      directRule
    );
    const directSapa = evaluateChannel(
      { ...batikSku, sapaUmkmVerified: true },
      directRule
    );

    expect(gofoodSapa.totalPotongan).toBe(gofoodNormal.totalPotongan);
    expect(gofoodSapa.sapaSavingsRp).toBe(0);
    expect(directSapa.totalPotongan).toBe(directNormal.totalPotongan);
    expect(directSapa.sapaSavingsRp).toBe(0);
  });

  it('dilutes fixed per-order fee across bundleQty 1x -> 2x -> 3x and improves unit margin', () => {
    const b1 = evaluateChannel({ ...batikSku, bundleQty: 1 }, tokopediaRule);
    const b2 = evaluateChannel({ ...batikSku, bundleQty: 2 }, tokopediaRule);
    const b3 = evaluateChannel({ ...batikSku, bundleQty: 3 }, tokopediaRule);

    // Fixed order fee stays Rp 1.250 per order regardless of bundleQty
    expect(b1.breakdown.find((b) => b.id === 'fixed_order_fee')!.amountRp).toBe(
      1250
    );
    expect(b3.breakdown.find((b) => b.id === 'fixed_order_fee')!.amountRp).toBe(
      1250
    );

    expect(b2.marginPct).toBeGreaterThan(b1.marginPct);
    expect(b3.marginPct).toBeGreaterThan(b2.marginPct);
    expect(b3.labaBersihPerUnit).toBeGreaterThan(b1.labaBersihPerUnit);
  });

  it('filters out food channel when enableFoodChannel is false and includes it when true', () => {
    const withoutFood = evaluateAllChannels(
      { ...batikSku, enableFoodChannel: false },
      channelRules
    );
    const withFood = evaluateAllChannels(
      { ...batikSku, enableFoodChannel: true },
      channelRules
    );

    expect(withoutFood.map((c) => c.channelId)).toEqual([
      'tokopedia',
      'shopee',
      'direct',
    ]);
    expect(withFood.map((c) => c.channelId)).toEqual([
      'tokopedia',
      'shopee',
      'gofood',
      'direct',
    ]);
  });

  it('solves exact Safe Minimum Price so selling at hargaAmanMinimum achieves >= targetMarginPct', () => {
    for (const rule of channelRules) {
      const safePrice = solveSafeMinimumPrice(batikSku, rule);
      expect(Number.isInteger(safePrice)).toBe(true);
      expect(safePrice).toBeGreaterThan(0);

      const atSafe = evaluateChannel(
        { ...batikSku, hargaJual: safePrice },
        rule
      );
      expect(atSafe.marginPct).toBeGreaterThanOrEqual(batikSku.targetMarginPct);
      expect(atSafe.labaBersih).toBeGreaterThan(0);
      expect(atSafe.status).toBe('AMAN');

      // One Rupiah below safePrice should fail to meet targetMarginPct
      const justBelow = evaluateChannel(
        { ...batikSku, hargaJual: safePrice - 1 },
        rule
      );
      expect(justBelow.marginPct).toBeLessThan(batikSku.targetMarginPct);
    }
  });

  it('solves Safe Minimum Price accurately even under high promo (45%) and raw-material inflation (35%)', () => {
    const stressedSku: SkuInput = {
      ...batikSku,
      diskonPromoPct: 45,
      kenaikanBahanPct: 35,
      targetMarginPct: 25,
    };

    const safePrice = solveSafeMinimumPrice(stressedSku, tokopediaRule);
    const check = evaluateChannel(
      { ...stressedSku, hargaJual: safePrice },
      tokopediaRule
    );
    expect(check.marginPct).toBeGreaterThanOrEqual(25);
    expect(check.status).toBe('AMAN');
  });

  it('formats positive and negative Rupiah integers cleanly without floating decimals', () => {
    expect(formatRupiah(90000)).toBe('Rp 90.000');
    expect(formatRupiah(0)).toBe('Rp 0');
    expect(formatRupiah(-4500)).toBe('-Rp 4.500');
    expect(formatRupiah(1250000)).toBe('Rp 1.250.000');
  });

  it('exposes Hampers Kue Kering margin compression when +25% raw-material inflation hits', () => {
    const hampersBase: SkuInput = { ...skuPresets[2].sku };
    const normalRes = evaluateChannel(hampersBase, tokopediaRule);
    const inflatedRes = evaluateChannel(
      { ...hampersBase, kenaikanBahanPct: 25 },
      tokopediaRule
    );

    expect(normalRes.labaBersih).toBeGreaterThan(0);
    expect(inflatedRes.effectiveHpp).toBe(normalRes.effectiveHpp + Math.round(82000 * 0.25));
    expect(inflatedRes.labaBersih).toBeLessThan(0);
    expect(inflatedRes.status).toBe('RUGI_KRITIS');
  });

  it('lowers Safe Minimum Price when sapaUmkmVerified and bundleQty=3 are combined', () => {
    const baseSafe = solveSafeMinimumPrice(batikSku, tokopediaRule);
    const sapaBundleSafe = solveSafeMinimumPrice(
      { ...batikSku, sapaUmkmVerified: true, bundleQty: 3 },
      tokopediaRule
    );

    expect(sapaBundleSafe).toBeLessThan(baseSafe);
    const check = evaluateChannel(
      { ...batikSku, sapaUmkmVerified: true, bundleQty: 3, hargaJual: sapaBundleSafe },
      tokopediaRule
    );
    expect(check.marginPct).toBeGreaterThanOrEqual(batikSku.targetMarginPct);
    expect(check.status).toBe('AMAN');
  });

  it('deducts promoStack voucherTokoRp before channel fees and charges affiliatePct on net price', () => {
    // Batik Rp 90_000, 10% diskon -> 81_000; voucherTokoRp = 5_000 -> net = 76_000
    // Tokopedia: 9% (6_840) + 8% (6_080) + fixed (1_250) + 0.5% (380) + affiliate 10% (7_600) = 22_150
    const stackedSku: SkuInput = {
      ...batikSku,
      promoStack: {
        voucherTokoRp: 5000,
        affiliatePct: 10,
        gratisOngkirXtra: true,
      },
    };
    const res = evaluateChannel(stackedSku, tokopediaRule);

    expect(res.hargaSetelahDiskonCoret).toBe(81000);
    expect(res.voucherTokoRp).toBe(5000);
    expect(res.hargaSetelahPromo).toBe(76000);
    expect(res.breakdown.find((b) => b.id === 'affiliate_commission')?.amountRp).toBe(7600);
    expect(res.totalPotongan).toBe(22150);
    expect(res.labaBersih).toBe(76000 - 22150 - 62000); // -8_150 (RUGI_KRITIS)
    expect(res.status).toBe('RUGI_KRITIS');
  });

  it('omits Shopee Gratis Ongkir XTRA fee when promoStack.gratisOngkirXtra is false', () => {
    const withXtra = evaluateChannel(
      {
        ...batikSku,
        promoStack: { voucherTokoRp: 0, affiliatePct: 0, gratisOngkirXtra: true },
      },
      shopeeRule
    );
    const withoutXtra = evaluateChannel(
      {
        ...batikSku,
        promoStack: { voucherTokoRp: 0, affiliatePct: 0, gratisOngkirXtra: false },
      },
      shopeeRule
    );

    expect(
      withoutXtra.breakdown.find((b) => b.id === 'gratis_ongkir_xtra')
    ).toBeUndefined();
    expect(withoutXtra.totalPotongan).toBe(withXtra.totalPotongan - 3645);
  });

  it('computes maxAdSpendRp, roasFloor, and flags roasWarning when roasFloor > 12x', () => {
    // Default Batik on Tokopedia: hargaSetelahPromo=81_000, labaBersih=3_575 -> roasFloor = 81_000 / 3_575 = 22.7 (>12x warning!)
    const thinRes = evaluateChannel(batikSku, tokopediaRule);
    expect(thinRes.maxAdSpendRp).toBe(3575);
    expect(thinRes.roasFloor).toBe(22.7);
    expect(thinRes.roasWarning).toBe(true);

    // Direct QRIS on Batik: hargaSetelahPromo=81_000, labaBersih=18_433 -> roasFloor = 4.4 (healthy, no warning)
    const healthyRes = evaluateChannel(batikSku, directRule);
    expect(healthyRes.maxAdSpendRp).toBe(18433);
    expect(healthyRes.roasFloor).toBe(4.4);
    expect(healthyRes.roasWarning).toBe(false);

    // Loss-making SKU: maxAdSpendRp=0, roasFloor=null ("Tidak Layak Iklan")
    const lossRes = evaluateChannel(
      { ...batikSku, diskonPromoPct: 35 },
      tokopediaRule
    );
    expect(lossRes.labaBersih).toBeLessThanOrEqual(0);
    expect(lossRes.maxAdSpendRp).toBe(0);
    expect(lossRes.roasFloor).toBeNull();
    expect(lossRes.roasWarning).toBe(false);
  });
});
