# LABAMAX — Product & Engineering Specification

**Project:** `LABAMAX` — Platform Proteksi Margin Kanal & Patungan Kloter MOQ Grosir untuk UMKM & Ekonomi Kreatif Indonesia
**Event:** Techcomfest 2027 — Web Application Competition (Sub-Theme 2: Economy & Digital Empowerment, SDG 8)
**Deliverables:** Live Hosted Web App · Public Single GitHub Monorepo · Demo Video (Google Drive)

---

## 1. Overview & Problem Statement

Indonesian UMKM and creative-economy (*ekraf*) sellers face a two-sided profit squeeze:
1. **Upstream HPP Squeeze (High Wholesale MOQ):** Factories and wholesalers enforce high Minimum Order Quantities (e.g., 1,000 printed cups or 50 kg of raw materials). Because >98% of Indonesia's 64M+ UMKMs are micro-businesses with tight capital and storage (KemenkopUKM, BPS & BI), they are forced to buy retail at **30%–60% higher unit cost**.
2. **Downstream Marketplace Fee Squeeze:** Stacked marketplace commissions, dynamic service fees, shipping subsidies, PPh Pasal 22 withholding, and flash-sale promos silently push net unit profit negative even when gross revenue looks healthy.

**`LABAMAX`** closes the entire profit loop inside **3 connected zero-login tabs** (`Studio Harga` → `Lab Simulasi` → `Patungan Grosir`), running 100% client-side with deterministic integer-Rupiah math:
1. **Pilar 1 — `Studio Harga` (Progressive Disclosure Diagnosis + Bulk Audit):**
   - **Guided 3-Input Start (`HPP → Target/Harga Jual → Kanal`):** Keeps the initial screen clean (never feels like a tax form); Promo Stack & custom channel fees sit inside collapsible panels/drawers.
   - **Promo Stack Waterfall & `ROAS Floor` (Max Ad-Spend):** Toggles for *Diskon Coret (%)*, *Voucher Toko (Rp)*, *Gratis Ongkir XTRA*, *Komisi Affiliate (%)*, *Insentif SAPA UMKM (Permen UMKM No. 3/2026 — -50% Biaya Layanan)*, and *Mode Bundling (1×/2×/3×)*. Computes exact **ROAS Floor** (`hargaSetelahPromo / labaBersih`) so sellers immediately see if paid ads will bleed money (e.g., *"Sisa margin Rp 2.100 → butuh ROAS 36× (Mustahil!)"*).
   - **Fail-Closed Margin Guardrail + Inline HPP Rescue:** Blocks loss-making promos with exact **Harga Minimum Aman** and surfaces a contextual **`Turunkan HPP via Patungan Grosir`** button.
   - **Bulk Catalog Margin Audit (`Mode Banyak SKU`):** Client-side CSV upload (plus 1-click **`Muat Contoh Katalog 12 SKU`**) scanning all SKUs in `< 5 ms` into **Merah (Rugi)**, **Kuning (Tipis)**, and **Hijau (Aman)**, with downloadable CSV containing **`Harga Baru Aman`**.
2. **Pilar 2 — `Lab Simulasi` (Stress-Test):**
   - **Material Cost-Shock Ripple Simulator:** Enter a shared raw-material price shock (e.g., *"Susu UHT & Cup naik 15%"*) and watch the deterministic ripple effect across all linked menu/catalog SKUs, flagging which products breach margin first with a direct CTA to `Patungan Grosir`.
   - **Deterministic Before-vs-After Real-Case Impact + 300-Buyer Cohort Simulator:** Compares **Skenario A (Beli Eceran)** vs. **Skenario B (Patungan Kloter MOQ + SAPA UMKM)** over monthly order volume (Rp gain + BEP unit drop), paired with the 60-fps animated 300-buyer canvas, optimal price sweep, and **P10 (Hari Sepi) / P50 (Normal) / P90 (Ramai)** risk bands.
3. **Pilar 3 — `Patungan Grosir` (Micro-UMKM MOQ Group-Buying / HPP Booster):**
   - Browse active Semarang district MOQ kloters with live quota progress bars (`750/1.000 pcs`), deadline timers, and an instant **Retail vs. Patungan Savings Slider**.
   - Joining a kloter (zero-login `<dialog>` with pre-filled synthetic demo store name/placeholder WA) locks a **30% DP Commitment**, auto-generates a **Rekap Tagihan & Titik Ambil (Drop Point)** at 100% quota, and **1-click applies the lower wholesale HPP straight back into `Studio Harga`** (showing exact margin lift e.g. `4% → 18%`).

---

## 2. Hard Constraints & Quality Bar

- **Single Public Monorepo:** All UI, pure domain engine, seed presets, and unit tests live in one repository.
- **Custom UI Only:** Build all UI components from scratch with Tailwind CSS (`lucide-react` and `recharts` permitted; no pre-built admin or landing templates).
- **Zero Login Wall:** Opens straight into the interactive studio with pre-loaded Indonesian presets.
- **Zero Backend Failure Surface:** 100% client-side static edge app (`localStorage` persistence with safe in-memory fallback + 1-click `Reset Demo`).
- **Performance & Hygiene Targets:**
  - Zero console errors, zero hydration mismatches, zero broken images/SVGs.
  - Chrome Lighthouse **Performance ≥ 95**, **Accessibility ≥ 95**, **Best Practices ≥ 95**.
  - Full responsive parity across **375px mobile** and **1440px desktop**.
- **Evidence Honesty:** Display a clear, concise methodology note explaining that channel fee presets reflect public 2026 Indonesian marketplace structures (user-editable) and the 300-buyer engine is a deterministic sensitivity simulator rather than a sales guarantee.

---

## 3. Tech Stack & Strict Architecture

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | React 19 + TypeScript (`strict: true`) + Vite | Fast static build, clean TypeScript safety, zero SSR hydration overhead. |
| **Styling** | Tailwind CSS + semantic CSS custom properties | Custom editorial commerce aesthetic with WCAG AA contrast tokens. |
| **Visualization & Icons** | HTML5 Canvas (60-fps 300-buyer particle funnel) + `recharts` (animated Evil Charts-style margin & optimal-price curves) + `lucide-react` | Tactile visual simulation paired with crisp, honest financial charts. |
| **Routing** | Client-side router with static SPA fallback (or hash routing) | Prevents 404s on direct route refreshes on static edge hosting. |
| **Testing** | `vitest` | 40+ fast deterministic unit tests proving integer-Rupiah & simulation correctness. |
| **Persistence** | `localStorage` (`labamax_v1`) + memory fallback | Persists custom SKUs & channel fee overrides with 1-click `Reset Demo`. |
| **Deployment** | **Cloudflare Workers Static Assets** (`cf` CLI) | Sub-1s global edge CDN, zero cold starts, Rp 0 free tier. |

### Strict One-Way Directory Boundaries
```text
labamax/
├── src/
│   ├── lib/
│   │   ├── core/                     # PURE TypeScript ONLY (zero React, DOM, or window imports)
│   │   │   ├── types.ts              # Canonical SKU, Channel, Guardrail, Persona & Simulation types
│   │   │   ├── channel-fees.ts       # Integer-Rupiah fees, Promo Stack waterfall, ROAS Floor & Safe Minimum Price
│   │   │   ├── guardrail.ts          # Fail-closed margin floor checks & campaign risk diagnostics
│   │   │   ├── bulk-audit.ts         # Client-side Bulk CSV Catalog parser, batch margin auditor & fixed CSV exporter
│   │   │   ├── material-shock.ts     # Shared-ingredient cost-shock ripple simulator across linked menu/catalog SKUs
│   │   │   ├── buyer-simulator.ts    # Deterministic Before-vs-After real-case simulator + 300-buyer stress-test
│   │   │   ├── kloter-engine.ts      # Deterministic MOQ quota math, savings calculator, 30% DP split & auto drop-point recap
│   │   │   ├── csv-export.ts         # RFC4180 Pricing Strategy CSV exporter
│   │   │   └── __tests__/            # Vitest unit test suite (70+ deterministic tests)
│   │   │       ├── channel-fees.test.ts
│   │   │       ├── guardrail.test.ts
│   │   │       ├── bulk-audit.test.ts
│   │   │       ├── material-shock.test.ts
│   │   │       ├── buyer-simulator.test.ts
│   │   │       ├── kloter-engine.test.ts
│   │   │       └── csv-export.test.ts
│   │   └── storage/
│   │       └── demo-store.ts         # localStorage persistence, presets, kloter state & resetDemo()
│   ├── data/
│   │   ├── channel-rules.json        # Editable 2026 Indonesian channel fee configurations
│   │   ├── sku-presets.json          # 3 realistic Indonesian UMKM/Ekraf SKU presets
│   │   └── kloter-catalog.json       # 4 active Semarang district MOQ kloters linked to SKU presets
│   ├── components/
│   │   ├── Navbar.tsx                # Compact non-sticky header (Ringkasan, Studio Margin, Kloter MOQ, Simulasi, Reset)
│   │   ├── PresetSelector.tsx        # Quick switch between Batik Craft, Kedai Kopi, Hampers, or Custom SKU
│   │   ├── GuidedStepBar.tsx         # 3-step guided indicator (1. HPP Eceran → 2. Target Harga → 3. Analisis & Kloter)
│   │   ├── ControlPanel.tsx          # Guided HPP & pricing controls + SAPA UMKM & Bundling toggles
│   │   ├── GuardrailBanner.tsx       # Fail-closed status + "Terapkan Harga Aman" + inline "Hemat HPP via Kloter" CTA
│   │   ├── ChannelComparisonGrid.tsx # Side-by-side 4-channel net-profit cards + exact Rp deduction breakdown
│   │   ├── KloterCard.tsx            # Active MOQ batch card with progress bar, deadline & instant savings slider
│   │   ├── OpenKloterDialog.tsx      # Native <dialog> to open a new collective MOQ batch
│   │   ├── KloterRecapDialog.tsx     # Native <dialog> showing 30% DP commitment, member bill recap & Drop Point at 100%
│   │   ├── BuyerSwarmCanvas.tsx      # 60-fps HTML5 Canvas + Before-vs-After Eceran vs. Kloter monthly profit impact
│   │   ├── OptimalPriceChart.tsx     # Recharts curve showing Net Profit vs. Selling Price across price sweep
│   │   ├── ChannelFeeDrawer.tsx      # Native <dialog> allowing sellers to customize channel fee % live
│   │   └── PrintStrategyReport.tsx   # Clean @media print "Laporan Strategi Harga & Kloter UMKM"
│   ├── pages/
│   │   ├── LandingPage.tsx           # Product-first landing with interactive Rp 90.000 fee-squeeze & Kloter preview
│   │   ├── MarginStudioPage.tsx      # Guided 3-step workspace: HPP → Target Harga → Kanal & Kloter Rescue
│   │   ├── KloterPage.tsx            # Active Semarang MOQ Kloter catalog, instant savings slider, DP & auto-recap
│   │   └── BuyerSimPage.tsx          # Deterministic Before-vs-After Real-Case Impact + 300-buyer stress-test view
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css                     # Semantic tokens, Plus Jakarta Sans + JetBrains Mono, tabular-nums, @media print
├── public/
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 4. Core Domain Specifications (`src/lib/core/`)

### 4.1 Integer-Rupiah Channel Fee Engine (`channel-fees.ts`)
All monetary values are stored and calculated as **integer Rupiah (`Math.round`)**—never floating-point currency accumulation.

Inputs (`SkuInput`): `name`, `category`, `hppBahan` (COGS), `biayaKemasan`, `biayaOperasionalUnit`, `hargaJual`, `diskonPromoPct` (`0–50`), `kenaikanBahanPct` (`0–40`), `targetMarginPct` (`5–50`), `bundleQty` (`1 | 2 | 3`), `sapaUmkmVerified` (boolean — applies 50% variable service-fee discount under Permen UMKM No. 3/2026 on eligible marketplace channels), `enableFoodChannel` (boolean).

Effective figures (per order of `bundleQty` units):
- `effectiveHpp = (Math.round(hppBahan * (1 + kenaikanBahanPct / 100)) + biayaKemasan + biayaOperasionalUnit) * bundleQty`
- `hargaSetelahPromo = Math.round(hargaJual * bundleQty * (1 - diskonPromoPct / 100))`
- When `sapaUmkmVerified === true`, multiply variable marketplace commission/service percentages on Tokopedia/TikTok Shop and Shopee by `0.5` (50% cut per Permen UMKM No. 3/2026) and display an explicit `"Hemat Insentif SAPA UMKM (-50%)"` line in `breakdown[]`.

Default 2026 Indonesian channel fee rules (`channel-rules.json`, all user-editable):
1. **Tokopedia / TikTok Shop:** `9%` platform commission + `8%` dynamic service fee (capped at `Rp 60.000` per item) + `Rp 1.250` fixed order fee + `0.5%` PPh Pasal 22 withholding.
2. **Shopee:** `8%` admin fee + `4.5%` Gratis Ongkir XTRA (capped at `Rp 40.000`) + `Rp 1.250` fixed order fee + `0.5%` PPh Pasal 22 withholding.
3. **GoFood / ShopeeFood:** `20%` commission + `Rp 1.000` platform fee *(highlighted for F&B presets)*.
4. **Jual Langsung (WhatsApp / Direct QRIS):** `0%` platform commission + `0.7%` QRIS MDR.

Per channel, return: `hargaSetelahPromo`, `breakdown[]` (labeled integer Rupiah deductions), `totalPotongan`, `labaBersih` (`hargaSetelahPromo - totalPotongan - effectiveHpp`), `marginPct`, and **`hargaAmanMinimum`** (computed deterministically via exact inverse formula / binary search so selling at `hargaAmanMinimum` guarantees `marginPct >= targetMarginPct` after promo & all channel fees!).

### 4.2 Fail-Closed Margin Guardrail (`guardrail.ts`)
Evaluate every active channel against `targetMarginPct`:
- `labaBersih <= 0` → **`RUGI_KRITIS`** (Fail-closed block: *"Promo ini menyebabkan rugi Rp X per unit!"*)
- `0 < marginPct < targetMarginPct` → **`MARGIN_TIPIS`** (Amber warning: below seller floor)
- `marginPct >= targetMarginPct` → **`AMAN`** (Green healthy margin)

Provide a 1-click recommendation object (`recommendedSafePrice`, `savingsPer100Units`) so the UI can offer **`Terapkan Harga Aman (Rp ...)`**.

### 4.3 Deterministic 300-Buyer Simulator (`buyer-simulator.ts`)
- Uses a pure deterministic seeded PRNG (`mulberry32(seed)`) so identical inputs always produce identical reproducible outputs (100% unit-testable!).
- Generates **300 buyer personas** across 4 cohorts with explicit willingness-to-pay (`wtp`) distributions relative to category reference price:
  1. **Mahasiswa / Sensitif Harga (35%):** `wtp` centered at `0.85x–1.02x` reference price; strong promo sensitivity.
  2. **Pemburu Promo & Flash Sale (30%):** converts strongly when `diskonPromoPct >= 10%` and price ≤ `1.08x`.
  3. **Pelanggan Loyal (20%):** tolerates up to `1.22x` reference price; prefers direct channel trust.
  4. **Pembeli Hadiah / Impulsif (15%):** tolerates up to `1.35x` reference price; lower promo sensitivity.
- Each buyer evaluates `hargaSetelahPromo` + `diskonPromoPct` → classified into **`BELI`** (converted), **`TUNGGU_PROMO`** (within 12% of WTP), or **`BATAL_MAHAL`** (exceeds WTP).
- Also runs a **15-point Price Sweep** (`0.7x` to `1.5x` of reference price) to compute the exact **Optimal Selling Price** that maximizes *Total Net Rupiah Profit* (`convertedBuyers * labaBersih`) rather than vanity gross revenue, plus a **25-trial seeded Monte Carlo band** returning **P10 (Hari Sepi)**, **P50 (Normal)**, and **P90 (Ramai)** net profit percentiles in `<2 ms`.

### 4.4 Seeded Indonesian UMKM Presets (`sku-presets.json`)
1. **Default Preset — Kemeja / Kain Batik Tulis Lokal (`Rp 90.000`):** `hppBahan: Rp 52.000`, `biayaKemasan: Rp 5.500`, `biayaOperasionalUnit: Rp 4.500`, `diskonPromoPct: 10%`, `targetMarginPct: 20%` — immediately exposes Tokopedia's ~`Rp 16.550` stacked fee squeeze versus Direct sales!
2. **Preset 2 — Kopi Susu Gula Aren 250ml (`Rp 28.000`):** `hppBahan: Rp 11.500`, `biayaKemasan: Rp 2.500`, `biayaOperasionalUnit: Rp 2.000`, `diskonPromoPct: 20%` — exposes how a 20% GoFood promo silently turns net margin negative!
3. **Preset 3 — Hampers Kue Kering Rumahan (`Rp 145.000`):** `hppBahan: Rp 82.000`, `biayaKemasan: Rp 14.000`, `biayaOperasionalUnit: Rp 6.000`, `diskonPromoPct: 5%` — demonstrates healthy direct/marketplace balance until raw-material inflation (`+25%`) hits.

### 4.5 Kloter Patungan MOQ Engine (`kloter-engine.ts`) & Catalog (`kloter-catalog.json`)
Pure deterministic integer-Rupiah group-purchasing logic:
- Each `KloterBatch` has: `id`, `namaBarang`, `kategori`, `kecamatan` (e.g., `Tembalang`, `Banyumanik`, `Pedurungan`), `supplierName`, `satuan`, `moqTarget`, `currentJoinedQty`, `hargaEceranUnit`, `hargaGrosirUnit`, `dpPercent` (default `30`), `deadlineIso`, `dropPointAddress`, `linkedPresetId`, `hppTargetField` (`'hppBahan' | 'biayaKemasan'`), and `participants[]` (`{ namaUsaha, qty, dpPaidRp, sisaTagihanRp }`).
- **Instant Savings Calculator (`calculateKloterSavings(batch, desiredQty)`):** Returns `totalEceranRp`, `totalGrosirRp`, `totalHematRp`, `hematPct`, `dpKomitmenRp` (`Math.round(totalGrosirRp * dpPercent / 100)`), `sisaTagihanRp`, and `projectedFillPct`.
- **Join Kloter (`joinKloter(batch, participantName, qty)`):** Caps `qty` cleanly to remaining MOQ capacity, appends participant with exact 30% DP commitment, updates `currentJoinedQty`, and transitions `status` from `'TERBUKA'` → `'KUOTA_PENUH'` at 100%.
- **Auto Bill & Drop-Point Recap (`generateKloterRecap(batch)`):** Produces structured billing summary (total batch value, total DP collected, remaining balance per participant, and pickup drop-point schedule) ready to inspect in `KloterRecapDialog` or print.
- **Closed-Loop HPP Bridge (`applyKloterToSku(sku, batch)`):** Deterministically updates the matching `hppBahan` or `biayaKemasan` on the active SKU using `batch.hargaGrosirUnit` and stores `activeKloterApplied` metadata so Margin Studio and Real-Case Simulator immediately display the exact **Before (Eceran) vs. After (Kloter MOQ)** margin jump!
- **4 Seeded Semarang Kloters (`kloter-catalog.json`):**
  1. *Cup Sablon 16oz + Tutup (Kec. Tembalang)* — `750 / 1.000 pcs` (`Rp 2.500 → Rp 1.450/pcs`, `-42%`, linked to **Kopi Susu** `biayaKemasan` — joining `250 pcs` hits **100% quota** immediately!).
  2. *Kain Primisima & Pewarna Batik (Kec. Banyumanik)* — `160 / 200 meter` (`Rp 52.000 → Rp 36.500/unit`, `-30%`, linked to **Batik Tulis** `hppBahan` — joining `40` hits **100%**!).
  3. *Box Hardbox Hampers + Pita Custom (Kec. Pedurungan)* — `220 / 300 box` (`Rp 14.000 → Rp 8.400/box`, `-40%`, linked to **Hampers Kue** `biayaKemasan`).
  4. *Biji Kopi Arabika-Robusta House Blend 50kg (Kec. Semarang Selatan)* — `38 / 50 kg` (`Rp 11.500 → Rp 7.800/porsi`, `-32%`, linked to **Kopi Susu** `hppBahan`).

### 4.6 Before-vs-After Real-Case Impact (`buyer-simulator.ts` Extension)
- Add `compareEceranVsKloter(baselineSku, kloterSku, channelRule, monthlyOrders = 300)` returning exact deterministic monthly comparison: `labaBulananEceran`, `labaBulananKloter`, `tambahanLabaBulanan`, `bepUnitEceran`, `bepUnitKloter`, and `marginGainPct`—grounding `/simulasi` in concrete UMKM numbers alongside the 300-buyer visual canvas and P10/P50/P90 risk band.

### 4.7 Promo Stack Waterfall & ROAS Floor (`channel-fees.ts` Extension)
Extend `SkuInput` with optional `promoStack`: `{ voucherTokoRp: number, affiliatePct: number, gratisOngkirXtra: boolean }`.
- Waterfall deduction order: `hargaSetelahDiskonCoret = Math.round(hargaJual * bundleQty * (1 - diskonPromoPct / 100))` → subtract `voucherTokoRp` → compute channel commission + dynamic fee + optional `gratisOngkirXtra` + `affiliatePct` on net selling price + fixed order fee + PPh 22.
- Compute **`maxAdSpendRp = Math.max(0, labaBersih)`** and **`roasFloor`**: if `labaBersih <= 0` → `null` (`"Tidak Layak Iklan"`), else `Number((hargaSetelahPromo / labaBersih).toFixed(1))` (flag `roasWarning = roasFloor > 12` as *"ROAS terlalu tinggi / berisiko boncos"*).

### 4.8 Bulk Catalog Margin Audit (`bulk-audit.ts`)
- Pure RFC4180 CSV parser accepting columns `sku,nama_produk,kategori,hpp_modal,harga_jual,diskon_pct` (plus 1-click seeded 12-SKU sample catalog `public/sample-katalog-umkm.csv` covering skincare, fashion, F&B, and craft).
- Runs `calculateChannelMargin()` across every SKU for the selected channel, classifying each row into `RUGI_KRITIS` (Merah), `MARGIN_TIPIS` (Kuning), or `AMAN` (Hijau), and returns summary counts + `exportFixedCatalogCsv()` with an added **`Harga Baru Aman (Rp)`** column ready to re-upload to Seller Center.

### 4.9 Material Cost-Shock Ripple Simulator (`material-shock.ts`)
- Models a realistic 5-item linked UMKM menu/catalog (e.g., *Kopi Susu Gula Aren*, *Matcha Latte*, *Es Kopi Klepon*, *Americano*, *Croissant Bundling*) mapped to shared raw ingredients (`susu_uht`, `biji_kopi`, `cup_sablon`, `gula_aren`) with exact per-cup cost weights.
- Given a shock percentage per ingredient (e.g., `susu_uht: +15%`, `cup_sablon: +15%`), deterministically recalculates every menu item's new HPP, new GoFood/Shopee margin, marks which SKUs breach into Kuning/Merah first, and links directly to matching `Patungan Grosir` kloters that offset the shock.

---

## 5. Visual Design System & UX Rules

- **Aesthetic Direction:** *Craft & Commerce Studio* — warm, tactile, crisp Indonesian financial precision. **Zero** purple-blue AI gradients, zero glowing blobs, zero stock illustrations.
- **Semantic Color Tokens (`src/index.css`):**
  - Surfaces & Text: `--bg-ground: #FAF9F6`, `--bg-surface: #FFFFFF`, `--bg-subtle: #F3F2EE`, `--ink-primary: #0F172A`, `--ink-secondary: #475569`, `--border-subtle: #E5E7EB`
  - Primary Accent: `--accent: #047857` (Deep Nusantara Emerald), `--accent-hover: #065F46`
  - Status Badges (all WCAG AA ≥ 4.5:1):
    - `AMAN` / `BELI`: `#166534` on `#DCFCE7`
    - `MARGIN_TIPIS` / `TUNGGU_PROMO`: `#92400E` on `#FEF3C7`
    - `RUGI_KRITIS` / `BATAL_MAHAL`: `#991B1B` on `#FEE2E2`
- **Typography:** `Plus Jakarta Sans` (headings/UI) + `JetBrains Mono` with `font-variant-numeric: tabular-nums` on **every** Rupiah figure, percentage, and buyer counter.
- **Interaction & Craft Rules:**
  - **Product-First Landing Page:** Hero features a live interactive mini-preview of the `Rp 90.000` Batik SKU fee breakdown and ONE filled primary CTA (`Buka Studio Margin →`).
  - **One Primary CTA per Sequence:** Only the single main action per view uses filled `#047857`; secondary controls use outlined/ghost styles.
  - **Compact Non-Sticky Header:** Max 4 items (`Ringkasan`, `Studio Margin`, `Simulasi 300 Pembeli`, `Reset Demo`).
  - **Native Controls & Component Anatomy:** Use native `<dialog>` for the Channel Fee Editor drawer, native `<input type="range">` styled cleanly for sliders, `≥ 44×44 px` mobile touch targets, `≥ 16 px` mobile inputs, complete hover/focus/empty/error states, and respect `prefers-reduced-motion` on the 300-buyer canvas.
  - **Credible Indonesian Context:** Ground landing-page and methodology copy in verified public & academic sources (**KemenkopUKM** 64M+ UMKM / >98% Mikro, **BPS & Bank Indonesia** UMKM constraint survey, **Permen UMKM No. 3 Tahun 2026 — SAPA UMKM**, and group-purchasing research by **Tella & Virolainen 2005** / **Nollet & Beaulieu 2005**).

---

## 6. Phased Implementation Plan & Verification Gates

Build strictly one phase at a time; pass every gate before advancing.

### Phase 1 — Monorepo Scaffold, Integer-Rupiah Core & Unit Tests
- Create complete `.gitignore` and **MIT `LICENSE`** (skip `.env.example` since app is 100% static with zero env vars).
- Scaffold Vite + React 19 + TypeScript (strict) + Tailwind CSS + `lucide-react` + `recharts` + `vitest`.
- Implement pure TypeScript `src/lib/core/{types,channel-fees,guardrail,buyer-simulator,csv-export}.ts` (zero React/DOM/window imports).
- Create `src/data/{channel-rules,sku-presets}.json`.
- Write **40+ Vitest unit tests** covering integer-Rupiah rounding, Tokopedia dynamic fee cap (`Rp 60.000`), Shopee cap, `sapaUmkmVerified` 50% fee cut (Permen UMKM No. 3/2026), `bundleQty` (1×/2×/3×) flat-fee dilution, safe minimum price convergence, fail-closed guardrail states, `mulberry32` determinism, 300-buyer cohort totals, P10/P50/P90 percentiles, optimal price sweep, and CSV export.
- **Gate:** `npm run test` (100% pass) and `npx tsc --noEmit` (0 errors).

### Phase 2 — Interactive Margin Studio & Channel Waterfall
- Build `src/lib/storage/demo-store.ts`, `Navbar`, `PresetSelector`, `ControlPanel` (4 live sliders), `GuardrailBanner` (with 1-click `Terapkan Harga Aman`), `ChannelComparisonGrid`, `OptimalPriceChart`, `ChannelFeeDrawer` (native `<dialog>`), and `MarginStudioPage`.
- Verify live 60-fps slider updates across all 3 Indonesian presets.
- **Gate:** `npm run build` clean; 0 console errors in browser.

### Phase 3 — Animated 300-Buyer Canvas & Strategy Export
- Build `BuyerSwarmCanvas.tsx` (60-fps HTML5 Canvas animating 300 color-coded buyer dots flowing into `Beli`, `Tunggu Promo`, and `Batal Mahal` buckets with live counters + `prefers-reduced-motion` static fallback) and `BuyerSimPage.tsx`.
- Wire **Export CSV Strategi Harga** and **Cetak Laporan Margin UMKM** (`PrintStrategyReport.tsx` with clean `@media print` CSS).
- **Gate:** Full end-to-end check passes (switch presets → trigger red guardrail → apply safe price → run 300-buyer animation → export CSV & print preview) with 0 console errors.

### Phase 4 — Product-First Landing Page, Responsive Craft & Lighthouse QA
- Build `LandingPage.tsx` with interactive `Rp 90.000` fee-squeeze preview and 3-pillar overview.
- Audit responsive parity at **375px** and **1440px**, `tabular-nums`, WCAG AA contrast, native `<dialog>` Escape/focus, and zero redundant eyebrow labels.
- Run Chrome Lighthouse on `npm run build && npm run preview` (target **Performance ≥ 95**, **Accessibility ≥ 95**, **Best Practices ≥ 95**).
- **Gate:** 0 console errors, 0 broken assets, `npm run test` green, `npx tsc --noEmit` clean, `npm run build` clean.

### Phase 4.5 (v2 Upgrade) — 3-Pillar Unification (`Studio Harga` | `Lab Simulasi` | `Patungan Grosir`)
- **Step A (Pure Core + Tests):** Implement `kloter-engine.ts`, `compareEceranVsKloter()`, `promoStack` + `roasFloor` in `channel-fees.ts`, `bulk-audit.ts` (+ `public/sample-katalog-umkm.csv` 12-SKU preset), `material-shock.ts`, and `src/data/kloter-catalog.json`, with **70+ total passing Vitest unit tests** (`npm run test` & `npx tsc --noEmit` 100% green).
- **Step B (3-Tab UI + Progressive Disclosure + Closed-Loop Integration):**
  - **Tab 1 — `Studio Harga` (`/studio`):** Guided 3-input start (`HPP`, `Target/Harga Jual`, `Kanal`) with collapsible Promo Stack (`Voucher Toko`, `Affiliate %`, `Gratis Ongkir XTRA`, `SAPA UMKM -50%`, `Bundling`) + **ROAS Floor** badge on every channel card + inline **`Turunkan HPP via Patungan Grosir`** CTA inside `GuardrailBanner` + **`Mode Banyak SKU (Bulk CSV Audit)`** sub-tab with 1-click 12-SKU sample & `Harga Baru Aman` CSV download.
  - **Tab 2 — `Lab Simulasi` (`/simulasi`):** **Material Cost-Shock Ripple Simulator** (shared ingredient shock → multi-menu ripple → CTA to `Patungan Grosir`) + **Before-vs-After Real-Case Impact** (*Eceran vs. Kloter MOQ*) + **300-Buyer Cohort Canvas & P10/P50/P90 Risk Band**.
  - **Tab 3 — `Patungan Grosir` (`/kloter`):** Active Semarang MOQ kloter catalog, live quota progress bar, instant savings slider, zero-login `Gabung Kloter` `<dialog>` (pre-filled synthetic demo store/WA, 30% DP commitment), auto **Rekap Tagihan & Titik Ambil (Drop Point)** at 100% quota, and 1-click **`Terapkan HPP Patungan ke Studio Harga`**.
  - Update `Navbar.tsx` (`Ringkasan`, `Studio Harga`, `Lab Simulasi`, `Patungan Grosir`, `Reset Demo`) and `LandingPage.tsx`.
- **Gate:** All 3 real-world use cases pass end-to-end (Campaign 12.12 Promo Stack + ROAS Floor; Kedai Kopi +15% Material Cost-Shock → Kloter MOQ → Margin Flips Green; Bulk 12-SKU CSV Audit → Export Fixed CSV), 0 console errors, 375px & 1440px clean, Lighthouse ≥ 95.

### Phase 5 — Cloudflare Workers Deploy & Judge-Ready Documentation
- Run final code-quality pass, write a crisp `README.md` (SDG 8 problem, live URL, pure-core architecture, verified test count, BPS / Permen UMKM No. 3/2026 methodology note, transparent AI-assisted development disclosure), and deploy `dist/` to **Cloudflare Workers Static Assets** via the `cf` CLI.
- Verify direct HTTPS URL in Incognito with 0 console errors and clean refreshes on all routes.
