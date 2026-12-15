import { formatRupiah } from './channel-fees';
import type {
  KloterBatch,
  KloterHppTargetField,
  KloterParticipant,
  KloterRecap,
  KloterStatus,
} from './types';

const BASE64URL_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

const BASE64URL_LOOKUP = new Uint8Array(128).fill(255);
for (let i = 0; i < BASE64URL_ALPHABET.length; i++) {
  BASE64URL_LOOKUP[BASE64URL_ALPHABET.charCodeAt(i)] = i;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const hasB1 = i + 1 < bytes.length;
    const hasB2 = i + 2 < bytes.length;
    const b1 = hasB1 ? bytes[i + 1] : 0;
    const b2 = hasB2 ? bytes[i + 2] : 0;

    const triple = (b0 << 16) | (b1 << 8) | b2;
    out += BASE64URL_ALPHABET[(triple >> 18) & 63];
    out += BASE64URL_ALPHABET[(triple >> 12) & 63];
    if (hasB1) out += BASE64URL_ALPHABET[(triple >> 6) & 63];
    if (hasB2) out += BASE64URL_ALPHABET[triple & 63];
  }
  return out;
}

function base64UrlToBytes(str: string): Uint8Array | null {
  if (!str || str.length % 4 === 1) return null;
  const outLen = Math.floor((str.length * 3) / 4);
  const bytes = new Uint8Array(outLen);
  let byteIdx = 0;

  for (let i = 0; i < str.length; i += 4) {
    const c0 = str.charCodeAt(i);
    const c1 = str.charCodeAt(i + 1);
    const hasC2 = i + 2 < str.length;
    const hasC3 = i + 3 < str.length;
    const c2 = hasC2 ? str.charCodeAt(i + 2) : 65;
    const c3 = hasC3 ? str.charCodeAt(i + 3) : 65;

    if (c0 >= 128 || c1 >= 128 || c2 >= 128 || c3 >= 128) return null;
    const v0 = BASE64URL_LOOKUP[c0];
    const v1 = BASE64URL_LOOKUP[c1];
    const v2 = hasC2 ? BASE64URL_LOOKUP[c2] : 0;
    const v3 = hasC3 ? BASE64URL_LOOKUP[c3] : 0;

    if (v0 === 255 || v1 === 255 || v2 === 255 || v3 === 255) return null;

    const triple = (v0 << 18) | (v1 << 12) | (v2 << 6) | v3;
    if (byteIdx < outLen) bytes[byteIdx++] = (triple >> 16) & 255;
    if (hasC2 && byteIdx < outLen) bytes[byteIdx++] = (triple >> 8) & 255;
    if (hasC3 && byteIdx < outLen) bytes[byteIdx++] = triple & 255;
  }

  return bytes;
}

interface CompactKloterPayload {
  i: string;
  n: string;
  k: string;
  c: string;
  s: string;
  u: string;
  m: number;
  j: number;
  e: number;
  g: number;
  d: number;
  l: string;
  a: string;
  p: string;
  f: KloterHppTargetField;
  t: KloterStatus;
  r: Array<[string, number, number, number]>;
}

export function encodeKloterSharePayload(batch: KloterBatch): string {
  const compact: CompactKloterPayload = {
    i: batch.id,
    n: batch.namaBarang,
    k: batch.kategori,
    c: batch.kecamatan,
    s: batch.supplierName,
    u: batch.satuan,
    m: Math.round(batch.moqTarget),
    j: Math.round(batch.currentJoinedQty),
    e: Math.round(batch.hargaEceranUnit),
    g: Math.round(batch.hargaGrosirUnit),
    d: Math.round(batch.dpPercent),
    l: batch.deadlineIso,
    a: batch.dropPointAddress,
    p: batch.linkedPresetId,
    f: batch.hppTargetField,
    t: batch.status,
    r: batch.participants.map((part) => [
      part.namaUsaha,
      Math.round(part.qty),
      Math.round(part.dpPaidRp),
      Math.round(part.sisaTagihanRp),
    ]),
  };

  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  return bytesToBase64Url(bytes);
}

export function decodeKloterSharePayload(encoded: string): KloterBatch | null {
  try {
    const trimmed = encoded.trim();
    if (!trimmed) return null;
    const bytes = base64UrlToBytes(trimmed);
    if (!bytes) return null;
    const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const parsed: unknown = JSON.parse(json);

    if (!parsed || typeof parsed !== 'object') return null;
    const p = parsed as Partial<CompactKloterPayload>;

    if (
      typeof p.i !== 'string' ||
      typeof p.n !== 'string' ||
      typeof p.c !== 'string' ||
      typeof p.m !== 'number' ||
      typeof p.j !== 'number' ||
      typeof p.e !== 'number' ||
      typeof p.g !== 'number' ||
      !Array.isArray(p.r)
    ) {
      return null;
    }

    const participants: KloterParticipant[] = [];
    for (const entry of p.r) {
      if (
        !Array.isArray(entry) ||
        entry.length < 4 ||
        typeof entry[0] !== 'string' ||
        typeof entry[1] !== 'number' ||
        typeof entry[2] !== 'number' ||
        typeof entry[3] !== 'number'
      ) {
        return null;
      }
      participants.push({
        namaUsaha: entry[0],
        qty: Math.round(entry[1]),
        dpPaidRp: Math.round(entry[2]),
        sisaTagihanRp: Math.round(entry[3]),
      });
    }

    const hppTargetField: KloterHppTargetField =
      p.f === 'hppBahan' ? 'hppBahan' : 'biayaKemasan';
    const status: KloterStatus =
      p.t === 'KUOTA_PENUH' ? 'KUOTA_PENUH' : 'TERBUKA';

    return {
      id: p.i,
      namaBarang: p.n,
      kategori: typeof p.k === 'string' ? p.k : 'Bahan UMKM',
      kecamatan: p.c,
      supplierName: typeof p.s === 'string' ? p.s : 'Supplier Grosir',
      satuan: typeof p.u === 'string' ? p.u : 'pcs',
      moqTarget: Math.round(p.m),
      currentJoinedQty: Math.round(p.j),
      hargaEceranUnit: Math.round(p.e),
      hargaGrosirUnit: Math.round(p.g),
      dpPercent: typeof p.d === 'number' ? Math.round(p.d) : 30,
      deadlineIso: typeof p.l === 'string' ? p.l : '2026-12-30',
      dropPointAddress:
        typeof p.a === 'string' ? p.a : `Drop Point Kec. ${p.c}`,
      linkedPresetId:
        typeof p.p === 'string' ? p.p : 'kopi-susu-gula-aren',
      hppTargetField,
      status,
      participants,
    };
  } catch {
    return null;
  }
}

export function buildKloterShareUrl(
  originAndPath: string,
  batch: KloterBatch
): string {
  const base = originAndPath.replace(/#.*$/, '');
  const encoded = encodeKloterSharePayload(batch);
  return `${base}#/kloter?share=${encoded}`;
}

export function buildWhatsAppKloterMessage(
  batch: KloterBatch,
  shareUrl: string
): string {
  const remaining = Math.max(0, batch.moqTarget - batch.currentJoinedQty);
  const hematUnit = Math.max(0, batch.hargaEceranUnit - batch.hargaGrosirUnit);
  const hematPct =
    batch.hargaEceranUnit > 0
      ? Math.round((hematUnit / batch.hargaEceranUnit) * 100)
      : 0;

  return [
    `[PATUNGAN GROSIR MOQ — KEC. ${batch.kecamatan.toUpperCase()}]`,
    `Barang: *${batch.namaBarang}* (${batch.supplierName})`,
    `Harga Eceran: ${formatRupiah(batch.hargaEceranUnit)}/${batch.satuan} -> Harga Patungan: *${formatRupiah(batch.hargaGrosirUnit)}/${batch.satuan}* (Hemat ${hematPct}%)`,
    remaining > 0
      ? `Sisa Kuota: *${remaining.toLocaleString('id-ID')} ${batch.satuan}* dari target ${batch.moqTarget.toLocaleString('id-ID')} ${batch.satuan}`
      : `Status: *KUOTA PENUH 100%* (${batch.moqTarget.toLocaleString('id-ID')} ${batch.satuan})`,
    `DP Komitmen: ${batch.dpPercent}% · Tutup: ${batch.deadlineIso}`,
    `Drop Point: ${batch.dropPointAddress}`,
    ``,
    `Gabung langsung di LABAMAX (tanpa login):`,
    shareUrl,
  ].join('\n');
}

export function buildWhatsAppRecapMessage(
  batch: KloterBatch,
  recap: KloterRecap
): string {
  const lines = [
    `*REKAP KLOTER PATUNGAN MOQ — LABAMAX*`,
    `Barang: ${recap.namaBarang} (${recap.supplierName})`,
    `Status: ${recap.status === 'KUOTA_PENUH' ? 'KUOTA PENUH 100%' : `Terisi ${recap.fillPct}%`}`,
    `Total Nilai Kloter: ${formatRupiah(recap.totalBatchValueRp)} (Hemat bersama: ${formatRupiah(recap.totalBatchHematRp)})`,
    `DP ${batch.dpPercent}% Terkumpul: ${formatRupiah(recap.totalDpCollectedRp)} | Sisa Tagihan: ${formatRupiah(recap.totalSisaTagihanRp)}`,
    `Titik Ambil (Drop Point): ${recap.dropPointAddress}`,
    ``,
    `Rincian Peserta (${recap.participants.length} UMKM):`,
    ...recap.participants.map(
      (p, idx) =>
        `${idx + 1}. ${p.namaUsaha} — ${p.qty.toLocaleString('id-ID')} ${batch.satuan} | DP ${formatRupiah(p.dpPaidRp)} | Sisa ${formatRupiah(p.sisaTagihanRp)}`
    ),
  ];
  return lines.join('\n');
}

export function buildWhatsAppShareLink(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
