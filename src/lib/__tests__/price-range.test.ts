import { describe, expect, it } from 'vitest';
import { HARGA_JUAL_MAX, PRICE_POS_MAX, priceSlider } from '../ui/price-range';

describe('priceSlider — piecewise scale invariants', () => {
  it('maps endpoints accurately for standard UMKM reference prices', () => {
    for (const ref of [28_000, 90_000, 145_000]) {
      const s = priceSlider(ref);
      expect(s.toPrice(0)).toBe(s.min);
      expect(s.toPrice(PRICE_POS_MAX)).toBe(HARGA_JUAL_MAX);
      expect(s.toPos(s.min)).toBeCloseTo(0, 5);
      expect(s.toPos(HARGA_JUAL_MAX)).toBeCloseTo(PRICE_POS_MAX, 5);
    }
  });

  it('is monotonically non-decreasing across the full slider range', () => {
    const s = priceSlider(90_000);
    let prev = s.toPrice(0);
    for (let pos = 1; pos <= PRICE_POS_MAX; pos += 10) {
      const curr = s.toPrice(pos);
      expect(curr).toBeGreaterThanOrEqual(prev);
      expect(curr).toBeLessThanOrEqual(HARGA_JUAL_MAX);
      prev = curr;
    }
  });

  it('round-trips toPos(toPrice(pos)) cleanly without NaN or Infinity', () => {
    const s = priceSlider(90_000);
    for (const price of [45_000, 90_000, 270_000, 1_500_000, HARGA_JUAL_MAX]) {
      const pos = s.toPos(price);
      expect(Number.isFinite(pos)).toBe(true);
      expect(pos).toBeGreaterThanOrEqual(0);
      expect(pos).toBeLessThanOrEqual(PRICE_POS_MAX);
    }
  });

  it('handles extreme and invalid referencePriceRp values safely without NaN', () => {
    for (const ref of [0, -1000, 500, 5_000_000, 25_000_000, Number.NaN]) {
      const s = priceSlider(ref);
      expect(s.min).toBeLessThan(HARGA_JUAL_MAX);
      expect(s.knee).toBeGreaterThanOrEqual(s.min);
      expect(s.knee).toBeLessThanOrEqual(HARGA_JUAL_MAX);

      for (const pos of [-10, 0, 500, 750, 900, PRICE_POS_MAX, 2000]) {
        const p = s.toPrice(pos);
        expect(Number.isFinite(p)).toBe(true);
        expect(p).toBeGreaterThanOrEqual(s.min);
        expect(p).toBeLessThanOrEqual(HARGA_JUAL_MAX);
      }

      for (const price of [-500, 0, s.min, s.knee, HARGA_JUAL_MAX, 50_000_000]) {
        const pos = s.toPos(price);
        expect(Number.isFinite(pos)).toBe(true);
        expect(pos).toBeGreaterThanOrEqual(0);
        expect(pos).toBeLessThanOrEqual(PRICE_POS_MAX);
      }
    }
  });
});
