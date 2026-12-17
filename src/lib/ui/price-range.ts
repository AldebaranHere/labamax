/** Highest selling price the app accepts (also the MoneyInput cap). */
export const HARGA_JUAL_MAX = 9_999_999;

/** Slider resolution: the range input runs 0..POS_MAX and is mapped to a price. */
export const PRICE_POS_MAX = 1000;

/** Share of the track used for the "everyday" range around the reference price. */
const NEAR_SHARE = 0.75;

/** Round to a step that suits the magnitude (fine near typical prices, coarse at millions). */
function roundNice(v: number, fineStep: number) {
  const step = v < 1_000_000 ? fineStep : v < 5_000_000 ? 10_000 : 50_000;
  return Math.round(v / step) * step;
}

/**
 * Selling-price slider, anchored to the reference (market) price so the range
 * never moves while dragging. The track is piecewise:
 *  - first 75%: linear from 0.5× to 3× the reference price (fine control where
 *    real prices live),
 *  - last 25%: exponential up to HARGA_JUAL_MAX (Rp 9.999.999).
 */
export function priceSlider(referencePriceRp: number) {
  const safeRef = Number.isFinite(referencePriceRp) && referencePriceRp > 0 ? referencePriceRp : 10_000;
  const fineStep = safeRef <= 40_000 ? 500 : 1000;
  const rawMin = Math.max(1000, Math.round((safeRef * 0.5) / fineStep) * fineStep);
  const min = Math.min(HARGA_JUAL_MAX - 1000, rawMin);
  const knee = Math.min(
    HARGA_JUAL_MAX,
    Math.max(min + 50_000, Math.round((safeRef * 3) / fineStep) * fineStep)
  );
  const kneePos = PRICE_POS_MAX * NEAR_SHARE;

  const toPrice = (pos: number) => {
    const clampedPos = Number.isFinite(pos) ? Math.min(PRICE_POS_MAX, Math.max(0, pos)) : 0;
    if (clampedPos >= PRICE_POS_MAX) return HARGA_JUAL_MAX;
    if (clampedPos <= kneePos || knee >= HARGA_JUAL_MAX) {
      const span = knee >= HARGA_JUAL_MAX ? PRICE_POS_MAX : kneePos;
      const v = min + ((knee - min) * clampedPos) / span;
      return Math.min(HARGA_JUAL_MAX, Math.round(v / fineStep) * fineStep);
    }
    const t = (clampedPos - kneePos) / (PRICE_POS_MAX - kneePos);
    return Math.min(HARGA_JUAL_MAX, roundNice(knee * Math.pow(HARGA_JUAL_MAX / knee, t), fineStep));
  };

  const toPos = (price: number) => {
    const safePrice = Number.isFinite(price) ? price : min;
    const p = Math.min(HARGA_JUAL_MAX, Math.max(min, safePrice));
    if (knee <= min) return 0;
    if (knee >= HARGA_JUAL_MAX) {
      return ((p - min) / (HARGA_JUAL_MAX - min)) * PRICE_POS_MAX;
    }
    if (p <= knee) return ((p - min) / (knee - min)) * kneePos;
    return kneePos + (Math.log(p / knee) / Math.log(HARGA_JUAL_MAX / knee)) * (PRICE_POS_MAX - kneePos);
  };

  return { min, max: HARGA_JUAL_MAX, knee, toPrice, toPos };
}
