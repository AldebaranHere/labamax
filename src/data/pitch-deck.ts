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

/** Story sections shown in the deck's bottom navigation. */
export type DeckSection = 'problem' | 'solution' | 'features' | 'technical' | 'plan';

/** Category pill at the top of each slide. */
export const SECTION_PILLS: Record<DeckSection, string> = {
  problem: 'Problem',
  solution: 'Solution',
  features: 'Features',
  technical: 'Technical',
  plan: 'Development Plan',
};

/** Shorter names for the bottom navigation. */
export const SECTION_LABELS: Record<DeckSection, string> = {
  problem: 'Problem',
  solution: 'Solution',
  features: 'Features',
  technical: 'Technical',
  plan: 'Dev Plan',
};

interface SlideBase {
  id: string;
  /** Short name for the progress bar and screen readers. */
  label: string;
  /** Background; each kind has a default. */
  tone?: SlideTone;
  /** Section in the bottom navigation; none for the cover and appendix. */
  section?: DeckSection;
  /** Pill text for slides outside a section (cover, closing, references). */
  pill?: string;
  /** Optional second, outlined pill (e.g. the feature name). */
  kicker?: string;
}

export interface PitchStat {
  stat: string;
  label: string;
  body: string;
  /** Optional 0–100 meter drawn under the number. */
  meter?: number;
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
  | (SlideBase & {
      kind: 'cover';
      title: string;
      tagline: string;
      tags: string[];
      /** App screenshots shown on the right (files in public/pitch/). */
      shots: Array<{ src: string; label: string }>;
    })
  | (SlideBase & {
      kind: 'context';
      title: string;
      waffle: { pct: number; label: string; body: string };
      donut: { pct: number; stat: string; label: string; body: string };
      units: { stat: string; label: string; body: string };
      takeaway: string;
      note?: string;
    })
  | (SlideBase & {
      kind: 'points';
      title: string;
      lead?: string;
      points: PitchStat[];
      note?: string;
      /** Bigger numbers for a headline slide. */
      big?: boolean;
    })
  | (SlideBase & {
      kind: 'quote';
      title: string;
      quote: string;
      cite: string;
      stats: PitchStat[];
      note?: string;
    })
  | (SlideBase & {
      kind: 'timeline';
      title: string;
      lead?: string;
      events: Array<{ date: string; title: string; body: string; highlight?: boolean }>;
      note?: string;
    })
  | (SlideBase & {
      kind: 'waterfall';
      title: string;
      lead?: string;
      total: number;
      segments: Array<{ label: string; amount: number; group: 'promo' | 'potongan' | 'modal' | 'laba' }>;
      callouts: PitchStat[];
      note?: string;
    })
  | (SlideBase & {
      kind: 'bars';
      title: string;
      caption: string;
      rows: Array<{ label: string; pct: number; highlight?: boolean }>;
      aside: PitchStat[];
      note?: string;
    })
  | (SlideBase & {
      kind: 'keyissue';
      title: string;
      issue: string;
      issueBody: string;
      causes: Array<{ stat: string; title: string; body: string }>;
      consequence: { label: string; value: string; body: string };
      note?: string;
    })
  | (SlideBase & {
      kind: 'bridge';
      title: string;
      rows: Array<{ problem: string; question: string; feature: string; n: string }>;
    })
  | (SlideBase & {
      kind: 'feature';
      title: string;
      answers: string;
      bullets: string[];
      visual: FeatureVisual;
      note?: string;
    })
  | (SlideBase & {
      kind: 'arch';
      title: string;
      layers: Array<{ name: string; tech: string; body: string }>;
      principles: string[];
    })
  | (SlideBase & {
      kind: 'pipeline';
      title: string;
      steps: Array<{ name: string; body: string; checks?: string[] }>;
      stats: PitchStat[];
    })
  | (SlideBase & {
      kind: 'pillars';
      title: string;
      lead?: string;
      pillars: Array<{ n: string; name: string; body: string }>;
    })
  | (SlideBase & {
      kind: 'flow';
      title: string;
      lead?: string;
      steps: Array<{ label: string; value: string; note: string; tone?: 'warn' | 'good' | 'accent' }>;
    })
  | (SlideBase & {
      kind: 'list';
      title: string;
      items: Array<{ title: string; body: string }>;
    })
  | (SlideBase & {
      kind: 'roadmap';
      title: string;
      now: { label: string; body: string };
      phases: Array<{ year: string; name: string; items: string[] }>;
      note?: string;
    })
  | (SlideBase & { kind: 'closing'; title: string; body: string })
  | (SlideBase & { kind: 'sources'; title: string; items: Array<{ ref: string; detail: string }> })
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
  const kali = (n: number) => n.toFixed(1).replace('.', ',');
  const potonganPct = (f.totalPotongan / f.hargaSetelahPromo) * 100;
  const k = f.kloter;
  const hematPct = k ? Math.round((1 - k.grosir / k.eceran) * 100) : 0;
  const byLaba = [...f.channels].sort((a, b) => b.labaPerUnit - a.labaPerUnit);
  const best = byLaba[0];
  const worst = byLaba[byLaba.length - 1];
  const profitLift = f.sim.current.profit > 0 ? f.sim.optimal.profit / f.sim.current.profit : 0;

  const slides: PitchSlide[] = [
    {
      kind: 'cover',
      id: 'cover',
      label: 'LABAMAX',
      pill: 'Techcomfest 2027 · Web Application',
      title: 'LABAMAX',
      tagline: 'Aplikasi web untuk UMKM: cek laba bersih tiap kanal, uji harga, dan hemat modal lewat patungan.',
      tags: ['SDG 8 · Pekerjaan layak & pertumbuhan ekonomi', 'Economy & Digital Empowerment'],
      shots: [
        { src: '/pitch/app-kloter.webp', label: 'Patungan Grosir' },
        { src: '/pitch/app-simulasi.webp', label: 'Lab Simulasi' },
        { src: '/pitch/app-studio.webp', label: 'Studio Harga' },
      ],
    },

    /* ----------------------------------------------------------- Masalah */
    {
      kind: 'context',
      id: 'konteks',
      label: 'Konteks',
      section: 'problem',
      title: 'UMKM menyerap 97% tenaga kerja, jadi laba mereka ikut menentukan ekonomi.',
      waffle: { pct: 97, label: 'tenaga kerja di UMKM', body: '97 dari setiap 100 pekerja Indonesia bekerja di UMKM.' },
      donut: { pct: 61, stat: '61%', label: 'PDB nasional', body: 'Setara sekitar Rp 9.580 triliun per tahun.' },
      units: { stat: '65 jt', label: 'unit usaha', body: 'Sebagian besar usaha mikro: pemilik merangkap produksi, jualan, dan pembukuan.' },
      takeaway: 'Kalau margin UMKM bocor, yang terancam bukan cuma omzet, tapi lapangan kerja.',
      note: 'Sumber: Kemenko Perekonomian (2024); Kementerian UMKM, data BPS.',
    },
    {
      kind: 'quote',
      id: 'paradoks',
      label: 'Paradoks',
      section: 'problem',
      title: 'Penjualan UMKM sudah pindah ke online, tapi kemampuan menghitung labanya tertinggal.',
      quote: 'Banyak UMKM mengalami peningkatan penjualan, tetapi tidak diikuti dengan peningkatan keuntungan.',
      cite: 'Ridwan Mahmudi, kolom Kompas.com, Mei 2026',
      stats: [
        { stat: '32 jt', label: 'UMKM sudah digital', body: 'Sekitar separuh dari ±65 juta UMKM, dihitung dari pendaftaran QRIS.', meter: 49 },
        { stat: '66,46%', label: 'indeks literasi keuangan', body: 'Sekitar 1 dari 3 warga belum melek keuangan.', meter: 66.46 },
      ],
      note: 'Sumber: KemenKopUKM via Katadata (Okt 2024); OJK & BPS, SNLIK 2025.',
    },
    {
      kind: 'timeline',
      id: 'potongan',
      label: 'Potongan',
      section: 'problem',
      title: 'Dalam 12 bulan, lima perubahan aturan dan tarif menggerus margin penjual online.',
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
      section: 'problem',
      tone: 'dark',
      title: `Dari ${rp(f.hargaJual)}, hanya ${rp(f.labaBersihPerUnit)} yang benar-benar jadi laba.`,
      total: f.hargaJual,
      segments: [
        { label: 'Diskon promo', amount: f.diskonPromoRp, group: 'promo' },
        ...f.potongan.map((p) => ({ label: SHORT_LABEL[p.label] ?? p.label, amount: p.amountRp, group: 'potongan' as const })),
        { label: 'Modal', amount: f.modalRp, group: 'modal' },
        { label: 'Laba', amount: Math.max(0, f.labaBersihPerUnit), group: 'laba' },
      ],
      callouts: [
        { stat: formatPct(potonganPct), label: 'dipotong kanal', body: 'Dari harga setelah promo. Sejalan dengan estimasi 15–20% di lapangan.' },
        { stat: rp(f.maxAdSpendRp), label: 'batas iklan per unit', body: 'Lebih dari ini, setiap penjualan lewat iklan justru rugi.' },
      ],
      note: 'Dihitung mesin LABAMAX dengan tarif kanal publik 2026. Estimasi 15–20%: Kompas.com (Mei 2026).',
    },
    {
      kind: 'bars',
      id: 'tekanan',
      label: 'Tekanan',
      section: 'problem',
      title:
        f.shock.labaPerUnit < 0
          ? `Bahan baku naik ${f.shock.pct}% saja sudah cukup membuat produk ini rugi.`
          : `Bahan baku naik ${f.shock.pct}% langsung menekan margin ke ${formatPct(f.shock.marginPct)}.`,
      caption: 'Tantangan utama UKM, % responden (n = 1.211)',
      rows: [
        { label: 'Persaingan makin ketat', pct: 52 },
        { label: 'Daya beli konsumen rendah', pct: 38 },
        { label: 'Harga bahan baku naik', pct: 32, highlight: true },
      ],
      aside: [
        { stat: '70%', label: 'biaya UMKM = bahan baku', body: 'Komponen biaya terbesar UMKM formal, disusul tenaga kerja 20%.', meter: 70 },
        {
          stat: formatPct(f.shock.marginPct),
          label: `margin jika bahan naik ${f.shock.pct}%`,
          body: `${f.productName} ${f.shock.labaPerUnit < 0 ? 'rugi' : 'tersisa'} ${rp(Math.abs(f.shock.labaPerUnit))} per unit.`,
        },
      ],
      note: 'Sumber: Mandiri Business Survey 2025 via Kontan (Des 2025); Perbanas via Katadata (Jun 2026). Margin: mesin LABAMAX.',
    },
    {
      kind: 'keyissue',
      id: 'key-issue',
      label: 'Key issue',
      section: 'problem',
      tone: 'frost',
      kicker: 'Key issue',
      title: 'UMKM memasang harga tanpa tahu berapa laba bersih yang tersisa.',
      issue: 'Harga ditebak, bukan dihitung.',
      issueBody: 'Tiga sebab menumpuk; kalkulator dan spreadsheet tidak menangkap ketiganya sekaligus.',
      causes: [
        { stat: formatPct(potonganPct), title: 'Potongan berlapis & terus berubah', body: 'Komisi, layanan, biaya proses, dan pajak beda di tiap kanal.' },
        { stat: '52%', title: 'Harga tidak diuji ke pembeli', body: 'Persaingan ketat: harga salah berarti kehilangan pembeli atau laba.' },
        { stat: '70%', title: 'Modal bahan sulit ditekan', body: 'Bahan baku porsi biaya terbesar, MOQ grosir terlalu besar sendirian.' },
      ],
      consequence: { label: 'Akibatnya', value: formatPct(f.marginPct), body: `margin ${f.productName} di ${f.channelName}: laris, tapi saldo tipis.` },
      note: 'Angka dari slide sebelumnya; margin dihitung mesin LABAMAX.',
    },

    /* ------------------------------------------------------------ Solusi */
    {
      kind: 'bridge',
      id: 'jawaban',
      label: 'Jawaban',
      section: 'solution',
      tone: 'frost',
      title: 'LABAMAX menjawab tiga pertanyaan penjual dengan tiga alat yang saling tersambung.',
      rows: [
        { n: '01', problem: 'Potongan berlapis, beda tiap kanal', question: 'Harga ini masih untung?', feature: 'Studio Harga' },
        { n: '02', problem: 'Persaingan ketat, daya beli lemah', question: 'Kalau harga dinaikkan, pembeli kabur?', feature: 'Lab Simulasi' },
        { n: '03', problem: 'Bahan baku mahal, MOQ terlalu besar', question: 'Bisa beli bahan lebih murah?', feature: 'Patungan Grosir' },
      ],
    },
    {
      kind: 'flow',
      id: 'hasil',
      label: 'Hasil',
      section: 'solution',
      title: k
        ? `Lewat tiga alat itu, margin ${f.productName} naik dari ${formatPct(f.marginPct)} ke ${formatPct(k.marginAfterPct)}.`
        : `Lewat tiga alat itu, ${f.productName} menemukan harga yang aman dan paling untung.`,
      lead: 'Satu produk contoh melewati ketiga alat. Semua angka dihitung ulang setiap halaman dibuka.',
      steps: [
        { label: 'Harga sekarang', value: rp(f.hargaJual), note: `laba ${rp(f.labaBersihPerUnit)}/unit · ${formatPct(f.marginPct)}`, tone: 'warn' },
        { label: 'Harga aman', value: rp(f.hargaAman), note: `agar margin ${f.targetMarginPct}%` },
        { label: 'Harga paling untung', value: rp(f.sim.optimal.harga), note: `dari simulasi ${f.sim.buyers} pembeli`, tone: 'accent' },
        ...(k
          ? [{ label: 'Lewat patungan', value: formatPct(k.marginAfterPct), note: `margin, naik dari ${formatPct(f.marginPct)}`, tone: 'good' as const }]
          : []),
      ],
    },

    /* ------------------------------------------------------------- Fitur */
    {
      kind: 'feature',
      id: 'studio',
      label: 'Studio Harga',
      section: 'features',
      kicker: '01 · Studio Harga',
      title:
        best && worst && worst.labaPerUnit > 0 && best !== worst
          ? `Jual lewat ${best.name} memberi laba ${kali(best.labaPerUnit / worst.labaPerUnit)} kali lipat dibanding ${worst.name}.`
          : 'Studio Harga menunjukkan kanal mana yang benar-benar memberi laba.',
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
          highlight: c === best,
        })),
      },
    },
    {
      kind: 'feature',
      id: 'simulasi',
      label: 'Lab Simulasi',
      section: 'features',
      kicker: '02 · Lab Simulasi',
      title:
        profitLift > 1
          ? `Naik harga ke ${rp(f.sim.optimal.harga)} justru membuat total laba ${kali(profitLift)} kali lebih besar.`
          : 'Lab Simulasi mencari harga paling untung, bukan paling laku.',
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
            section: 'features' as const,
            kicker: '03 · Patungan Grosir',
            title: `Patungan sekecamatan memangkas harga bahan ${hematPct}% tanpa harus memenuhi MOQ sendirian.`,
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
              progress: { label: 'Kloter terisi', value: k.joined, max: k.moq, display: `${k.joined} / ${k.moq} ${k.satuan}` },
            },
          },
        ]
      : []),

    /* ------------------------------------------------------- Development */
    {
      kind: 'arch',
      id: 'arsitektur',
      label: 'Arsitektur',
      section: 'technical',
      kicker: 'Arsitektur',
      title: 'Semua hitungan berjalan di browser, jadi data jualan tidak pernah meninggalkan perangkat.',
      layers: [
        { name: 'Data tarif', tech: 'JSON', body: 'Tarif 4 kanal 2026 dan katalog kloter, mudah diperbarui tanpa ubah kode.' },
        { name: 'Mesin hitung', tech: 'TypeScript murni', body: '8 modul: biaya kanal, simulasi pembeli, kloter, guardrail, audit CSV, kenaikan bahan.' },
        { name: 'Antarmuka', tech: 'React 19 · Tailwind', body: 'Satu web app untuk HP dan laptop, tanpa instalasi.' },
        { name: 'Berbagi', tech: 'URL · QR', body: 'Kloter dikodekan ke tautan dan QR, dibuka di HP lain tanpa server.' },
      ],
      principles: ['Tanpa login', 'Tanpa database', 'Rupiah bulat & deterministik', 'Tanpa AI yang mengarang angka'],
    },
    {
      kind: 'pipeline',
      id: 'kualitas',
      label: 'Kualitas',
      section: 'technical',
      kicker: 'Kualitas & rilis',
      title: 'Setiap perubahan wajib lolos 85 tes otomatis sebelum sampai ke penjual.',
      steps: [
        { name: 'Branch fitur', body: 'Dikerjakan terpisah per anggota tim.' },
        { name: 'staging', body: 'Pull request menjalankan quality gate.', checks: ['85 unit test', 'TypeScript strict', 'Build produksi'] },
        { name: 'main', body: 'Hanya menerima merge dari staging.' },
        { name: 'Cloudflare Workers', body: 'Tes diulang, lalu deploy otomatis ke edge.' },
      ],
      stats: [
        { stat: '85', label: 'unit test', body: '8 file tes, satu per modul mesin hitung.' },
        { stat: '1.000', label: 'percobaan Monte Carlo', body: 'Seed tetap: hasil sama setiap kali dijalankan.' },
        { stat: '0', label: 'server data', body: 'Disajikan sebagai aset statis.' },
      ],
    },

    /* -------------------------------------------------- Development plan */
    {
      kind: 'roadmap',
      id: 'rencana',
      label: 'Development plan',
      section: 'plan',
      tone: 'frost',
      title: 'Tiga tahun ke depan: dari alat hitung jadi teman usaha UMKM.',
      now: { label: 'Sekarang', body: 'MVP web: Studio Harga, Lab Simulasi, Patungan Grosir, 4 kanal.' },
      phases: [
        {
          year: '2027',
          name: 'Validasi & pilot',
          items: [
            'Uji langsung dengan UMKM dan komunitas di Semarang',
            'Tambah kanal: ShopeeFood, GrabFood, Lazada',
            'Pembaruan tarif kanal rutin setiap ada perubahan',
          ],
        },
        {
          year: '2028',
          name: 'Perluas jangkauan',
          items: [
            'Impor data pesanan dari file Seller Center (CSV)',
            'Kloter patungan lintas kota dengan supplier terverifikasi',
            'Pengingat saat tarif kanal berubah dan margin menipis',
          ],
        },
        {
          year: '2029',
          name: 'Ekosistem UMKM',
          items: [
            'Laporan laba siap pakai untuk pengajuan KUR',
            'Patokan harga dari data anonim, hanya jika pengguna setuju',
            'Pembayaran DP kloter terintegrasi',
          ],
        },
      ],
      note: 'Rencana pengembangan tim; urutan dan target dapat menyesuaikan hasil pilot.',
    },
    {
      kind: 'closing',
      id: 'penutup',
      label: 'Coba',
      pill: 'Closing',
      title: 'Cek dulu, baru pasang harga.',
      body: 'Coba dengan produkmu sendiri. Gratis, tanpa daftar.',
    },
    {
      kind: 'sources',
      id: 'referensi',
      label: 'Referensi',
      pill: 'References',
      title: 'Setiap angka di deck ini bisa ditelusuri ke sumbernya.',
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
