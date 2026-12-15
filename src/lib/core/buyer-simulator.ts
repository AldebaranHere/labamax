import { evaluateChannel, evaluateChannelUnitEconomics } from './channel-fees';
import type {
  BuyerCohortId,
  BuyerDecision,
  BuyerPersona,
  BuyerSimulationResult,
  ChannelRule,
  CohortSummary,
  EceranVsKloterComparison,
  MonteCarloRiskBand,
  PriceSweepPoint,
  SkuInput,
} from './types';

export const TOTAL_BUYERS = 300;
const WAIT_THRESHOLD_MULTIPLIER = 1.12;
const DEFAULT_SEED = 202608;
const SWEEP_POINTS = 15;
const DEFAULT_MONTE_CARLO_TRIALS = 25;

interface CohortSpec {
  id: BuyerCohortId;
  label: string;
  count: number;
  minWtpMult: number;
  maxWtpMult: number;
}

const COHORT_SPECS: readonly CohortSpec[] = [
  {
    id: 'mahasiswa',
    label: 'Mahasiswa / Sensitif Harga',
    count: 105, // 35% of 300
    minWtpMult: 0.85,
    maxWtpMult: 1.02,
  },
  {
    id: 'pemburu_promo',
    label: 'Pemburu Promo & Flash Sale',
    count: 90, // 30% of 300
    minWtpMult: 0.88,
    maxWtpMult: 1.08,
  },
  {
    id: 'pelanggan_loyal',
    label: 'Pelanggan Loyal',
    count: 60, // 20% of 300
    minWtpMult: 1.02,
    maxWtpMult: 1.22,
  },
  {
    id: 'pembeli_hadiah',
    label: 'Pembeli Hadiah / Impulsif',
    count: 45, // 15% of 300
    minWtpMult: 1.1,
    maxWtpMult: 1.35,
  },
];

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getCohortModifier(
  cohort: BuyerCohortId,
  diskonPromoPct: number,
  channelId: ChannelRule['id']
): number {
  switch (cohort) {
    case 'mahasiswa':
      return diskonPromoPct >= 10 ? 1.06 : 1.0;
    case 'pemburu_promo':
      return diskonPromoPct >= 10 ? 1.12 : 0.94;
    case 'pelanggan_loyal':
      return channelId === 'direct' ? 1.04 : 1.0;
    case 'pembeli_hadiah':
      return diskonPromoPct >= 10 ? 1.02 : 1.0;
  }
}

function evaluateBuyerCohortRun(
  sku: SkuInput,
  rule: ChannelRule,
  referencePriceRp: number,
  seed: number
): {
  buyers: BuyerPersona[];
  cohorts: CohortSummary[];
  beliCount: number;
  tungguPromoCount: number;
  batalMahalCount: number;
  hargaSetelahPromoPerUnit: number;
  labaBersihPerUnit: number;
} {
  const evalRes = evaluateChannelUnitEconomics(sku, rule);
  const effectivePrice = evalRes.hargaSetelahPromoPerUnit;
  const rng = mulberry32(seed);

  const buyers: BuyerPersona[] = [];
  const cohorts: CohortSummary[] = [];

  let beliCount = 0;
  let tungguPromoCount = 0;
  let batalMahalCount = 0;
  let buyerId = 1;

  for (const spec of COHORT_SPECS) {
    let cBeli = 0;
    let cTunggu = 0;
    let cBatal = 0;
    const modifier = getCohortModifier(spec.id, sku.diskonPromoPct, rule.id);

    for (let i = 0; i < spec.count; i++) {
      // Triangular-like average of two uniforms for realistic centered WTP distribution
      const u = (rng() + rng()) / 2;
      const wtpMult = spec.minWtpMult + u * (spec.maxWtpMult - spec.minWtpMult);
      const wtpRp = Math.round(referencePriceRp * wtpMult);
      const effectiveWtp = Math.round(wtpRp * modifier);
      const waitCeiling = Math.round(effectiveWtp * WAIT_THRESHOLD_MULTIPLIER);

      let decision: BuyerDecision;
      if (effectivePrice <= effectiveWtp) {
        decision = 'BELI';
        cBeli += 1;
        beliCount += 1;
      } else if (effectivePrice <= waitCeiling) {
        decision = 'TUNGGU_PROMO';
        cTunggu += 1;
        tungguPromoCount += 1;
      } else {
        decision = 'BATAL_MAHAL';
        cBatal += 1;
        batalMahalCount += 1;
      }

      buyers.push({
        id: buyerId++,
        cohort: spec.id,
        cohortLabel: spec.label,
        wtpRp,
        promoBonusMultiplier: modifier,
        decision,
      });
    }

    cohorts.push({
      cohort: spec.id,
      label: spec.label,
      total: spec.count,
      beli: cBeli,
      tungguPromo: cTunggu,
      batalMahal: cBatal,
      conversionPct: Number(((cBeli / spec.count) * 100).toFixed(1)),
    });
  }

  return {
    buyers,
    cohorts,
    beliCount,
    tungguPromoCount,
    batalMahalCount,
    hargaSetelahPromoPerUnit: effectivePrice,
    labaBersihPerUnit: evalRes.labaBersihPerUnit,
  };
}

export function runPriceSweep(
  sku: SkuInput,
  rule: ChannelRule,
  referencePriceRp: number,
  seed: number = DEFAULT_SEED
): PriceSweepPoint[] {
  const points: PriceSweepPoint[] = [];
  const minMult = 0.7;
  const maxMult = 1.5;

  for (let i = 0; i < SWEEP_POINTS; i++) {
    const mult = minMult + (i * (maxMult - minMult)) / (SWEEP_POINTS - 1);
    const candidatePrice = Math.max(100, Math.round(referencePriceRp * mult));
    const run = evaluateBuyerCohortRun(
      { ...sku, hargaJual: candidatePrice },
      rule,
      referencePriceRp,
      seed
    );

    const totalNetProfitRp = run.beliCount * run.labaBersihPerUnit;
    const grossRevenueRp = run.beliCount * run.hargaSetelahPromoPerUnit;

    points.push({
      hargaJual: candidatePrice,
      hargaSetelahPromoPerUnit: run.hargaSetelahPromoPerUnit,
      convertedBuyers: run.beliCount,
      conversionPct: Number(((run.beliCount / TOTAL_BUYERS) * 100).toFixed(1)),
      labaBersihPerUnit: run.labaBersihPerUnit,
      totalNetProfitRp,
      grossRevenueRp,
    });
  }

  return points;
}

function percentileFromSorted(sorted: number[], pct: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.floor((sorted.length - 1) * pct))
  );
  return sorted[idx];
}

export function runMonteCarloRiskBand(
  sku: SkuInput,
  rule: ChannelRule,
  referencePriceRp: number,
  baseSeed: number = DEFAULT_SEED,
  trials: number = DEFAULT_MONTE_CARLO_TRIALS
): MonteCarloRiskBand {
  const safeTrials = Math.max(1, Math.round(trials));
  const profits: number[] = [];
  const conversions: number[] = [];

  for (let t = 0; t < safeTrials; t++) {
    const trialSeed = (baseSeed + t * 7919) >>> 0;
    const demandNoiseRng = mulberry32(trialSeed ^ 0x9e3779b9);
    // Daily traffic/demand shock between 0.80x (hari sepi) and 1.20x (hari ramai)
    const demandMultiplier = 0.8 + demandNoiseRng() * 0.4;
    const run = evaluateBuyerCohortRun(sku, rule, referencePriceRp, trialSeed);
    const adjustedBuyers = Math.min(
      TOTAL_BUYERS,
      Math.max(0, Math.round(run.beliCount * demandMultiplier))
    );
    const netProfit = adjustedBuyers * run.labaBersihPerUnit;

    profits.push(netProfit);
    conversions.push(adjustedBuyers);
  }

  profits.sort((a, b) => a - b);
  conversions.sort((a, b) => a - b);

  return {
    trials: safeTrials,
    p10NetProfitRp: percentileFromSorted(profits, 0.1),
    p50NetProfitRp: percentileFromSorted(profits, 0.5),
    p90NetProfitRp: percentileFromSorted(profits, 0.9),
    p10ConvertedBuyers: percentileFromSorted(conversions, 0.1),
    p50ConvertedBuyers: percentileFromSorted(conversions, 0.5),
    p90ConvertedBuyers: percentileFromSorted(conversions, 0.9),
  };
}

export function simulateBuyers(
  sku: SkuInput,
  rule: ChannelRule,
  referencePriceRp: number,
  seed: number = DEFAULT_SEED
): BuyerSimulationResult {
  const run = evaluateBuyerCohortRun(sku, rule, referencePriceRp, seed);
  const priceSweep = runPriceSweep(sku, rule, referencePriceRp, seed);
  const optimalPricePoint = priceSweep.reduce((best, curr) =>
    curr.totalNetProfitRp > best.totalNetProfitRp ? curr : best
  );
  const riskBand = runMonteCarloRiskBand(
    sku,
    rule,
    referencePriceRp,
    seed,
    DEFAULT_MONTE_CARLO_TRIALS
  );

  return {
    seed,
    totalBuyers: TOTAL_BUYERS,
    referencePriceRp,
    channelId: rule.id,
    channelName: rule.name,
    hargaJual: Math.round(sku.hargaJual),
    hargaSetelahPromoPerUnit: run.hargaSetelahPromoPerUnit,
    labaBersihPerUnit: run.labaBersihPerUnit,
    beliCount: run.beliCount,
    tungguPromoCount: run.tungguPromoCount,
    batalMahalCount: run.batalMahalCount,
    conversionPct: Number(((run.beliCount / TOTAL_BUYERS) * 100).toFixed(1)),
    totalNetProfitRp: run.beliCount * run.labaBersihPerUnit,
    grossRevenueRp: run.beliCount * run.hargaSetelahPromoPerUnit,
    buyers: run.buyers,
    cohorts: run.cohorts,
    priceSweep,
    optimalPricePoint,
    riskBand,
  };
}

export function compareEceranVsKloter(
  baselineSku: SkuInput,
  kloterSku: SkuInput,
  channelRule: ChannelRule,
  monthlyOrders: number = TOTAL_BUYERS
): EceranVsKloterComparison {
  const safeOrders = Math.max(1, Math.round(monthlyOrders));
  const baseEval = evaluateChannel(baselineSku, channelRule);
  const kloterEval = evaluateChannel(kloterSku, channelRule);

  const labaUnitEceran = baseEval.labaBersihPerUnit;
  const labaUnitKloter = kloterEval.labaBersihPerUnit;

  const labaBulananEceran = labaUnitEceran * safeOrders;
  const labaBulananKloter = labaUnitKloter * safeOrders;
  const tambahanLabaBulanan = labaBulananKloter - labaBulananEceran;

  const marginGainPct = Number(
    (kloterEval.marginPct - baseEval.marginPct).toFixed(2)
  );

  // Fixed monthly operational baseline shared by both scenarios so BEP drops strictly as unit profit rises
  const fixedMonthlyOverheadRp = Math.max(
    100_000,
    Math.round(baselineSku.biayaOperasionalUnit) * safeOrders
  );

  const bepUnitEceran =
    labaUnitEceran > 0
      ? Math.ceil(fixedMonthlyOverheadRp / labaUnitEceran)
      : null;
  const bepUnitKloter =
    labaUnitKloter > 0
      ? Math.ceil(fixedMonthlyOverheadRp / labaUnitKloter)
      : null;

  return {
    channelId: channelRule.id,
    channelName: channelRule.name,
    monthlyOrders: safeOrders,
    labaUnitEceran,
    labaUnitKloter,
    marginPctEceran: baseEval.marginPct,
    marginPctKloter: kloterEval.marginPct,
    marginGainPct,
    labaBulananEceran,
    labaBulananKloter,
    tambahanLabaBulanan,
    bepUnitEceran,
    bepUnitKloter,
  };
}
