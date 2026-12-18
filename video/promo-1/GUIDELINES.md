# Guidelines Video Promosi LABAMAX: Bagian 1

| | |
|---|---|
| **Tujuan** | Dalam 80 detik, penonton paham masalahnya (laris belum tentu untung), kenal LABAMAX, dan melihat tiga alatnya bekerja dengan angka nyata. |
| **Durasi** | 1:21 (81 detik) |
| **Format** | 1920×1080, 16:9, 30 fps, H.264 MP4 |
| **Bahasa** | Indonesia, kalimat pendek dan percakapan sehari-hari |
| **Bagian 2** | Walkthrough lengkap alur website (dibuat terpisah) |
| **File** | Komposisi `video/promo-1/index.html`; hasil render `video/out/promo-1.mp4` (tidak masuk git) |

---

## 1. Apa yang diambil dari video referensi

### Referensi A: iklan "Panggil" (headphone oranye vs hitam, 40 detik)

Gaya ini yang menjadi **dasar** video LABAMAX: bersih, data-driven, satu warna aksen.

| Yang diamati | Cara dipakai di LABAMAX |
|---|---|
| Latar terang polos (krem), satu warna aksen (oranye), hitam untuk teks | Latar *paper* `#F3F6FA` / *frost* `#E6F0FA`, aksen **electric** `#087DC1`, teks *midnight* `#080F1E` |
| Angka besar menghitung naik dengan ease-out ("901.669 → 1.000.000") | Hook "Pesanan bulan ini 0 → 1.240", lalu harga yang turun ke Rp 3.575 |
| Pertanyaan besar dengan garis bawah coretan tangan ("Which color would you stock?") | "Tapi untungnya berapa?" dan "modal turun." diberi garis bawah yang digambar |
| Ikon-ikon menyatu jadi logo, lalu wordmark muncul | Ikon tag/labu/kotak (tiga alat) menyatu jadi logo LABAMAX, lalu wordmark di-wipe |
| Diagram kabel warna-warni: *Your AI agent → Panggil → Sales data* | *Harga & modal → LABAMAX → laba per kanal* |
| Search bar mengetik, ikon sumber muncul di bawah saat diketik | Input "Batik Tulis Lokal · harga Rp 90.000 · modal Rp 62.000", chip kanal muncul satu-satu |
| Bar race dua baris dengan angka berjalan | Laba per kanal (Tokopedia/Shopee/QRIS) dan margin eceran vs patungan |
| Selingan layar gelap untuk satu angka besar ("3× as many sold") | "4,4%" dan "5,2×" di layar gelap |
| Kartu produk terbang masuk lalu settle dengan rotasi kecil | Tiga screenshot aplikasi di scene "Tiga alat" |
| Tombol CTA lalu circle wipe hitam ke end card | "Coba gratis ↗", lalu lingkaran gelap membesar dari tombol panah ke end card |
| Label kecil "Sample data" di pojok | "Contoh produk · dihitung mesin LABAMAX" |
| Logo kecil di kiri atas pada scene data | `brand-mini` Labamax di scene data |

### Referensi B: launch video maksimalis (gradien neon, karakter, terowongan review)

Hanya **dua ide** yang diambil supaya tetap selaras dengan brand LABAMAX yang tenang:

- **Satu angka per layar dengan grafik batang sederhana** (adegan "3×" di video B). Dipakai untuk "5,2×".
- **Massa orang sebagai titik/karakter** (adegan "Your customers are 3 people"). Dipakai sebagai 300 titik pembeli di Lab Simulasi.

Yang **tidak** diambil: gradien neon, terowongan kartu, split-flap, dan karakter 3D. Semuanya terlalu ramai untuk produk keuangan UMKM dan bertabrakan dengan palet biru LABAMAX.

---

## 2. Bahasa visual

### Warna

| Token | Hex | Dipakai untuk |
|---|---|---|
| midnight | `#080F1E` | Teks utama, latar scene gelap, tombol |
| electric | `#087DC1` | **Satu-satunya aksen**: kata kunci, angka pemenang, garis bawah |
| glacier | `#72B9E7` | Aksen kedua, garis di layar gelap |
| ice | `#C5F3F8` | Teks aksen di layar gelap |
| paper / frost | `#F3F6FA` / `#E6F0FA` | Latar terang. **Selang-seling** tiap scene supaya push terlihat |
| caution / profit / loss | `#E9A23B` / `#16A67A` / `#E25563` | Hanya untuk data (diskon, hemat, coretan harga) |

Aturan: maksimal **satu kata atau angka biru per kalimat**. Kalau semua biru, tidak ada yang menonjol.

### Tipografi

- **Poppins 800**, tracking -0,04 s/d -0,06em untuk headline dan angka besar (150–300 px).
- **Poppins 600** untuk label dan chip (26–40 px).
- **IBM Plex Mono** hanya untuk label kecil teknis ("kenalan sama", "KLOTER · BANYUMANIK").
- Angka selalu `tabular-nums` supaya tidak goyang saat counter berjalan.
- Format angka Indonesia: `Rp 90.000`, `4,4%`, `Rp 2,82 jt`, `5,2×`.

### Layout

- Safe area 150 px kiri/kanan, 56 px atas/bawah (aman untuk overlay YouTube atau proyektor).
- Satu ide per layar. Teks on-screen maksimal **7 kata** per baris besar.
- Data selalu punya label sumber kecil di kanan bawah.

---

## 3. Kamus animasi

Semua gerakan memakai tiga kurva ini. Jangan menambah kurva baru.

| Kurva | Nilai | Untuk |
|---|---|---|
| **out-expo** | `cubic-bezier(0.16, 1, 0.3, 1)` | Elemen masuk: cepat di awal, mendarat halus |
| **in-out (io)** | `cubic-bezier(0.76, 0, 0.24, 1)` | Transisi antar scene, wipe, garis |
| **spring** | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Pop: chip, ikon, badge (sedikit overshoot) |

| Nama | Durasi | Gerakan | Dipakai di |
|---|---|---|---|
| `rise` | 0,8 s | Naik 44 px + fade | Label, kalimat pendukung |
| `maskUp` | 0,8 s | Kata naik dari balik garis dasar, stagger 0,1 s per kata | Headline besar |
| `blurIn` | 1 s | Blur 22 px → tajam + scale 1,06 → 1 | Kalimat pembuka ("Laris, sih.") |
| `pop` | 0,6 s | Scale 0,4 → 1 (spring) | Chip, ikon, toast, badge |
| `draw` | 0,7 s | Garis tergambar kiri → kanan | Garis bawah, kabel, coretan harga |
| `grow` | 0,6–1,6 s | Lebar bar 0 → nilai | Bar race, stacked bar |
| counter | 1,4–2,6 s | Angka berjalan (ease out-expo) | Semua angka besar |
| typing | 30 karakter/s | Ketik + caret berkedip | Search bar Studio Harga |
| `fly` | 1,1 s | Terbang dari bawah dengan rotasi ±16° lalu settle di ±3° | Kartu screenshot |
| **push** | 0,65 s | Scene lama keluar, scene baru masuk dari kanan/bawah | Transisi utama |
| **wipe** | 0,6–0,7 s | Scene baru dibuka dari tepi kanan | Pindah ke bab baru |
| **zoom-through** | 0,6 s | Scene membesar 7× dan fade | Dari diagram masuk ke fitur |
| **circle wipe** | 1 s | Lingkaran gelap membesar dari tombol CTA | Ke end card |

### Ritme

- Panjang scene 3–6 detik, dan scene data 8–10 detik.
- Scene berikutnya mulai **0,6 detik sebelum** scene sebelumnya selesai (overlap = durasi push).
- Konten scene baru mulai 0,15–0,25 detik setelah push dimulai, supaya ikut terbawa masuk.
- Selang-seling **terang dan gelap** setiap 2–3 scene untuk napas: 4,4% (gelap), 5,2× (gelap), end card (gelap).

---

## 4. Storyboard

Semua angka berasal dari mesin LABAMAX untuk produk demo **Batik Tulis Lokal, Rp 90.000, Tokopedia**, sama dengan aplikasi dan pitch deck.

| # | Waktu | Visual & teks on-screen | Animasi | Transisi keluar |
|---|---|---|---|---|
| 1 | 0:00–0:05 | **Hook "laris"**: "Pesanan bulan ini **1.240**", kain batik kawung biru dengan label Rp 90.000, tiga toast "Pesanan baru" | Counter 0 → 1.240, kain terbang dan melayang, toast pop | Push kiri |
| 2 | 0:05–0:10 | "Laris, sih." / "Tapi untungnya **berapa?**" | Blur-in, mask per kata, garis bawah tergambar | Zoom-out blur |
| 3 | 0:10–0:19 | **Struk**: "Dari harga jual Rp 90.000" lalu enam potongan muncul satu-satu, angka turun ke **Rp 3.575** | Tiap 0,9 s satu baris rise, stacked bar bertambah, angka turun | Push atas |
| 4 | 0:19–0:23 | Gelap: **4,4%** "jadi laba bersih. Sisanya habis di potongan dan modal." | Counter 100% → 4,4%, cincin menyusut | Fade |
| 5 | 0:23–0:27 | "kenalan sama", lalu tiga ikon alat menyatu jadi logo, lalu **LABAMAX**. "Cek laba bersih sebelum pasang harga." | Pop, converge, logo pop, slide dan wipe wordmark | Push kiri |
| 6 | 0:27–0:33 | Diagram: Harga & modal → LABAMAX → Tokopedia Rp 3.575 · Shopee Rp 7.220 · QRIS Rp 18.433. "Semua potongan tiap kanal, **dihitung otomatis.**" | Kabel tergambar, node pop | Zoom-through |
| 7 | 0:33–0:36 | **Studio Harga**: search bar mengetik produk, chip kanal muncul | Typing, chip pop, tombol ditekan | Push atas |
| 8 | 0:36–0:40 | "Laba bersih per kain": bar race 3.575 / 7.220 / 18.433. "Produk sama. Kanal beda. Laba beda." | Bar grow dan counter bersamaan | Push kiri |
| 9 | 0:40–0:44 | Gelap: **5,2×** "laba lewat QRIS dibanding jual di Tokopedia", dua batang vertikal | Counter, batang tumbuh | (ditutup wipe) |
| 10 | 0:44–0:47 | **Lab Simulasi**: "Naik harga, pembeli **kabur?**" | Wipe masuk, mask per kata | Push kiri |
| 11 | 0:46–0:54 | 300 titik pembeli. Harga Rp 90.000 → Rp 104.143, pembeli 300 → 200, total laba Rp 1,07 jt → **Rp 2,82 jt**. Badge "2,6× total laba, dengan pembeli lebih sedikit" | Titik muncul, titik yang pergi jadi abu-abu, tiga counter terhubung | Push kiri |
| 12 | 0:54–0:57 | **Patungan Grosir**: "Beli bareng, **modal turun.**" | Mask dan garis bawah | Push atas |
| 13 | 0:56–1:04 | Kartu kloter Banyumanik: avatar bergabung, 160/200 meter, ~~Rp 52.000~~ → **Rp 36.500**/meter (−30%). Margin eceran 4,4% vs patungan **23,6%**. "Harga jual tetap Rp 90.000." | Pop avatar, progress bar, coretan, bar race | Zoom-out |
| 14 | 1:04–1:10 | "Tiga alat. **Satu aplikasi web.**" Tiga screenshot aplikasi | Mask, kartu terbang dan settle | Push kiri |
| 15 | 1:10–1:15 | "Cek dulu, **baru pasang harga.**", tombol "Coba gratis ↗" | Mask, CTA pop, panah berputar, tombol ditekan | Circle wipe |
| 16 | 1:15–1:21 | Gelap: logo dan **LABAMAX**, "Laris **belum tentu** untung." (stabilo biru), "Techcomfest 2027 · Web Application" | Pop, wipe, stabilo, fade ke hitam | — |

---

## 5. Audio (ditambahkan saat editing, misalnya di CapCut atau Premiere)

Video hasil render **belum ada suaranya**. Tambahkan:

**Musik**: instrumental *upbeat minimal* (piano/pluck + beat ringan), **112–124 BPM**, bebas royalti (YouTube Audio Library, Pixabay Music, atau Epidemic kalau punya lisensi).
- 0:00–0:19: tenang, hanya beat dan pluck.
- 0:19 (layar 4,4%): musik turun atau berhenti sesaat untuk menekankan angka.
- **0:23 (logo LABAMAX): drop**, musik masuk penuh.
- 1:15 (end card): musik selesai dengan satu nada akhir, lalu fade 1 detik.

**SFX** (volume -18 s/d -24 dB, jangan menutupi musik):

| Waktu | SFX |
|---|---|
| Setiap push/wipe | *whoosh* pendek (≤ 0,3 s) |
| Counter berjalan (0:00, 0:10–0:16, 0:19, 0:36, 0:40, 0:48, 0:57) | *tick* halus |
| Toast, chip, badge pop | *pop* atau *bubble* kecil |
| 0:33 typing | ketikan keyboard |
| 0:35 dan 1:14 tombol ditekan | *click* |
| 1:15 circle wipe | *swoosh* rendah |

**Voice-over (opsional)**. Kalau dipakai, cukup satu kalimat per bab dan biarkan teks on-screen yang bercerita:
1. "Tokomu laris. Tapi berapa yang benar-benar jadi untung?"
2. "Dari sembilan puluh ribu, yang tersisa cuma tiga ribu lima ratus."
3. "Kenalan sama LABAMAX."
4. "Cek laba bersih tiap kanal, uji harga ke tiga ratus pembeli, dan beli bahan bareng UMKM sekitar."
5. "Cek dulu, baru pasang harga."

---

## 6. Aturan konten dan kejujuran

- Semua angka **dihitung oleh mesin LABAMAX** dari produk demo. Kalau tarif atau preset berubah, cek ulang angka di file komposisi (konstanta `SWEEP` dan teks baris potongan).
- Produk di video adalah **contoh** dan diberi label "Contoh produk".
- Avatar kloter (SW, DP, RH, AF) adalah inisial fiktif. **Jangan** mengklaim jumlah pengguna, testimoni asli, atau logo mitra sebelum ada datanya.
- Nama kanal (Tokopedia, Shopee, QRIS) hanya ditulis sebagai teks. **Jangan** memakai logo resmi mereka.

---

## 7. Cara preview, mengubah, dan render

```bash
npm run dev                                  # lalu buka http://localhost:5173/video/promo-1/
```
- Preview: Spasi untuk play/pause, ←/→ untuk loncat 1 detik, slider untuk scrub, dan **F** atau tombol ⛶ untuk layar penuh. Kontrol otomatis hilang saat video diputar.
- **Mengubah timing**: tiap `<section class="scene">` punya `data-s` (mulai) dan `data-e` (selesai) dalam detik. Elemen di dalamnya memakai `--d` (delay relatif terhadap awal scene).
- **Mengubah teks**: langsung edit di HTML. Angka berjalan ada di atribut `data-count="dari,ke"`.

Render ke MP4 (butuh Google Chrome dan ffmpeg: `brew install ffmpeg`):
```bash
BASE=http://localhost:5173 node video/render.mjs promo-1                  # -> video/out/promo-1.mp4
BASE=http://localhost:5173 node video/render.mjs promo-1 --stills 3,20,75  # cek frame tertentu
```
Render 81 detik memakan sekitar 2 menit. Hasilnya identik di mesin mana pun karena setiap frame di-*seek*, bukan direkam real-time.

---

## 8. Checklist sebelum upload

- [ ] Musik dan SFX sudah ditambahkan, dengan drop di 0:23
- [ ] Loudness musik sekitar -14 LUFS (standar YouTube), dan tidak ada SFX yang clipping
- [ ] Angka cocok dengan aplikasi (buka Studio Harga dengan preset Batik Tulis Lokal)
- [ ] Tidak ada typo, dan format angka Indonesia (titik ribuan, koma desimal)
- [ ] Tonton sekali tanpa suara: cerita tetap bisa dipahami dari teks on-screen
- [ ] Ekspor 1080p30 H.264. Thumbnail: frame 0:19 (4,4%) atau 1:16 (end card)
