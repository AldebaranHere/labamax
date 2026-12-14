import { formatRupiah } from './channel-fees';
import type {
  ChannelEvaluation,
  ChannelGuardrail,
  GuardrailStatus,
  GuardrailSummary,
  SkuInput,
} from './types';

export function classifyMarginStatus(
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

function buildChannelMessage(
  evaluation: ChannelEvaluation,
  targetMarginPct: number
): string {
  const status = classifyMarginStatus(
    evaluation.labaBersih,
    evaluation.marginPct,
    targetMarginPct
  );

  if (status === 'RUGI_KRITIS') {
    const lossPerUnit = Math.abs(evaluation.labaBersihPerUnit);
    return `Promo ini menyebabkan rugi ${formatRupiah(lossPerUnit)} per unit di ${evaluation.channelName}. Naikkan harga minimal ke ${formatRupiah(evaluation.hargaAmanMinimum)}.`;
  }

  if (status === 'MARGIN_TIPIS') {
    return `Margin bersih ${evaluation.marginPct}% di ${evaluation.channelName} di bawah target ${targetMarginPct}%. Harga aman minimum: ${formatRupiah(evaluation.hargaAmanMinimum)}.`;
  }

  return `Margin sehat ${evaluation.marginPct}% (${formatRupiah(evaluation.labaBersihPerUnit)}/unit) di ${evaluation.channelName}.`;
}

export function evaluateGuardrail(
  evaluations: ChannelEvaluation[],
  sku: SkuInput
): GuardrailSummary {
  if (evaluations.length === 0) {
    return {
      overallStatus: 'AMAN',
      headline: 'Belum ada kanal aktif untuk dievaluasi.',
      worstChannelId: 'direct',
      worstChannelName: 'Jual Langsung (Direct / QRIS)',
      recommendedSafePrice: sku.hargaJual,
      savingsPer100Units: 0,
      channels: [],
    };
  }

  const channels: ChannelGuardrail[] = evaluations.map((ev) => {
    const status = classifyMarginStatus(
      ev.labaBersih,
      ev.marginPct,
      sku.targetMarginPct
    );
    return {
      channelId: ev.channelId,
      channelName: ev.channelName,
      status,
      labaBersih: ev.labaBersih,
      labaBersihPerUnit: ev.labaBersihPerUnit,
      marginPct: ev.marginPct,
      targetMarginPct: sku.targetMarginPct,
      hargaAmanMinimum: ev.hargaAmanMinimum,
      message: buildChannelMessage(ev, sku.targetMarginPct),
    };
  });

  const worst = [...evaluations].sort((a, b) => {
    if (a.labaBersihPerUnit !== b.labaBersihPerUnit) {
      return a.labaBersihPerUnit - b.labaBersihPerUnit;
    }
    return a.marginPct - b.marginPct;
  })[0];

  const hasCritical = channels.some((c) => c.status === 'RUGI_KRITIS');
  const hasThin = channels.some((c) => c.status === 'MARGIN_TIPIS');
  const overallStatus: GuardrailStatus = hasCritical
    ? 'RUGI_KRITIS'
    : hasThin
      ? 'MARGIN_TIPIS'
      : 'AMAN';

  const maxSafePrice = Math.max(...evaluations.map((e) => e.hargaAmanMinimum));
  const recommendedSafePrice =
    overallStatus === 'AMAN'
      ? Math.round(sku.hargaJual)
      : Math.max(Math.round(sku.hargaJual), maxSafePrice);

  let savingsPer100Units = 0;
  if (overallStatus === 'RUGI_KRITIS') {
    savingsPer100Units = Math.abs(worst.labaBersihPerUnit) * 100;
  } else if (overallStatus === 'MARGIN_TIPIS') {
    const targetProfitPerUnit = Math.round(
      worst.hargaSetelahPromoPerUnit * (sku.targetMarginPct / 100)
    );
    savingsPer100Units = Math.max(
      0,
      (targetProfitPerUnit - worst.labaBersihPerUnit) * 100
    );
  }

  let headline: string;
  if (overallStatus === 'RUGI_KRITIS') {
    headline = `Bahaya: Promo ini menyebabkan rugi ${formatRupiah(Math.abs(worst.labaBersihPerUnit))} per unit di ${worst.channelName}!`;
  } else if (overallStatus === 'MARGIN_TIPIS') {
    headline = `Peringatan: Margin ${worst.marginPct}% di ${worst.channelName} di bawah batas aman ${sku.targetMarginPct}%.`;
  } else {
    headline = `Semua kanal aktif aman di atas target margin ${sku.targetMarginPct}%.`;
  }

  return {
    overallStatus,
    headline,
    worstChannelId: worst.channelId,
    worstChannelName: worst.channelName,
    recommendedSafePrice,
    savingsPer100Units,
    channels,
  };
}
