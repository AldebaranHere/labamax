import type {
  KloterBatch,
  KloterJoinResult,
  KloterParticipant,
  KloterRecap,
  KloterSavingsResult,
  SkuInput,
} from './types';

export function calculateKloterSavings(
  batch: KloterBatch,
  desiredQty: number
): KloterSavingsResult {
  const safeQty = Math.max(0, Math.round(desiredQty));
  const totalEceranRp = safeQty * Math.round(batch.hargaEceranUnit);
  const totalGrosirRp = safeQty * Math.round(batch.hargaGrosirUnit);
  const totalHematRp = Math.max(0, totalEceranRp - totalGrosirRp);
  const hematPct =
    batch.hargaEceranUnit > 0
      ? Number(
          (
            ((batch.hargaEceranUnit - batch.hargaGrosirUnit) /
              batch.hargaEceranUnit) *
            100
          ).toFixed(1)
        )
      : 0;

  const dpKomitmenRp = Math.round((totalGrosirRp * batch.dpPercent) / 100);
  const sisaTagihanRp = totalGrosirRp - dpKomitmenRp;

  const projectedQty = Math.min(
    batch.moqTarget,
    batch.currentJoinedQty + safeQty
  );
  const projectedFillPct =
    batch.moqTarget > 0
      ? Number(((projectedQty / batch.moqTarget) * 100).toFixed(1))
      : 100;

  return {
    qty: safeQty,
    totalEceranRp,
    totalGrosirRp,
    totalHematRp,
    hematPct,
    dpKomitmenRp,
    sisaTagihanRp,
    projectedFillPct,
  };
}

export function joinKloter(
  batch: KloterBatch,
  participantName: string,
  qty: number
): KloterJoinResult {
  const remaining = Math.max(0, batch.moqTarget - batch.currentJoinedQty);
  if (remaining === 0 || batch.status === 'KUOTA_PENUH') {
    throw new Error('Kuota kloter ini sudah penuh.');
  }

  const requested = Math.max(1, Math.round(qty));
  const acceptedQty = Math.min(requested, remaining);
  const savings = calculateKloterSavings(batch, acceptedQty);
  const cleanName = participantName.trim() || 'Usaha UMKM Semarang';

  const participant: KloterParticipant = {
    namaUsaha: cleanName,
    qty: acceptedQty,
    dpPaidRp: savings.dpKomitmenRp,
    sisaTagihanRp: savings.sisaTagihanRp,
  };

  const nextJoinedQty = batch.currentJoinedQty + acceptedQty;
  const reachedFullQuota = nextJoinedQty >= batch.moqTarget;

  const nextBatch: KloterBatch = {
    ...batch,
    currentJoinedQty: nextJoinedQty,
    status: reachedFullQuota ? 'KUOTA_PENUH' : 'TERBUKA',
    participants: [...batch.participants, participant],
  };

  return {
    batch: nextBatch,
    acceptedQty,
    participant,
    reachedFullQuota,
  };
}

export function generateKloterRecap(batch: KloterBatch): KloterRecap {
  const totalJoinedQty = batch.currentJoinedQty;
  const totalBatchValueRp = totalJoinedQty * Math.round(batch.hargaGrosirUnit);
  const totalEceranValueRp = totalJoinedQty * Math.round(batch.hargaEceranUnit);
  const totalBatchHematRp = Math.max(0, totalEceranValueRp - totalBatchValueRp);
  const totalDpCollectedRp = batch.participants.reduce(
    (sum, p) => sum + Math.round(p.dpPaidRp),
    0
  );
  const totalSisaTagihanRp = totalBatchValueRp - totalDpCollectedRp;
  const fillPct =
    batch.moqTarget > 0
      ? Number(
          Math.min(100, (totalJoinedQty / batch.moqTarget) * 100).toFixed(1)
        )
      : 100;

  return {
    batchId: batch.id,
    namaBarang: batch.namaBarang,
    supplierName: batch.supplierName,
    kecamatan: batch.kecamatan,
    dropPointAddress: batch.dropPointAddress,
    deadlineIso: batch.deadlineIso,
    status: batch.status,
    moqTarget: batch.moqTarget,
    totalJoinedQty,
    fillPct,
    totalBatchValueRp,
    totalEceranValueRp,
    totalBatchHematRp,
    totalDpCollectedRp,
    totalSisaTagihanRp,
    participants: batch.participants.map((p) => ({ ...p })),
  };
}

export function applyKloterToSku(
  sku: SkuInput,
  batch: KloterBatch
): SkuInput {
  const grosirUnit = Math.round(batch.hargaGrosirUnit);
  const eceranUnit = Math.round(batch.hargaEceranUnit);
  const hematPerUnitRp = Math.max(0, eceranUnit - grosirUnit);

  return {
    ...sku,
    [batch.hppTargetField]: grosirUnit,
    activeKloterApplied: {
      batchId: batch.id,
      namaBarang: batch.namaBarang,
      kecamatan: batch.kecamatan,
      hppTargetField: batch.hppTargetField,
      hargaEceranUnit: eceranUnit,
      hargaGrosirUnit: grosirUnit,
      hematPerUnitRp,
    },
  };
}
