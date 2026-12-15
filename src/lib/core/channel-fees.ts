import type {
  BundleQty,
  ChannelEvaluation,
  ChannelRule,
  FeeBreakdownItem,
  GuardrailStatus,
  SkuInput,
} from './types';

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  const isNegative = rounded < 0;
  const absStr = Math.abs(rounded).toString();
  const formatted = absStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return isNegative ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function calculateEffectiveHpp(sku: SkuInput): number {
  const inflatedBahan = Math.round(
    sku.hppBahan * (1 + sku.kenaikanBahanPct / 100)
  );
  const perUnitHpp =
    inflatedBahan +
    Math.round(sku.biayaKemasan) +
    Math.round(sku.biayaOperasionalUnit);
  return perUnitHpp * sku.bundleQty;
}

export function calculateHargaSetelahDiskonCoret(sku: SkuInput): number {
  const grossOrder = Math.round(sku.hargaJual) * sku.bundleQty;
  return Math.round(grossOrder * (1 - sku.diskonPromoPct / 100));
}

export function calculateHargaSetelahPromo(sku: SkuInput): number {
  const afterSlash = calculateHargaSetelahDiskonCoret(sku);
  const voucher = Math.min(
    afterSlash,
    Math.max(0, Math.round(sku.promoStack?.voucherTokoRp ?? 0))
  );
  return Math.max(0, afterSlash - voucher);
}

function applyPerItemCap(
  feeAmount: number,
  capPerItemRp: number | null | undefined,
  bundleQty: BundleQty
): number {
  if (capPerItemRp == null) {
    return feeAmount;
  }
  return Math.min(feeAmount, Math.round(capPerItemRp) * bundleQty);
}

function classifyStatus(
  labaBersih: number,
  marginPct: number,
  targetMarginPct: number
): GuardrailStatus {
  if (labaBersih <= 0) {
    return 'RUGI_KRITIS';
  }
  if (marginPct < targetMarginPct) {
    return 'MARGIN_TIPIS';
  }
  return 'AMAN';
}

interface ChannelSnapshot {
  effectiveHpp: number;
  hargaKotorOrder: number;
  hargaSetelahDiskonCoret: number;
  voucherTokoRp: number;
  hargaSetelahPromo: number;
  breakdown: FeeBreakdownItem[];
  totalPotongan: number;
  sapaSavingsRp: number;
  labaBersih: number;
  marginPct: number;
  maxAdSpendRp: number;
  roasFloor: number | null;
  roasWarning: boolean;
  status: GuardrailStatus;
}

function computeChannelSnapshot(
  sku: SkuInput,
  rule: ChannelRule
): ChannelSnapshot {
  const effectiveHpp = calculateEffectiveHpp(sku);
  const hargaKotorOrder = Math.round(sku.hargaJual) * sku.bundleQty;
  const hargaSetelahDiskonCoret = calculateHargaSetelahDiskonCoret(sku);
  const voucherTokoRp = Math.min(
    hargaSetelahDiskonCoret,
    Math.max(0, Math.round(sku.promoStack?.voucherTokoRp ?? 0))
  );
  const hargaSetelahPromo = Math.max(0, hargaSetelahDiskonCoret - voucherTokoRp);

  const breakdown: FeeBreakdownItem[] = [];
  let sapaSavingsRp = 0;
  const applySapaDiscount = rule.sapaUmkmEligible && sku.sapaUmkmVerified;
  const disableGratisOngkirXtra = sku.promoStack?.gratisOngkirXtra === false;

  for (const fee of rule.fees) {
    if (fee.id === 'gratis_ongkir_xtra' && disableGratisOngkirXtra) {
      continue;
    }

    if (fee.type === 'fixed_order') {
      breakdown.push({
        id: fee.id,
        label: fee.label,
        amountRp: Math.round(fee.amountRp ?? 0),
      });
      continue;
    }

    const ratePct = fee.ratePct ?? 0;
    const rawAmount = applyPerItemCap(
      Math.round(hargaSetelahPromo * (ratePct / 100)),
      fee.capPerItemRp,
      sku.bundleQty
    );

    breakdown.push({
      id: fee.id,
      label: fee.label,
      amountRp: rawAmount,
    });

    if (applySapaDiscount && fee.sapaDiscountable) {
      const discountedAmount = applyPerItemCap(
        Math.round(hargaSetelahPromo * ((ratePct * 0.5) / 100)),
        fee.capPerItemRp,
        sku.bundleQty
      );
      sapaSavingsRp += rawAmount - discountedAmount;
    }
  }

  const affiliatePct = Math.max(0, sku.promoStack?.affiliatePct ?? 0);
  if (affiliatePct > 0) {
    breakdown.push({
      id: 'affiliate_commission',
      label: `Komisi Affiliate (${affiliatePct}%)`,
      amountRp: Math.round(hargaSetelahPromo * (affiliatePct / 100)),
    });
  }

  if (sapaSavingsRp > 0) {
    breakdown.push({
      id: 'sapa_umkm_discount',
      label: 'Hemat Insentif SAPA UMKM (-50%)',
      amountRp: -sapaSavingsRp,
      isSavings: true,
    });
  }

  const totalPotongan = breakdown.reduce((sum, item) => sum + item.amountRp, 0);
  const labaBersih = hargaSetelahPromo - totalPotongan - effectiveHpp;
  const marginPct =
    hargaSetelahPromo > 0
      ? Number(((labaBersih / hargaSetelahPromo) * 100).toFixed(2))
      : -100;
  const maxAdSpendRp = Math.max(0, labaBersih);
  const roasFloor =
    labaBersih <= 0 || hargaSetelahPromo <= 0
      ? null
      : Number((hargaSetelahPromo / labaBersih).toFixed(1));
  const roasWarning = roasFloor !== null && roasFloor > 12;
  const status = classifyStatus(labaBersih, marginPct, sku.targetMarginPct);

  return {
    effectiveHpp,
    hargaKotorOrder,
    hargaSetelahDiskonCoret,
    voucherTokoRp,
    hargaSetelahPromo,
    breakdown,
    totalPotongan,
    sapaSavingsRp,
    labaBersih,
    marginPct,
    maxAdSpendRp,
    roasFloor,
    roasWarning,
    status,
  };
}

export function solveSafeMinimumPrice(
  sku: SkuInput,
  rule: ChannelRule
): number {
  let lo = 1;
  let hi = 100_000_000;

  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const snap = computeChannelSnapshot({ ...sku, hargaJual: mid }, rule);
    if (snap.labaBersih > 0 && snap.marginPct >= sku.targetMarginPct) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }

  return lo;
}

export function evaluateChannelUnitEconomics(
  sku: SkuInput,
  rule: ChannelRule
): {
  hargaSetelahPromoPerUnit: number;
  labaBersihPerUnit: number;
} {
  const snap = computeChannelSnapshot(sku, rule);
  return {
    hargaSetelahPromoPerUnit: Math.round(
      snap.hargaSetelahPromo / sku.bundleQty
    ),
    labaBersihPerUnit: Math.round(snap.labaBersih / sku.bundleQty),
  };
}

export function evaluateChannel(
  sku: SkuInput,
  rule: ChannelRule
): ChannelEvaluation {
  const snap = computeChannelSnapshot(sku, rule);
  const hargaAmanMinimum = solveSafeMinimumPrice(sku, rule);

  return {
    channelId: rule.id,
    channelName: rule.name,
    shortName: rule.shortName,
    bundleQty: sku.bundleQty,
    effectiveHpp: snap.effectiveHpp,
    effectiveHppPerUnit: Math.round(snap.effectiveHpp / sku.bundleQty),
    hargaKotorOrder: snap.hargaKotorOrder,
    hargaSetelahDiskonCoret: snap.hargaSetelahDiskonCoret,
    voucherTokoRp: snap.voucherTokoRp,
    hargaSetelahPromo: snap.hargaSetelahPromo,
    hargaSetelahPromoPerUnit: Math.round(
      snap.hargaSetelahPromo / sku.bundleQty
    ),
    breakdown: snap.breakdown,
    totalPotongan: snap.totalPotongan,
    totalPotonganPerUnit: Math.round(snap.totalPotongan / sku.bundleQty),
    sapaSavingsRp: snap.sapaSavingsRp,
    labaBersih: snap.labaBersih,
    labaBersihPerUnit: Math.round(snap.labaBersih / sku.bundleQty),
    marginPct: snap.marginPct,
    hargaAmanMinimum,
    maxAdSpendRp: snap.maxAdSpendRp,
    roasFloor: snap.roasFloor,
    roasWarning: snap.roasWarning,
    status: snap.status,
  };
}

export const calculateChannelMargin = evaluateChannel;

export function evaluateAllChannels(
  sku: SkuInput,
  rules: ChannelRule[]
): ChannelEvaluation[] {
  return rules
    .filter((rule) => !rule.isFoodChannel || sku.enableFoodChannel)
    .map((rule) => evaluateChannel(sku, rule));
}
