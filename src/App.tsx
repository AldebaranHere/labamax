import { useEffect, useMemo, useState } from 'react';
import { Navbar, type AppRoute } from './components/Navbar';
import { PrintStrategyReport } from './components/PrintStrategyReport';
import { simulateBuyers } from './lib/core/buyer-simulator';
import { evaluateAllChannels } from './lib/core/channel-fees';
import { evaluateGuardrail } from './lib/core/guardrail';
import type { ChannelId, SkuInput, SkuPreset } from './lib/core/types';
import {
  getDefaultChannelRules,
  loadState,
  resetDemo,
  saveState,
  type LabamaxState,
} from './lib/storage/demo-store';
import { downloadStrategyCsv } from './lib/storage/export-actions';
import { BuyerSimPage } from './pages/BuyerSimPage';
import { MarginStudioPage } from './pages/MarginStudioPage';

function parseRouteFromHash(): AppRoute {
  if (typeof window === 'undefined') return 'studio';
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (hash === 'ringkasan' || hash === 'studio' || hash === 'simulasi') {
    return hash;
  }
  return 'studio';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromHash());
  const [state, setState] = useState<LabamaxState>(() => loadState());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const onHashChange = () => setRoute(parseRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const evaluations = useMemo(
    () => evaluateAllChannels(state.sku, state.channelRules),
    [state.sku, state.channelRules]
  );

  const guardrail = useMemo(
    () => evaluateGuardrail(evaluations, state.sku),
    [evaluations, state.sku]
  );

  const activeSimChannelRule = useMemo(() => {
    const activeIds = new Set(evaluations.map((e) => e.channelId));
    const chosenId = activeIds.has(state.selectedSimChannelId)
      ? state.selectedSimChannelId
      : evaluations[0]?.channelId ?? 'tokopedia';
    return (
      state.channelRules.find((r) => r.id === chosenId) ?? state.channelRules[0]
    );
  }, [state.channelRules, evaluations, state.selectedSimChannelId]);

  const simulation = useMemo(
    () =>
      simulateBuyers(state.sku, activeSimChannelRule, state.referencePriceRp),
    [state.sku, activeSimChannelRule, state.referencePriceRp]
  );

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    if (typeof window !== 'undefined') {
      window.location.hash = `#/${nextRoute}`;
    }
  };

  const handleSelectPreset = (preset: SkuPreset) => {
    setState((prev) => ({
      ...prev,
      activePresetId: preset.id,
      sku: { ...preset.sku },
      referencePriceRp: preset.referencePriceRp,
    }));
  };

  const handleUpdateSku = (patch: Partial<SkuInput>) => {
    setState((prev) => {
      const updatedSku = { ...prev.sku, ...patch };
      const isCostOrNameChange =
        patch.name !== undefined ||
        patch.hppBahan !== undefined ||
        patch.biayaKemasan !== undefined ||
        patch.biayaOperasionalUnit !== undefined;
      return {
        ...prev,
        activePresetId: isCostOrNameChange ? 'custom' : prev.activePresetId,
        sku: updatedSku,
      };
    });
  };

  const handleSelectSimChannel = (channelId: ChannelId) => {
    setState((prev) => ({
      ...prev,
      selectedSimChannelId: channelId,
    }));
  };

  const handleUpdateFee = (
    channelId: ChannelId,
    feeId: string,
    patch: { ratePct?: number; amountRp?: number; capPerItemRp?: number | null }
  ) => {
    setState((prev) => ({
      ...prev,
      channelRules: prev.channelRules.map((rule) => {
        if (rule.id !== channelId) return rule;
        return {
          ...rule,
          fees: rule.fees.map((fee) =>
            fee.id === feeId ? { ...fee, ...patch } : fee
          ),
        };
      }),
    }));
  };

  const handleResetDefaultFees = () => {
    setState((prev) => ({
      ...prev,
      channelRules: getDefaultChannelRules(),
    }));
  };

  const handleResetDemo = () => {
    const fresh = resetDemo();
    setState(fresh);
    setToastMessage('Demo dikembalikan ke preset Batik Tulis Lokal Rp 90.000.');
  };

  const handleExportCsv = () => {
    const filename = downloadStrategyCsv(state.sku, evaluations, simulation);
    setToastMessage(`CSV strategi diunduh: ${filename}`);
  };

  const handlePrintReport = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  return (
    <>
      <div className="no-print min-h-screen bg-ground text-ink">
        <Navbar
          activeRoute={route}
          onNavigate={navigate}
          onResetDemo={handleResetDemo}
        />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto mt-3 max-w-7xl px-4 sm:px-6"
          >
            <div className="rounded-md border border-accent/30 bg-accent-tint px-3.5 py-2 text-xs font-semibold text-accent">
              {toastMessage}
            </div>
          </div>
        )}

        {route === 'studio' ? (
          <MarginStudioPage
            activePresetId={state.activePresetId}
            sku={state.sku}
            referencePriceRp={state.referencePriceRp}
            channelRules={state.channelRules}
            evaluations={evaluations}
            guardrail={guardrail}
            simulation={simulation}
            selectedSimChannelId={activeSimChannelRule.id}
            onSelectPreset={handleSelectPreset}
            onUpdateSku={handleUpdateSku}
            onSelectSimChannel={handleSelectSimChannel}
            onUpdateFee={handleUpdateFee}
            onResetDefaultFees={handleResetDefaultFees}
            onExportCsv={handleExportCsv}
            onPrintReport={handlePrintReport}
          />
        ) : route === 'simulasi' ? (
          <BuyerSimPage
            activePresetId={state.activePresetId}
            sku={state.sku}
            referencePriceRp={state.referencePriceRp}
            evaluations={evaluations}
            selectedChannelId={activeSimChannelRule.id}
            simulation={simulation}
            onSelectPreset={handleSelectPreset}
            onUpdateSku={handleUpdateSku}
            onSelectChannel={handleSelectSimChannel}
            onExportCsv={handleExportCsv}
            onPrintReport={handlePrintReport}
          />
        ) : (
          <main className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6">
            <h1 className="text-xl font-bold text-ink">
              Ringkasan Produk (Tahap 4)
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              Halaman landing ringkasan akan dibangun di Tahap 4. Gunakan Studio
              Margin atau Simulasi 300 Pembeli untuk menguji strategi harga
              sekarang.
            </p>
            <button
              type="button"
              onClick={() => navigate('studio')}
              className="mt-5 min-h-11 rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              Kembali ke Studio Margin
            </button>
          </main>
        )}
      </div>

      <PrintStrategyReport
        sku={state.sku}
        evaluations={evaluations}
        guardrail={guardrail}
        simulation={simulation}
      />
    </>
  );
}
