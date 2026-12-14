import { formatRupiah } from '../lib/core/channel-fees';
import type {
  BuyerSimulationResult,
  ChannelEvaluation,
  GuardrailSummary,
  SkuInput,
} from '../lib/core/types';

interface PrintStrategyReportProps {
  sku: SkuInput;
  evaluations: ChannelEvaluation[];
  guardrail: GuardrailSummary;
  simulation: BuyerSimulationResult;
}

export function PrintStrategyReport({
  sku,
  evaluations,
  guardrail,
  simulation,
}: PrintStrategyReportProps) {
  return (
    <article className="print-only text-[#0F172A]">
      <header className="border-b-2 border-[#047857] pb-3">
        <div className="flex items-baseline justify-between">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">
              Laporan Analisis Margin &amp; Strategi Harga UMKM
            </h1>
            <p className="mt-0.5 text-xs text-[#475569]">
              LABAMAX — Simulator Margin Kanal &amp; Stress-Test 300 Pembeli
            </p>
          </div>
          <span className="font-mono-num text-xs text-[#475569]">
            Produk: {sku.name}
          </span>
        </div>
      </header>

      <section className="mt-4 grid grid-cols-3 gap-3 rounded border border-[#CBD5E1] p-3 text-xs">
        <div>
          <span className="block text-[#475569]">Harga Jual / Unit</span>
          <strong className="font-mono-num text-sm">
            {formatRupiah(sku.hargaJual)}
          </strong>
        </div>
        <div>
          <span className="block text-[#475569]">Diskon Promo / Bahan</span>
          <strong className="font-mono-num text-sm">
            {sku.diskonPromoPct}% / +{sku.kenaikanBahanPct}%
          </strong>
        </div>
        <div>
          <span className="block text-[#475569]">Bundling &amp; SAPA UMKM</span>
          <strong className="font-mono-num text-sm">
            {sku.bundleQty}× pcs · {sku.sapaUmkmVerified ? 'SAPA -50%' : 'Normal'}
          </strong>
        </div>
      </section>

      <section className="mt-4 rounded border border-[#CBD5E1] p-3 text-xs">
        <h2 className="text-sm font-bold">
          Status Guardrail: {guardrail.overallStatus}
        </h2>
        <p className="mt-1">{guardrail.headline}</p>
        <p className="mt-1 text-[#475569]">
          Rekomendasi Harga Aman Minimum (seluruh kanal aktif):{' '}
          <strong className="font-mono-num text-[#0F172A]">
            {formatRupiah(guardrail.recommendedSafePrice)}
          </strong>
        </p>
      </section>

      <section className="mt-4">
        <h2 className="text-sm font-bold">Perbandingan Margin Bersih Kanal</h2>
        <table className="mt-2 w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#0F172A] bg-[#F3F2EE]">
              <th className="p-2">Kanal</th>
              <th className="p-2 text-right">Harga Promo</th>
              <th className="p-2 text-right">HPP Efektif</th>
              <th className="p-2 text-right">Potongan</th>
              <th className="p-2 text-right">Laba / Unit</th>
              <th className="p-2 text-right">Margin</th>
              <th className="p-2 text-right">Harga Aman</th>
              <th className="p-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {evaluations.map((ev) => (
              <tr key={ev.channelId} className="border-b border-[#E5E7EB]">
                <td className="p-2 font-medium">{ev.channelName}</td>
                <td className="font-mono-num p-2 text-right">
                  {formatRupiah(ev.hargaSetelahPromo)}
                </td>
                <td className="font-mono-num p-2 text-right">
                  {formatRupiah(ev.effectiveHpp)}
                </td>
                <td className="font-mono-num p-2 text-right">
                  {formatRupiah(ev.totalPotongan)}
                </td>
                <td className="font-mono-num p-2 text-right font-semibold">
                  {formatRupiah(ev.labaBersihPerUnit)}
                </td>
                <td className="font-mono-num p-2 text-right">
                  {ev.marginPct.toFixed(1)}%
                </td>
                <td className="font-mono-num p-2 text-right">
                  {formatRupiah(ev.hargaAmanMinimum)}
                </td>
                <td className="p-2">{ev.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-4">
        <h2 className="text-sm font-bold">
          Ringkasan Stress-Test 300 Pembeli ({simulation.channelName})
        </h2>
        <div className="mt-2 grid grid-cols-4 gap-2 text-xs">
          <div className="rounded border border-[#CBD5E1] p-2">
            <span className="block text-[#475569]">Konversi Beli</span>
            <strong className="font-mono-num text-sm">
              {simulation.beliCount}/300 ({simulation.conversionPct}%)
            </strong>
          </div>
          <div className="rounded border border-[#CBD5E1] p-2">
            <span className="block text-[#475569]">P10 Hari Sepi</span>
            <strong className="font-mono-num text-sm">
              {formatRupiah(simulation.riskBand.p10NetProfitRp)}
            </strong>
          </div>
          <div className="rounded border border-[#CBD5E1] p-2">
            <span className="block text-[#475569]">P50 Normal</span>
            <strong className="font-mono-num text-sm">
              {formatRupiah(simulation.riskBand.p50NetProfitRp)}
            </strong>
          </div>
          <div className="rounded border border-[#CBD5E1] p-2">
            <span className="block text-[#475569]">P90 Ramai</span>
            <strong className="font-mono-num text-sm">
              {formatRupiah(simulation.riskBand.p90NetProfitRp)}
            </strong>
          </div>
        </div>
        <p className="mt-2 text-xs text-[#475569]">
          Rekomendasi Harga Optimal ({simulation.channelName}):{' '}
          <strong className="font-mono-num text-[#0F172A]">
            {formatRupiah(simulation.optimalPricePoint.hargaJual)}
          </strong>{' '}
          dengan estimasi laba bersih{' '}
          <strong className="font-mono-num text-[#0F172A]">
            {formatRupiah(simulation.optimalPricePoint.totalNetProfitRp)}
          </strong>
          .
        </p>
      </section>

      <footer className="mt-5 border-t border-[#CBD5E1] pt-2 text-[11px] leading-relaxed text-[#475569]">
        Catatan Metodologi: Tarif bawaan merefleksikan struktur potongan publik
        kanal digital Indonesia 2026 (dapat disesuaikan pengguna) dan insentif
        SAPA UMKM merujuk pada Permen UMKM No. 3 Tahun 2026. Simulasi 300
        pembeli dan rentang Monte Carlo P10/P50/P90 bersifat deterministik untuk
        uji sensitivitas harga, bukan jaminan penjualan aktual.
      </footer>
    </article>
  );
}
