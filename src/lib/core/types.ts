export type ChannelId = 'tokopedia' | 'shopee' | 'gofood' | 'direct';

export type BundleQty = 1 | 2 | 3;

export type GuardrailStatus = 'AMAN' | 'MARGIN_TIPIS' | 'RUGI_KRITIS';

export type BuyerCohortId =
  | 'mahasiswa'
  | 'pemburu_promo'
  | 'pelanggan_loyal'
  | 'pembeli_hadiah';

export type BuyerDecision = 'BELI' | 'TUNGGU_PROMO' | 'BATAL_MAHAL';

export interface ActiveKloterApplied {
  batchId: string;
  namaBarang: string;
  kecamatan: string;
  hppTargetField: KloterHppTargetField;
  hargaEceranUnit: number;
  hargaGrosirUnit: number;
  hematPerUnitRp: number;
}

export interface PromoStack {
  voucherTokoRp: number;
  affiliatePct: number;
  gratisOngkirXtra: boolean;
}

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
  promoStack?: PromoStack;
  activeKloterApplied?: ActiveKloterApplied | null;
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
  hargaSetelahDiskonCoret: number;
  voucherTokoRp: number;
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
  maxAdSpendRp: number;
  roasFloor: number | null;
  roasWarning: boolean;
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
  trialCount: number;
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

export type KloterStatus = 'TERBUKA' | 'KUOTA_PENUH';

export type KloterHppTargetField = 'hppBahan' | 'biayaKemasan';

export interface KloterParticipant {
  namaUsaha: string;
  qty: number;
  dpPaidRp: number;
  sisaTagihanRp: number;
}

export interface KloterBatch {
  id: string;
  namaBarang: string;
  kategori: string;
  kecamatan: string;
  supplierName: string;
  satuan: string;
  moqTarget: number;
  currentJoinedQty: number;
  hargaEceranUnit: number;
  hargaGrosirUnit: number;
  dpPercent: number;
  deadlineIso: string;
  dropPointAddress: string;
  linkedPresetId: string;
  hppTargetField: KloterHppTargetField;
  status: KloterStatus;
  participants: KloterParticipant[];
}

export interface KloterSavingsResult {
  qty: number;
  totalEceranRp: number;
  totalGrosirRp: number;
  totalHematRp: number;
  hematPct: number;
  dpKomitmenRp: number;
  sisaTagihanRp: number;
  projectedFillPct: number;
}

export interface KloterJoinResult {
  batch: KloterBatch;
  acceptedQty: number;
  participant: KloterParticipant;
  reachedFullQuota: boolean;
}

export interface KloterRecap {
  batchId: string;
  namaBarang: string;
  supplierName: string;
  kecamatan: string;
  dropPointAddress: string;
  deadlineIso: string;
  status: KloterStatus;
  moqTarget: number;
  totalJoinedQty: number;
  fillPct: number;
  totalBatchValueRp: number;
  totalEceranValueRp: number;
  totalBatchHematRp: number;
  totalDpCollectedRp: number;
  totalSisaTagihanRp: number;
  participants: KloterParticipant[];
}

export interface EceranVsKloterComparison {
  channelId: ChannelId;
  channelName: string;
  monthlyOrders: number;
  labaUnitEceran: number;
  labaUnitKloter: number;
  marginPctEceran: number;
  marginPctKloter: number;
  marginGainPct: number;
  labaBulananEceran: number;
  labaBulananKloter: number;
  tambahanLabaBulanan: number;
  bepUnitEceran: number | null;
  bepUnitKloter: number | null;
}

export interface BulkCatalogRowInput {
  sku: string;
  namaProduk: string;
  kategori: string;
  hppModal: number;
  hargaJual: number;
  diskonPct: number;
}

export interface BulkAuditRowResult extends BulkCatalogRowInput {
  channelId: ChannelId;
  channelName: string;
  hargaSetelahPromo: number;
  totalPotongan: number;
  labaBersih: number;
  marginPct: number;
  hargaBaruAmanRp: number;
  roasFloor: number | null;
  status: GuardrailStatus;
}

export interface BulkAuditSummary {
  channelId: ChannelId;
  channelName: string;
  targetMarginPct: number;
  totalSkus: number;
  rugiCount: number;
  tipisCount: number;
  amanCount: number;
  avgMarginPct: number;
  rows: BulkAuditRowResult[];
}

export type IngredientId = 'susu_uht' | 'biji_kopi' | 'cup_sablon' | 'gula_aren';

export interface IngredientSpec {
  id: IngredientId;
  label: string;
  satuan: string;
  linkedKloterId: string | null;
}

export interface LinkedMenuSku {
  id: string;
  namaMenu: string;
  hargaJual: number;
  diskonPromoPct: number;
  otherCostRp: number;
  ingredients: Partial<Record<IngredientId, number>>;
}

export interface MaterialShockItemResult {
  id: string;
  namaMenu: string;
  hargaJual: number;
  diskonPromoPct: number;
  baseHpp: number;
  shockedHpp: number;
  hppDeltaRp: number;
  baseLabaBersih: number;
  shockedLabaBersih: number;
  baseMarginPct: number;
  shockedMarginPct: number;
  marginDeltaPct: number;
  baseStatus: GuardrailStatus;
  shockedStatus: GuardrailStatus;
  breached: boolean;
  hargaAmanBaruRp: number;
}

export interface MaterialShockReport {
  channelId: ChannelId;
  channelName: string;
  shocks: Record<IngredientId, number>;
  items: MaterialShockItemResult[];
  breachedCount: number;
  rugiCount: number;
  recommendedKloterIds: string[];
}
