/**
 * "Meet LABAMAX" pitch deck shown on the landing page.
 *
 * Edit the copy here; the deck renders whatever this returns, in order.
 * Numbers marked "live" come from the same engines the app uses, so the
 * deck never disagrees with Studio Harga or Lab Simulasi.
 *
 * Want to use slides made elsewhere (Canva, Figma, Google Slides)? Export
 * each slide as an image into `public/pitch/` and add, for example:
 *   { kind: 'image', id: 'tim', label: 'Tim', src: '/pitch/tim.png', alt: 'Tim LABAMAX' }
 */
import { formatRupiah } from '../lib/core/channel-fees';
import { formatPct } from '../lib/ui/status';

interface SlideBase {
  id: string;
  /** Short name for the progress bar and screen readers. */
  label: string;
}

export type PitchSlide =
  | (SlideBase & { kind: 'cover'; kicker: string; title: string; tagline: string; body: string; tags: string[] })
  | (SlideBase & {
      kind: 'points';
      kicker: string;
      title: string;
      points: Array<{ stat: string; label: string; body: string }>;
      note?: string;
    })
  | (SlideBase & {
      kind: 'pillars';
      kicker: string;
      title: string;
      lead?: string;
      pillars: Array<{ n: string; name: string; body: string }>;
    })
  | (SlideBase & {
      kind: 'flow';
      kicker: string;
      title: string;
      lead?: string;
      steps: Array<{ label: string; value: string; note: string; tone?: 'warn' | 'good' | 'accent' }>;
    })
  | (SlideBase & {
      kind: 'list';
      kicker: string;
      title: string;
      items: Array<{ title: string; body: string }>;
    })
  | (SlideBase & { kind: 'closing'; kicker: string; title: string; body: string })
  | (SlideBase & { kind: 'image'; src: string; alt: string });

/** Live numbers from the default demo product, computed by the landing page. */
export interface PitchFacts {
  productName: string;
  channelName: string;
  hargaJual: number;
  labaBersihPerUnit: number;
  marginPct: number;
  hargaAman: number;
  targetMarginPct: number;
  hargaOptimal: number;
  kloter: { name: string; kecamatan: string; marginAfterPct: number } | null;
}

export function buildPitchDeck(f: PitchFacts): PitchSlide[] {
  const rp = formatRupiah;
  const slides: PitchSlide[] = [
    {
      kind: 'cover',
      id: 'cover',
      label: 'LABAMAX',
      kicker: 'Techcomfest 2027 · Web Application',
      title: 'LABAMAX',
      tagline: 'Laris belum tentu untung.',
      body: 'Cek laba bersih tiap kanal, uji harga ke 300 pembeli, dan turunkan modal lewat patungan grosir. Tanpa login, langsung di browser.',
      tags: ['SDG 8 · Pekerjaan layak & pertumbuhan ekonomi', 'Economy & Digital Empowerment'],
    },
    {
      kind: 'points',
      id: 'masalah',
      label: 'Masalah',
      kicker: 'masalah',
      title: 'Jualan laku, saldo tetap tipis.',
      points: [
        {
          stat: '64 jt+',
          label: 'UMKM di Indonesia',
          body: 'Lebih dari 98% usaha mikro, tulang punggung lapangan kerja.',
        },
        {
          stat: formatPct(f.marginPct),
          label: 'margin bersih',
          body: `${f.productName} ${rp(f.hargaJual)} di ${f.channelName}: setelah komisi, biaya layanan, PPh 22, dan diskon, sisa ${rp(f.labaBersihPerUnit)} per unit.`,
        },
        {
          stat: 'MOQ',
          label: 'terlalu besar sendirian',
          body: 'Bahan dan kemasan terpaksa dibeli eceran karena minimum order pabrik tak terjangkau.',
        },
      ],
      note: 'Sumber: KemenkopUKM; tarif kanal publik 2026.',
    },
    {
      kind: 'pillars',
      id: 'solusi',
      label: 'Solusi',
      kicker: 'solusi',
      title: 'Satu alur: cek, uji, hemat.',
      lead: 'Tiga alat yang saling tersambung: hasil satu langsung dipakai di langkah berikutnya.',
      pillars: [
        {
          n: '01',
          name: 'Studio Harga',
          body: 'Laba bersih tiap kanal dalam Rupiah bulat, harga aman minimum, dan audit katalog lewat CSV.',
        },
        {
          n: '02',
          name: 'Lab Simulasi',
          body: 'Uji harga ke 300 pembeli, 1.000 percobaan Monte Carlo, dan efek kenaikan bahan baku.',
        },
        {
          n: '03',
          name: 'Patungan Grosir',
          body: 'Gabung kloter sekecamatan untuk tembus MOQ, lalu bawa HPP grosir ke Studio Harga.',
        },
      ],
    },
    {
      kind: 'flow',
      id: 'contoh',
      label: 'Contoh',
      kicker: `contoh · ${f.channelName.toLowerCase()}`,
      title: f.productName,
      lead: 'Satu produk, dari harga yang ternyata tipis sampai modal yang turun lewat patungan.',
      steps: [
        {
          label: 'Harga sekarang',
          value: rp(f.hargaJual),
          note: `laba ${rp(f.labaBersihPerUnit)}/unit · ${formatPct(f.marginPct)}`,
          tone: 'warn',
        },
        { label: 'Harga aman', value: rp(f.hargaAman), note: `agar margin ${f.targetMarginPct}%` },
        { label: 'Harga paling untung', value: rp(f.hargaOptimal), note: 'dari simulasi 300 pembeli', tone: 'accent' },
        ...(f.kloter
          ? [
              {
                label: 'Lewat patungan',
                value: formatPct(f.kloter.marginAfterPct),
                note: `margin, naik dari ${formatPct(f.marginPct)} · ${f.kloter.name}`,
                tone: 'good' as const,
              },
            ]
          : []),
      ],
    },
    {
      kind: 'list',
      id: 'beda',
      label: 'Kenapa beda',
      kicker: 'kenapa labamax',
      title: 'Dibuat untuk penjual, bukan akuntan.',
      items: [
        { title: 'Tanpa login', body: 'Buka, isi harga, langsung kelihatan labanya.' },
        { title: 'Data tetap di perangkat', body: 'Semua dihitung di browser. Tidak ada server yang menyimpan data jualan.' },
        { title: 'Angka pasti, bukan tebakan', body: 'Rumus deterministik dalam Rupiah bulat, tanpa AI yang mengarang angka.' },
        { title: 'Bagikan tanpa database', body: 'Kloter dibagikan lewat QR dan WhatsApp, bisa dibuka di HP lain.' },
      ],
    },
    {
      kind: 'points',
      id: 'bukti',
      label: 'Bukti',
      kicker: 'dampak & bukti',
      title: 'Angka yang bisa dicek.',
      points: [
        {
          stat: '30–42%',
          label: 'hemat bahan',
          body: 'Selisih harga grosir vs eceran pada 4 kloter Semarang di LABAMAX (dimodelkan).',
        },
        {
          stat: '−50%',
          label: 'biaya layanan',
          body: 'Insentif SAPA UMKM (Permen UMKM No. 3/2026) ikut dihitung otomatis.',
        },
        {
          stat: '85',
          label: 'unit test lolos',
          body: 'Mesin hitung murni TypeScript: 4 kanal, 300 pembeli, 1.000 percobaan.',
        },
      ],
      note: 'Simulasi pembeli adalah uji sensitivitas harga, bukan jaminan penjualan.',
    },
    {
      kind: 'closing',
      id: 'penutup',
      label: 'Coba',
      kicker: 'labamax',
      title: 'Cek dulu, baru pasang harga.',
      body: 'Coba dengan produkmu sendiri. Gratis, tanpa daftar.',
    },
  ];
  return slides;
}
