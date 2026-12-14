# LABAMAX — Product & Engineering Specification

**Project:** `LABAMAX` — Simulator Margin Kanal & Stress-Test 300 Pembeli untuk UMKM & Ekonomi Kreatif Indonesia
**Event:** Techcomfest 2027 — Web Application Competition (Sub-Theme 2: Economy & Digital Empowerment, SDG 8)
**Deliverables:** Live Hosted Web App · Public Single GitHub Monorepo · Demo Video (Google Drive)

---

## 1. Overview & Problem Statement

Indonesian UMKM and creative-economy (*ekraf*) sellers routinely lose money silently when selling across multiple digital channels. Stacked marketplace commissions, dynamic service fees, shipping-subsidy programs, PPh Pasal 22 withholding, flash-sale discounts, and raw-material inflation can push net unit profit negative even when gross revenue looks healthy.

**`LABAMAX`** is a 100% client-side, deterministic pricing & unit-economics studio that protects seller margins before they publish a price or join a campaign:
1. **Integer-Rupiah Multi-Channel Margin Engine:** Compares exact net Rupiah profit and fee deductions side-by-side across **Tokopedia / TikTok Shop**, **Shopee**, **GoFood / ShopeeFood**, and **Jual Langsung (Direct / QRIS)** using integer-Rupiah math (zero floating-point drift, zero LLM-guessed numbers). Includes a 1-click **`Insentif SAPA UMKM (Permen UMKM No. 3/2026)`** toggle (50% platform service-fee discount for verified UMK domestic products) and a **`Mode Bundling (1× / 2× / 3× pcs)`** toggle showing how higher Average Order Value dilutes flat per-order fees.
2. **Fail-Closed Loss-Making Promo Guardrail:** Automatically flags or blocks pricing/discount combinations that drop net margin below the seller's floor, and computes the exact **Harga Jual Aman Minimum** (*Minimum Safe Price*) per channel.
3. **Interactive "Simulasi 300 Pembeli" Stress-Test Studio:** Runs a deterministic seeded Monte Carlo simulation of **300 Indonesian buyer personas** across 4 behavioral cohorts (*Mahasiswa / Sensitif Harga*, *Pemburu Promo*, *Pelanggan Loyal*, *Pembeli Hadiah*) with a live 60-fps animated conversion canvas, **P10 (Hari Sepi) / P50 (Normal) / P90 (Ramai)** profit risk bands, and an exact price-elasticity **Optimal Price Recommendation**.
4. **Zero-Login Presets & Strategy Export:** Opens directly into 3 realistic Indonesian UMKM presets (*Batik / Craft Rp 90.000*, *Kedai Kopi Lokal Rp 28.000*, *Hampers / Kue Rumahan Rp 145.000*) with 1-click **Export CSV Strategi Harga** and printable `@media print` **Laporan Analisis Margin UMKM**.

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
│   │   │   ├── channel-fees.ts       # Integer-Rupiah fee & net-margin calculator + Safe Minimum Price solver
│   │   │   ├── guardrail.ts          # Fail-closed margin floor checks & campaign risk diagnostics
│   │   │   ├── buyer-simulator.ts    # Seeded mulberry32 PRNG 300-buyer elasticity simulator & optimal price sweep
│   │   │   ├── csv-export.ts         # RFC4180 Pricing Strategy CSV exporter
│   │   │   └── __tests__/            # Vitest unit test suite (40+ deterministic tests)
│   │   │       ├── channel-fees.test.ts
│   │   │       ├── guardrail.test.ts
│   │   │       ├── buyer-simulator.test.ts
│   │   │       └── csv-export.test.ts
│   │   └── storage/
│   │       └── demo-store.ts         # localStorage persistence, presets & resetDemo()
│   ├── data/
│   │   ├── channel-rules.json        # Editable 2026 Indonesian channel fee configurations
│   │   └── sku-presets.json          # 3 realistic Indonesian UMKM/Ekraf SKU presets
│   ├── components/
│   │   ├── Navbar.tsx                # Compact non-sticky header (Ringkasan, Studio Margin, Simulasi 300 Pembeli, Reset)
│   │   ├── PresetSelector.tsx        # Quick switch between Batik Craft, Kedai Kopi, Hampers, or Custom SKU
│   │   ├── ControlPanel.tsx          # Tactile sliders: Harga Jual, Diskon Promo, Kenaikan Bahan, Target Margin
│   │   ├── GuardrailBanner.tsx       # Fail-closed red/amber/green margin status + 1-click "Terapkan Harga Aman"
│   │   ├── ChannelComparisonGrid.tsx # Side-by-side 4-channel net-profit cards + exact Rp deduction breakdown
│   │   ├── BuyerSwarmCanvas.tsx      # 60-fps HTML5 Canvas animating 300 color-coded buyer dots into conversion buckets
│   │   ├── OptimalPriceChart.tsx     # Recharts curve showing Net Profit vs. Selling Price across price sweep
│   │   ├── ChannelFeeDrawer.tsx      # Native <dialog> allowing sellers to customize channel fee % live
│   │   └── PrintStrategyReport.tsx   # Clean @media print "Laporan Strategi Harga & Margin UMKM"
│   ├── pages/
│   │   ├── LandingPage.tsx           # Product-first landing with interactive Rp 90.000 fee-squeeze preview
│   │   ├── MarginStudioPage.tsx      # Primary workspace: sliders + guardrail + 4-channel waterfall + optimal curve
│   │   └── BuyerSimPage.tsx          # Dedicated 300-buyer animated stress-test & cohort breakdown view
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
  - **Credible Indonesian Context:** Ground landing-page and methodology copy in verified public Indonesian sources (**BPS** UMKM/Ekraf data & **Permen UMKM No. 3 Tahun 2026 — SAPA UMKM**).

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

### Phase 5 — Cloudflare Workers Deploy & Judge-Ready Documentation
- Run final code-quality pass, write a crisp `README.md` (SDG 8 problem, live URL, pure-core architecture, verified test count, BPS / Permen UMKM No. 3/2026 methodology note, transparent AI-assisted development disclosure), and deploy `dist/` to **Cloudflare Workers Static Assets** via the `cf` CLI.
- Verify direct HTTPS URL in Incognito with 0 console errors and clean refreshes on all routes.
