/**
 * "Meet LABAMAX" pitch deck shown on the landing page.
 *
 * Story: problem first (secondary research), then the three tools that answer
 * it, then proof. Edit the copy here; the deck renders whatever this returns.
 *
 * Two kinds of numbers:
 *  - Research figures: typed in below, each with its source on the slide and
 *    in the "Referensi" slide at the end. Update both together.
 *  - Live figures (PitchFacts): computed by the landing page with the same
 *    engines the app uses, so the deck never disagrees with Studio Harga,
 *    Lab Simulasi or Patungan Grosir.
 *
 * Want to use slides made elsewhere (Canva, Figma, Google Slides)? Export
 * each slide as an image into `public/pitch/` and add, for example:
 *   { kind: 'image', id: 'tim', label: 'Tim', src: '/pitch/tim.png', alt: 'Tim LABAMAX' }
 */
import { formatRupiah } from '../lib/core/channel-fees';
import { formatCompactRp, formatPct } from '../lib/ui/status';

export type SlideTone = 'light' | 'frost' | 'dark';

interface SlideBase {
  id: string;
  /** Short name for the progress bar and screen readers. */
  label: string;
  /** Background; each kind has a default. */
  tone?: SlideTone;
}

export interface PitchStat {
  stat: string;
  label: string;
  body: string;
}

/** Small chart drawn on a feature slide. */
export type FeatureVisual =
  | {
      type: 'bars';
      caption: string;
      rows: Array<{ label: string; value: number; display: string; sub?: string; highlight?: boolean }>;
    }
  | {
      type: 'curve';
      caption: string;
      /** x = harga jual, y = total laba bersih. */
      points: Array<{ x: number; y: number }>;
      markers: Array<{ x: number; y: number; label: string; value: string; tone: 'muted' | 'accent' }>;
      xLabels: [string, string];
    }
  | {
      type: 'compare';
      caption: string;
      rows: Array<{ label: string; value: number; display: string; highlight?: boolean }>;
      badge: string;
      progress: { label: string; value: number; max: number; display: string };
    };

export type PitchSlide =
  | (SlideBase & { kind: 'cover'; kicker: string; title: string; tagline: string; body: string; tags: string[] })
  | (SlideBase & {
      kind: 'points';
      kicker: string;
      title: string;
      lead?: string;
      points: PitchStat[];
      note?: string;
      /** Bigger numbers for a headline slide. */
      big?: boolean;
    })
  | (SlideBase & {
      kind: 'quote';
      kicker: string;
      title: string;
      quote: string;
      cite: string;
      stats: PitchStat[];
      note?: string;
    })
  | (SlideBase & {
      kind: 'timeline';
      kicker: string;
      title: string;
      lead?: string;
      events: Array<{ date: string; title: string; body: string; highlight?: boolean }>;
      note?: string;
    })
  | (SlideBase & {
      kind: 'waterfall';
      kicker: string;
      title: string;
      lead?: string;
      total: number;
      segments: Array<{ label: string; amount: number; group: 'promo' | 'potongan' | 'modal' | 'laba' }>;
      callouts: PitchStat[];
      note?: string;
    })
  | (SlideBase & {
      kind: 'bars';
      kicker: string;
      title: string;
      caption: string;
      rows: Array<{ label: string; pct: number; highlight?: boolean }>;
      aside: PitchStat[];
      note?: string;
    })
  | (SlideBase & {
      kind: 'bridge';
      kicker: string;
      title: string;
      rows: Array<{ problem: string; question: string; feature: string; n: string }>;
    })
  | (SlideBase & {
      kind: 'feature';
      kicker: string;
      title: string;
      answers: string;
      bullets: string[];
      visual: FeatureVisual;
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
  | (SlideBase & { kind: 'sources'; kicker: string; title: string; items: Array<{ ref: string; detail: string }> })
  | (SlideBase & { kind: 'image'; src: string; alt: string });

/** Live numbers from the default demo product, computed by the landing page. */
export interface PitchFacts {
  productName: string;
  channelName: string;
  hargaJual: number;
  diskonPromoRp: number;
  hargaSetelahPromo: number;
  modalRp: number;
  potongan: Array<{ label: string; amountRp: number }>;
  totalPotongan: number;
  labaBersihPerUnit: number;
  marginPct: number;
  maxAdSpendRp: number;
  hargaAman: number;
  targetMarginPct: number;
  /** Laba bersih per unit on each sales channel. */
  channels: Array<{ name: string; labaPerUnit: number; marginPct: number }>;
  sim: {
    buyers: number;
    sweep: Array<{ harga: number; profit: number }>;
    current: { harga: number; profit: number };
    optimal: { harga: number; profit: number; converted: number };
  };
  /** Same product when raw material costs rise by `pct` %. */
  shock: { pct: number; labaPerUnit: number; marginPct: number };
  kloter: {
    name: string;
    kecamatan: string;
    satuan: string;
    eceran: number;
    grosir: number;
    joined: number;
    moq: number;
    marginAfterPct: number;
  } | null;
}

const SHORT_LABEL: Record<string, string> = {
  'Komisi Platform': 'Komisi',
  'Biaya Layanan Dinamis': 'Layanan dinamis',
  'Biaya Proses Pesanan': 'Proses pesanan',
  'PPh Pasal 22': 'PPh 22',
};

export function buildPitchDeck(f: PitchFacts): PitchSlide[] {
  const rp = formatRupiah;
  const potonganPct = (f.totalPotongan / f.hargaSetelahPromo) * 100;
  const k = f.kloter;
  const hematPct = k ? Math.round((1 - k.grosir / k.eceran) * 100) : 0;

  const slides: PitchSlide[] = [
    {
      kind: 'cover',
      id: 'cover',
      label: 'LABAMAX',
      kicker: 'Techcomfest 2027 · Web Application',
      title: 'LABAMAX',
      tagline: 'Laris belum tentu untung.',
      body: 'Alat hitung laba untuk UMKM yang jualan di banyak kanal: cek laba bersih, uji harga ke 300 pembeli, dan turunkan modal lewat patungan grosir.',
      tags: ['SDG 8 · Pekerjaan layak & pertumbuhan ekonomi', 'Economy & Digital Empowerment'],
    },

    /* ------------------------------------------------------------ Problem */
    {
      kind: 'points',
      id: 'konteks',
      label: 'Konteks',
      big: true,
      kicker: 'konteks',
      title: 'Ekonomi Indonesia berdiri di atas UMKM.',
      points: [
        { stat: '65 jt', label: 'unit usaha', body: 'Hampir semuanya usaha mikro: satu orang mengurus produksi, jualan, dan keuangan sekaligus.' },
        { stat: '61%', label: 'dari PDB nasional', body: 'Setara sekitar Rp 9.580 triliun nilai ekonomi per tahun.' },
        { stat: '97%', label: 'tenaga kerja', body: 'Kalau UMKM tidak untung, yang terdampak adalah lapangan kerja.' },
      ],
      note: 'Sumber: Kemenko Perekonomian (2024); Kementerian UMKM, data BPS.',
    },
    {
      kind: 'quote',
      id: 'paradoks',
      label: 'Paradoks',
      kicker: 'masalah',
      title: 'Sudah go digital, belum tentu untung.',
      quote: 'Banyak UMKM mengalami peningkatan penjualan, tetapi tidak diikuti dengan peningkatan keuntungan.',
      cite: 'Ridwan Mahmudi, kolom Kompas.com, Mei 2026',
      stats: [
        { stat: '32 jt', label: 'UMKM sudah digital', body: 'Target 2024 tercapai, dihitung dari pendaftaran QRIS.' },
        { stat: '66,46%', label: 'indeks literasi keuangan', body: 'Sekitar 1 dari 3 warga belum melek keuangan.' },
      ],
      note: 'Sumber: KemenKopUKM via Katadata (Okt 2024); OJK & BPS, SNLIK 2025.',
    },
    {
      kind: 'timeline',
      id: 'potongan',
      label: 'Potongan',
      kicker: 'masalah · 2025–2026',
      title: 'Potongan bertambah, satu per satu.',
      lead: 'Dalam setahun, lima perubahan aturan dan tarif ikut mengurangi uang yang sampai ke rekening penjual.',
      events: [
        { date: 'Jul 2025', title: 'PPh 22 dipungut marketplace', body: '0,5% dari omzet, langsung dipotong platform (PMK 37/2025).' },
        { date: 'Jul–Ags 2025', title: 'Biaya proses Rp 1.250', body: 'Per pesanan selesai: Shopee, lalu Tokopedia dan TikTok Shop.' },
        { date: 'Okt 2025 – Jan 2026', title: 'Biaya admin naik', body: 'Tokopedia naik bertahap; Shopee ubah tarif per kategori.' },
        { date: 'Mei 2026', title: '"Bisa tembus 30%"', body: 'Keluhan penjual: total potongan dengan promo, iklan, dan afiliasi.', highlight: true },
        { date: 'Jun 2026', title: 'Permendag 19/2026', body: 'Biaya wajib transparan. Menghitung dampaknya tetap tugas penjual.' },
      ],
      note: 'Sumber: DJP; Bisnis.com (Ags & Des 2025); Katadata (Mei & Jun 2026).',
    },
    {
      kind: 'waterfall',
      id: 'rincian',
      label: 'Rincian',
      tone: 'dark',
      kicker: `masalah · ${f.productName.toLowerCase()} di ${f.channelName}`,
      title: `Dari ${rp(f.hargaJual)}, yang jadi laba ${rp(f.labaBersihPerUnit)}.`,
      total: f.hargaJual,
      segments: [
        { label: 'Diskon promo', amount: f.diskonPromoRp, group: 'promo' },
        ...f.potongan.map((p) => ({ label: SHORT_LABEL[p.label] ?? p.label, amount: p.amountRp, group: 'potongan' as const })),
        { label: 'Modal', amount: f.modalRp, group: 'modal' },
        { label: 'Laba', amount: Math.max(0, f.labaBersihPerUnit), group: 'laba' },
      ],
      callouts: [
        {
          stat: formatPct(potonganPct),
          label: 'dipotong kanal',
          body: 'Dari harga setelah promo. Sejalan dengan estimasi 15–20% di lapangan.',
        },
        {
          stat: rp(f.maxAdSpendRp),
          label: 'batas iklan per unit',
          body: 'Lebih dari ini, setiap penjualan lewat iklan justru rugi.',
        },
      ],
      note: 'Dihitung mesin LABAMAX dengan tarif kanal publik 2026. Estimasi 15–20%: Kompas.com (Mei 2026).',
    },
    {
      kind: 'bars',
      id: 'tekanan',
      label: 'Tekanan',
      kicker: 'masalah',
      title: 'Tekanannya datang dari tiga arah.',
      caption: 'Tantangan utama UKM, % responden (n = 1.211)',
      rows: [
        { label: 'Persaingan makin ketat', pct: 52 },
        { label: 'Daya beli konsumen rendah', pct: 38 },
        { label: 'Harga bahan baku naik', pct: 32, highlight: true },
      ],
      aside: [
        { stat: '70%', label: 'biaya UMKM = bahan baku', body: 'Komponen biaya terbesar UMKM formal, disusul tenaga kerja 20%.' },
        {
          stat: formatPct(f.shock.marginPct),
          label: `margin jika bahan naik ${f.shock.pct}%`,
          body: `${f.productName} langsung ${f.shock.labaPerUnit < 0 ? 'rugi' : 'tersisa'} ${rp(Math.abs(f.shock.labaPerUnit))} per unit.`,
        },
      ],
      note: 'Sumber: Mandiri Business Survey 2025 via Kontan (Des 2025); Perbanas via Katadata (Jun 2026). Margin: mesin LABAMAX.',
    },
    {
      kind: 'bridge',
      id: 'jawaban',
      label: 'Jawaban',
      tone: 'frost',
      kicker: 'dari masalah ke solusi',
      title: 'Tiga pertanyaan sebelum pasang harga.',
      rows: [
        { n: '01', problem: 'Potongan berlapis, beda tiap kanal', question: 'Harga ini masih untung?', feature: 'Studio Harga' },
        { n: '02', problem: 'Persaingan ketat, daya beli lemah', question: 'Kalau harga dinaikkan, pembeli kabur?', feature: 'Lab Simulasi' },
        { n: '03', problem: 'Bahan baku mahal, MOQ terlalu besar', question: 'Bisa beli bahan lebih murah?', feature: 'Patungan Grosir' },
      ],
    },

    /* ----------------------------------------------------------- Features */
    {
      kind: 'feature',
      id: 'studio',
      label: 'Studio Harga',
      kicker: '01 · studio harga',
      title: 'Laba bersih tiap kanal, dalam Rupiah.',
      answers: 'Menjawab: potongan berlapis',
      bullets: [
        'Tokopedia/TikTok Shop, Shopee, GoFood, dan QRIS dihitung sekaligus',
        `Harga aman minimum otomatis: ${rp(f.hargaAman)} untuk margin ${f.targetMarginPct}%`,
        'Batas biaya iklan dan ROAS minimum per produk',
        'Audit satu katalog lewat CSV, insentif SAPA UMKM ikut dihitung',
      ],
      visual: {
        type: 'bars',
        caption: `Laba bersih per unit · ${f.productName} ${rp(f.hargaJual)}`,
        rows: f.channels.map((c) => ({
          label: c.name,
          value: c.labaPerUnit,
          display: rp(c.labaPerUnit),
          sub: `margin ${formatPct(c.marginPct)}`,
          highlight: c.labaPerUnit === Math.max(...f.channels.map((x) => x.labaPerUnit)),
        })),
      },
    },
    {
      kind: 'feature',
      id: 'simulasi',
      label: 'Lab Simulasi',
      kicker: '02 · lab simulasi',
      title: 'Cari harga paling untung, bukan paling laku.',
      answers: 'Menjawab: daya beli & persaingan',
      bullets: [
        `${f.sim.buyers} pembeli virtual dengan kepekaan harga berbeda`,
        'Kurva laba dari harga terendah sampai tertinggi',
        '1.000 percobaan Monte Carlo untuk rentang laba P10–P90',
        'Uji dampak kenaikan harga bahan baku',
      ],
      visual: {
        type: 'curve',
        caption: `Total laba dari ${f.sim.buyers} pembeli simulasi`,
        points: f.sim.sweep.map((p) => ({ x: p.harga, y: p.profit })),
        markers: [
          { x: f.sim.current.harga, y: f.sim.current.profit, label: `Sekarang · ${rp(f.sim.current.harga)}`, value: formatCompactRp(f.sim.current.profit), tone: 'muted' },
          { x: f.sim.optimal.harga, y: f.sim.optimal.profit, label: rp(f.sim.optimal.harga), value: formatCompactRp(f.sim.optimal.profit), tone: 'accent' },
        ],
        xLabels: [rp(f.sim.sweep[0]?.harga ?? 0), rp(f.sim.sweep[f.sim.sweep.length - 1]?.harga ?? 0)],
      },
      note: 'Simulasi adalah uji sensitivitas harga, bukan jaminan penjualan.',
    },
    ...(k
      ? [
          {
            kind: 'feature' as const,
            id: 'patungan',
            label: 'Patungan Grosir',
            kicker: '03 · patungan grosir',
            title: 'Beli bahan bareng, bayar harga grosir.',
            answers: 'Menjawab: bahan baku & MOQ',
            bullets: [
              'Gabung kloter sekecamatan sampai tembus minimum order',
              'HPP grosir langsung dipakai di Studio Harga',
              'DP komitmen dan rekap peserta otomatis',
              'Bagikan lewat QR dan WhatsApp, tanpa akun',
            ],
            visual: {
              type: 'compare' as const,
              caption: `${k.name} · ${k.kecamatan}`,
              rows: [
                { label: 'Eceran', value: k.eceran, display: rp(k.eceran) },
                { label: 'Grosir', value: k.grosir, display: rp(k.grosir), highlight: true },
              ],
              badge: `−${hematPct}% per ${k.satuan}`,
              progress: {
                label: 'Kloter terisi',
                value: k.joined,
                max: k.moq,
                display: `${k.joined} / ${k.moq} ${k.satuan}`,
              },
            },
          },
        ]
      : []),

    /* -------------------------------------------------------------- Proof */
    {
      kind: 'flow',
      id: 'contoh',
      label: 'Contoh',
      kicker: `hasil · ${f.channelName.toLowerCase()}`,
      title: `${f.productName}, dari tipis ke sehat.`,
      lead: 'Satu produk melewati ketiga alat. Semua angka dihitung ulang setiap halaman dibuka.',
      steps: [
        {
          label: 'Harga sekarang',
          value: rp(f.hargaJual),
          note: `laba ${rp(f.labaBersihPerUnit)}/unit · ${formatPct(f.marginPct)}`,
          tone: 'warn',
        },
        { label: 'Harga aman', value: rp(f.hargaAman), note: `agar margin ${f.targetMarginPct}%` },
        { label: 'Harga paling untung', value: rp(f.sim.optimal.harga), note: `dari simulasi ${f.sim.buyers} pembeli`, tone: 'accent' },
        ...(k
          ? [
              {
                label: 'Lewat patungan',
                value: formatPct(k.marginAfterPct),
                note: `margin, naik dari ${formatPct(f.marginPct)}`,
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
      tone: 'frost',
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
      big: true,
      kicker: 'dampak & bukti',
      title: 'Angka yang bisa dicek.',
      points: [
        { stat: '30–42%', label: 'hemat bahan', body: 'Selisih harga grosir vs eceran pada 4 kloter Semarang di LABAMAX (dimodelkan).' },
        { stat: '−50%', label: 'biaya layanan', body: 'Insentif SAPA UMKM (Permen UMKM No. 3/2026) ikut dihitung otomatis.' },
        { stat: '85', label: 'unit test lolos', body: 'Mesin hitung murni TypeScript: 4 kanal, 300 pembeli, 1.000 percobaan.' },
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
    {
      kind: 'sources',
      id: 'referensi',
      label: 'Referensi',
      kicker: 'lampiran',
      title: 'Referensi',
      items: [
        { ref: 'Kemenko Perekonomian, siaran pers Juli 2024', detail: 'UMKM 60,5–61% PDB (± Rp 9.580 T), 97% tenaga kerja' },
        { ref: 'Kementerian UMKM, mengutip BPS', detail: '±65 juta unit usaha UMKM' },
        { ref: 'Katadata, Okt 2024 (KemenKopUKM)', detail: '32 juta UMKM terdigitalisasi, berbasis pendaftaran QRIS' },
        { ref: 'OJK & BPS, SNLIK 2025 (2 Mei 2025)', detail: 'Literasi keuangan 66,46%; perdesaan 59,87%' },
        { ref: 'Kompas.com, kolom R. Mahmudi, 13 Mei 2026', detail: 'Total biaya marketplace 15–20% harga jual; kutipan slide 3' },
        { ref: 'Katadata, 13 Mei 2026', detail: 'Penjual: total biaya bisa >30% dengan promo, iklan, afiliasi' },
        { ref: 'DJP, PMK 37/2025', detail: 'Marketplace memungut PPh 22 sebesar 0,5% mulai 14 Juli 2025' },
        { ref: 'Bisnis.com, Ags & Des 2025', detail: 'Biaya proses Rp 1.250/pesanan; kenaikan biaya admin' },
        { ref: 'Katadata, 9 Jun 2026', detail: 'Permendag 19/2026: transparansi biaya, hak keberatan penjual' },
        { ref: 'Mandiri Business Survey 2025, via Kontan (21 Des 2025)', detail: 'Tantangan UKM: persaingan 52%, daya beli 38%, bahan baku 32%' },
        { ref: 'Perbanas, via Katadata (18 Jun 2026)', detail: 'Bahan baku 70% biaya UMKM formal' },
        { ref: 'Mesin LABAMAX', detail: 'Tarif kanal publik 2026; simulasi 300 pembeli dan 1.000 percobaan' },
      ],
    },
  ];
  return slides;
}

/** Default background for each kind; a slide's `tone` overrides it. */
export function slideTone(slide: PitchSlide): SlideTone {
  if (slide.tone) return slide.tone;
  if (slide.kind === 'cover' || slide.kind === 'closing') return 'dark';
  if (slide.kind === 'pillars') return 'frost';
  return 'light';
}
