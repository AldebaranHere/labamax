export type ChannelId = 'tokopedia' | 'shopee' | 'gofood' | 'direct';

export type BundleQty = 1 | 2 | 3;

export type GuardrailStatus = 'AMAN' | 'MARGIN_TIPIS' | 'RUGI_KRITIS';

export type BuyerCohortId =
  | 'mahasiswa'
  | 'pemburu_promo'
  | 'pelanggan_loyal'
  | 'pembeli_hadiah';

export type BuyerDecision = 'BELI' | 'TUNGGU_PROMO' | 'BATAL_MAHAL';

export interface SkuInput {
  name: string;
  category: string;
  hppBahan: number;
  biayaKemasan: number;
  biayaOperasionalUnit: number;
  hargaJual: number;
  diskonPromoPct: number;
  kenaikanBahanPct: number;
  targetMarginPct: number;
  bundleQty: BundleQty;
  sapaUmkmVerified: boolean;
  enableFoodChannel: boolean;
}

export interface SkuPreset {
  id: string;
  label: string;
  description: string;
  referencePriceRp: number;
  sku: SkuInput;
}

export interface ChannelFeeRuleItem {
  id: string;
  label: string;
  type: 'percent' | 'fixed_order';
  ratePct?: number;
  capPerItemRp?: number | null;
  amountRp?: number;
  sapaDiscountable: boolean;
}

export interface ChannelRule {
  id: ChannelId;
  name: string;
  shortName: string;
  sapaUmkmEligible: boolean;
  isFoodChannel: boolean;
  fees: ChannelFeeRuleItem[];
}

export interface FeeBreakdownItem {
  id: string;
  label: string;
  amountRp: number;
  isSavings?: boolean;
}

export interface ChannelEvaluation {
  channelId: ChannelId;
  channelName: string;
  shortName: string;
  bundleQty: BundleQty;
  effectiveHpp: number;
  effectiveHppPerUnit: number;
  hargaKotorOrder: number;
  hargaSetelahPromo: number;
  hargaSetelahPromoPerUnit: number;
  breakdown: FeeBreakdownItem[];
  totalPotongan: number;
  totalPotonganPerUnit: number;
  sapaSavingsRp: number;
  labaBersih: number;
  labaBersihPerUnit: number;
  marginPct: number;
  hargaAmanMinimum: number;
  status: GuardrailStatus;
}

export interface ChannelGuardrail {
  channelId: ChannelId;
  channelName: string;
  status: GuardrailStatus;
  labaBersih: number;
  labaBersihPerUnit: number;
  marginPct: number;
  targetMarginPct: number;
  hargaAmanMinimum: number;
  message: string;
}

export interface GuardrailSummary {
  overallStatus: GuardrailStatus;
  headline: string;
  worstChannelId: ChannelId;
  worstChannelName: string;
  recommendedSafePrice: number;
  savingsPer100Units: number;
  channels: ChannelGuardrail[];
}

export interface BuyerPersona {
  id: number;
  cohort: BuyerCohortId;
  cohortLabel: string;
  wtpRp: number;
  promoBonusMultiplier: number;
  decision: BuyerDecision;
}

export interface CohortSummary {
  cohort: BuyerCohortId;
  label: string;
  total: number;
  beli: number;
  tungguPromo: number;
  batalMahal: number;
  conversionPct: number;
}

export interface PriceSweepPoint {
  hargaJual: number;
  hargaSetelahPromoPerUnit: number;
  convertedBuyers: number;
  conversionPct: number;
  labaBersihPerUnit: number;
  totalNetProfitRp: number;
  grossRevenueRp: number;
}

export interface MonteCarloRiskBand {
  trials: number;
  p10NetProfitRp: number;
  p50NetProfitRp: number;
  p90NetProfitRp: number;
  p10ConvertedBuyers: number;
  p50ConvertedBuyers: number;
  p90ConvertedBuyers: number;
}

export interface BuyerSimulationResult {
  seed: number;
  totalBuyers: number;
  referencePriceRp: number;
  channelId: ChannelId;
  channelName: string;
  hargaJual: number;
  hargaSetelahPromoPerUnit: number;
  labaBersihPerUnit: number;
  beliCount: number;
  tungguPromoCount: number;
  batalMahalCount: number;
  conversionPct: number;
  totalNetProfitRp: number;
  grossRevenueRp: number;
  buyers: BuyerPersona[];
  cohorts: CohortSummary[];
  priceSweep: PriceSweepPoint[];
  optimalPricePoint: PriceSweepPoint;
  riskBand: MonteCarloRiskBand;
}
