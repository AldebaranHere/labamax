# LABAMAX

**Zero-Login Pre-Publish Profit Firewall & Collective MOQ Studio untuk UMKM dan Ekonomi Kreatif Indonesia**

> Dikembangkan untuk **Techcomfest 2027 — Web Application Competition (Sub-Theme 2: Economy & Digital Empowerment · SDG 8: Decent Work & Economic Growth)**.

- **Live Demo:** https://labamax.aldebaran26adhitya.workers.dev
- **Arsitektur:** 100% Client-Side Static Edge App (Cloudflare Workers Static Assets · zero login wall, zero backend failure surface, zero LLM hallucination)
- **Unit Test Terverifikasi:** **85 / 85 Vitest tests passing** (`npm run test`) · **0 TypeScript strict errors** (`npx tsc --noEmit`) · **Lighthouse 100 / 100 / 100** (Performance, Accessibility, Best Practices)

---

## 1. Masalah Nyata UMKM Indonesia (SDG 8)

Berdasarkan data **KemenkopUKM**, lebih dari **64 juta UMKM (>98% usaha mikro)** menjadi tulang punggung penyerapan tenaga kerja Indonesia [1]. Namun, survei kendala usaha **BPS & Bank Indonesia** [2] menunjukkan dua tekanan utama yang menggerus laba bersih pelaku usaha mikro secara diam-diam:

1. **Tekanan Potongan Kanal & Promo Bertumpuk:** Komisi platform, biaya layanan dinamis, Gratis Ongkir XTRA, pemungutan PPh Pasal 22 sebesar 0,5% pada transaksi PMSE [4], diskon coret, voucher toko, dan komisi affiliate sering membuat produk yang laris terjual justru **rugi bersih per unit** — ditambah risiko boncos iklan karena ROAS minimum tidak terhitung.
2. **Biaya Bahan Baku & Kemasan Eceran yang Tinggi:** Pelaku usaha mikro sering terpaksa membeli bahan/kemasan secara eceran karena tidak sanggup menembus Minimum Order Quantity (MOQ) sendirian. Secara konseptual, skema konsorsium pembelian bersama (*purchasing consortia*) terbukti mampu menekan biaya pengadaan bagi usaha kecil [5, 6] — pada 4 kloter MOQ Semarang bawaan di LABAMAX, selisih harga grosir versus eceran yang dimodelkan berada pada rentang penghematan **30–42%**.

**LABAMAX** menjawab kedua masalah tersebut dalam satu alur tertutup deterministik tanpa perlu akun atau server backend.

---

## 2. Alur Tertutup 3 Pilar (`Diagnosis → Simulasi → Patungan Grosir`)

### Pilar 1 — `Studio Harga` (`#/studio`)
- **Mesin Margin Integer-Rupiah (`channel-fees.ts`):** Membandingkan laba bersih eksak (pembulatan integer Rupiah, bebas *floating-point drift*) lintas **Tokopedia / TikTok Shop**, **Shopee**, **GoFood / ShopeeFood**, dan **Jual Langsung (Direct / QRIS)**.
- **Progressive Disclosure Promo Stack & ROAS Floor:** Mulai dari 3 tuas utama (*Harga Jual*, *Diskon Coret*, *Target Margin*), dengan panel lanjutan untuk **Voucher Toko**, **Komisi Affiliate %**, **Gratis Ongkir XTRA**, **Mode Bundling (1× / 2× / 3× pcs)**, dan **Insentif SAPA UMKM (-50% biaya layanan variabel)** merujuk pada **Permen UMKM No. 3 Tahun 2026** [3], serta pemungutan **PPh Pasal 22 (0,5%)** [4]. Setiap kartu kanal menampilkan **Max Ad-Spend** & **ROAS Floor** (dengan peringatan bila >12× atau *Tidak Layak Iklan*).
- **Fail-Closed Guardrail & Harga Aman Minimum:** Memblokir/memperingatkan kombinasi promo rugi (`RUGI_KRITIS` / `MARGIN_TIPIS` / `AMAN`), menghitung *Harga Aman Minimum* eksak via *binary search*, serta menyediakan CTA 1-klik **`Turunkan HPP via Patungan Grosir`**.
- **Mode Banyak SKU — Audit Katalog CSV & Tempel Excel/Sheets (`bulk-audit.ts`):** Dukung drag-and-drop CSV, **Tempel langsung dari Excel / Google Sheets** (auto-deteksi delimiter `Tab`, `;`, dan `,`), 1-klik contoh **12 SKU UMKM**, klasifikasi Merah/Kuning/Hijau, serta ekspor **`CSV Harga Baru Aman`** siap unggah ulang ke Seller Center.

### Pilar 2 — `Lab Simulasi` (`#/simulasi`)
- **Simulator Efek Domino Kenaikan Bahan Baku (`material-shock.ts`):** Menguji kenaikan harga bahan baku bersama (*Susu UHT*, *Biji Kopi*, *Cup Sablon*, *Gula Aren*) pada 5 menu terhubung secara simultan, menandai menu yang pertama jebol ke Kuning/Merah, dan menautkannya langsung ke kloter `Patungan Grosir` yang relevan.
- **Perbandingan Nyata: Beli Eceran vs. Patungan Kloter MOQ:** Menghitung tambahan laba bersih bulanan (300 order/bulan), lonjakan margin %, dan percepatan titik impas (BEP unit).
- **Stress-Test 300 Pembeli & 1.000-Run Monte Carlo VaR (`buyer-simulator.ts`):** Kanvas HTML5 60-fps (dengan dukungan `prefers-reduced-motion`) mengalirkan 300 persona pembeli Indonesia across 4 kohort (*Mahasiswa / Sensitif Harga*, *Pemburu Promo*, *Pelanggan Loyal*, *Pembeli Hadiah*) menggunakan PRNG deterministik `mulberry32`, dilengkapi **1.000 percobaan Monte Carlo** (`P10 Hari Sepi VaR`, `P50 Normal`, `P90 Ramai`), kurva **Harga Optimal**, ekspor **CSV Strategi**, dan **Laporan Cetak A4** (`@media print`).

### Pilar 3 — `Patungan Grosir MOQ` (`#/kloter`)
- **Katalog Kloter Kecamatan Semarang (`kloter-engine.ts`):** 4 kloter aktif (*Tembalang*, *Banyumanik*, *Pedurungan*, *Semarang Selatan*) yang mengacu pada prinsip konsorsium pembelian bersama (*Tella & Virolainen, 2005*; *Nollet & Beaulieu, 2005*) [5, 6], lengkap dengan bar kuota real-time, pratinjau lonjakan margin langsung di kartu, dan slider penghematan + **DP Komitmen 30%**.
- **Serverless Cross-Device QR Code + WhatsApp Closure (`kloter-share.ts`):** Setiap kloter dapat dibagikan lintas HP via **QR Code SVG offline** dan tautan `#/kloter?share=<base64url>` tanpa database, plus pesan siap kirim **`Bagikan ke Grup WA UMKM`** dan **`Salin Rekap Tagihan WA`**.
- **Closed-Loop HPP Bridge:** Saat kuota mencapai 100%, sistem otomatis menerbitkan **Rekap Tagihan & Titik Ambil (Drop Point)** serta tombol 1-klik **`Terapkan HPP Patungan ke Studio Harga`** yang langsung memangkas HPP dan mengubah margin dari Merah menjadi Hijau.

---

## 3. Arsitektur & Batas Modul Murni

```text
src/
├── lib/
│   ├── core/                # 100% Pure TypeScript (0 React, 0 DOM, 0 window imports)
│   │   ├── types.ts
│   │   ├── channel-fees.ts  # Integer-Rupiah waterfall, SAPA -50%, Promo Stack, ROAS Floor
│   │   ├── guardrail.ts     # Fail-closed RUGI_KRITIS / MARGIN_TIPIS / AMAN
│   │   ├── buyer-simulator.ts # Seeded mulberry32 300-buyer + 1.000-run Monte Carlo VaR
│   │   ├── kloter-engine.ts # MOQ savings, 30% DP join, 100% recap, HPP bridge
│   │   ├── kloter-share.ts  # URL-safe UTF-8 base64 codec + WhatsApp builders
│   │   ├── bulk-audit.ts    # RFC4180 CSV / Excel TSV / semicolon parser & batch audit
│   │   ├── material-shock.ts # 5-menu shared-ingredient cost-shock ripple engine
│   │   ├── csv-export.ts    # RFC4180 strategy CSV exporter
│   │   └── __tests__/       # 85 deterministic Vitest unit tests (8 suites)
│   └── storage/             # localStorage (labamax_v1) + in-memory fallback + download helpers
├── data/                    # 2026 channel rules, 3 UMKM presets, 4 Semarang kloters, 12-SKU CSV
├── components/              # Custom Tailwind v4 UI, native <dialog> modals, HiDPI Canvas, Recharts
└── pages/                   # LandingPage, MarginStudioPage, BuyerSimPage, KloterPage
```

---

## 4. Menjalankan Secara Lokal & Pengujian

Prasyarat: **Node.js ≥ 22.18** dan **npm**.

```bash
# 1. Instal dependensi
npm install

# 2. Jalankan seluruh 85 unit test deterministik
npm run test

# 3. Verifikasi TypeScript strict (0 errors)
npx tsc --noEmit

# 4. Jalankan mode pengembangan lokal
npm run dev

# 5. Build produksi & pratinjau lokal
npm run build
npm run preview -- --port 4173
```

### Deploy ke Cloudflare Workers Static Assets (`cf` CLI)

```bash
# Login Cloudflare sekali
cf auth login

# Build & deploy static assets dari dist/
npm run build && cf deploy
```

---

## 5. Catatan Metodologi & Transparansi

- **Tarif Kanal & Regulasi:** Tarif bawaan merefleksikan struktur biaya publik marketplace Indonesia 2026 (termasuk pemungutan PPh Pasal 22 0,5% atas transaksi PMSE [4]) dan dapat diubah sepenuhnya oleh pengguna melalui panel *Edit Tarif Kanal*. Opsi diskon 50% biaya layanan variabel merujuk pada **Insentif SAPA UMKM (Permen UMKM No. 3 Tahun 2026)** [3].
- **Sifat Simulasi:** Mesin 300 pembeli, 1.000 percobaan Monte Carlo (`P10/P50/P90`), dan efek domino kenaikan bahan baku bersifat *deterministic sensitivity stress-test* untuk mendukung keputusan penetapan harga — bukan jaminan volume penjualan aktual.
- **Transparansi Pengembangan Berbantuan AI:** Sebagian proses perancangan spesifikasi, perancah antarmuka, dan penulisan unit test dilakukan dengan bantuan asisten pengkodean AI, sementara seluruh rumus finansial integer-Rupiah, batas arsitektur, dan perilaku aplikasi diverifikasi melalui 85 unit test deterministik, pemeriksaan TypeScript ketat, audit browser lintas ukuran layar, dan audit performa Lighthouse.

---

## 6. Referensi

[1] Kementerian UMKM Republik Indonesia dan Kementerian Koordinator Bidang Perekonomian Republik Indonesia. 2025. *Data Nasional Usaha Mikro, Kecil, dan Menengah (UMKM) Indonesia*. Retrieved December 16, 2026 from https://umkm.go.id/ and https://www.ekon.go.id/

[2] Badan Pusat Statistik (BPS) dan Bank Indonesia (BI). 2025. *Publikasi Profil dan Survei Kendala Usaha Mikro dan Kecil di Indonesia*. Retrieved December 16, 2026 from https://www.bps.go.id/ and https://www.bi.go.id/

[3] Kementerian Usaha Mikro, Kecil, dan Menengah Republik Indonesia. 2026. *Peraturan Menteri UMKM Nomor 3 Tahun 2026 tentang Pelindungan dan Peningkatan Daya Saing Usaha Mikro dan Usaha Kecil dalam Perdagangan Melalui Sistem Elektronik (PMSE)*. Berita Negara Republik Indonesia Tahun 2026 Nomor 396 (15 Juni 2026).

[4] Kementerian Keuangan Republik Indonesia. 2025. *Peraturan Menteri Keuangan (PMK) Nomor 37 Tahun 2025 tentang Pemungutan Pajak Penghasilan Pasal 22 atas Transaksi Perdagangan Melalui Sistem Elektronik (PMSE)*. Direktorat Jenderal Pajak. Retrieved December 16, 2026 from https://www.pajak.go.id/

[5] Eija Tella and Veli-Matti Virolainen. 2005. Motives behind purchasing consortia. *International Journal of Production Economics* 93–94 (2005), 161–168. https://doi.org/10.1016/j.ijpe.2004.06.014

[6] Jean Nollet and Martin Beaulieu. 2005. Should an organisation join a purchasing group? *Supply Chain Management: An International Journal* 10, 1 (2005), 11–17. https://doi.org/10.1108/13598540510578333

---

## Lisensi

Dirilis di bawah lisensi [MIT](./LICENSE).
