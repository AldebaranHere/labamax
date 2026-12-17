/**
 * "Dipakai pelaku UMKM" section under the pitch deck on the landing page.
 *
 * PLACEHOLDER DATA: the entries below are dummy content until the user
 * survey comes back. While `TESTIMONIALS_ARE_PLACEHOLDER` is true the
 * section shows a "data contoh" badge so nobody mistakes them for real
 * quotes. Replace the entries with survey answers (with each person's
 * permission), add photos, then set the flag to false.
 *
 * Photos: put square images (≥ 160×160) in `public/testimonials/` and set
 * `photo: '/testimonials/nama-file.webp'`. Without a photo, initials show.
 */
export interface Testimonial {
  name: string;
  /** Business name, shown under the person's name. */
  business: string;
  /** Kind of business and city, e.g. "Batik tulis · Semarang". */
  detail: string;
  quote: string;
  photo?: string;
  /** Which LABAMAX tool the quote is about. */
  tool?: 'Studio Harga' | 'Lab Simulasi' | 'Patungan Grosir';
}

export const TESTIMONIALS_ARE_PLACEHOLDER = true;

export const TESTIMONIALS: Testimonial[] = [
  {
    name: 'Sari W.',
    business: 'Batik Sekar Arum',
    detail: 'Batik tulis · Semarang',
    quote: 'Selama ini saya kira jualan di marketplace paling untung. Ternyata setelah potongan, sisanya tipis sekali. Sekarang harga saya bedakan per kanal.',
    tool: 'Studio Harga',
  },
  {
    name: 'Dimas P.',
    business: 'Kopi Senja Tembalang',
    detail: 'Kedai kopi · Tembalang',
    quote: 'Cup sablon saya beli patungan bareng kedai lain sekecamatan. Modal kemasan turun, dan saya tidak perlu stok seribu cup sendirian.',
    tool: 'Patungan Grosir',
  },
  {
    name: 'Rina H.',
    business: 'Hampers Dapur Rina',
    detail: 'Kue kering & hampers · Pedurungan',
    quote: 'Simulasi 300 pembeli bikin saya berani naik harga sedikit. Yang beli memang berkurang, tapi labanya malah lebih besar.',
    tool: 'Lab Simulasi',
  },
  {
    name: 'Ahmad F.',
    business: 'Keripik Pedas Bang Ozi',
    detail: 'Camilan · Banyumanik',
    quote: 'Saya jadi tahu batas biaya iklan per bungkus. Dulu iklan jalan terus padahal tiap pesanan sebenarnya rugi.',
    tool: 'Studio Harga',
  },
  {
    name: 'Lestari A.',
    business: 'Rajut Lestari',
    detail: 'Kerajinan rajut · Ungaran',
    quote: 'Katalog 30 produk saya cek sekaligus lewat CSV. Lima produk ternyata dijual di bawah harga aman.',
    tool: 'Studio Harga',
  },
  {
    name: 'Yoga S.',
    business: 'Sambal Roa Mama Yo',
    detail: 'Makanan kemasan · Semarang Selatan',
    quote: 'Pas harga cabai naik, saya langsung cek dampaknya ke margin sebelum ganti harga. Tidak perlu tebak-tebakan lagi.',
    tool: 'Lab Simulasi',
  },
];
