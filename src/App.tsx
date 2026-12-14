import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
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
import { LandingPage } from './pages/LandingPage';

const MarginStudioPage = lazy(() =>
  import('./pages/MarginStudioPage').then((m) => ({
    default: m.MarginStudioPage,
  }))
);

const BuyerSimPage = lazy(() =>
  import('./pages/BuyerSimPage').then((m) => ({
    default: m.BuyerSimPage,
  }))
);

function parseRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return 'ringkasan';
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (hash === 'studio') return 'studio';
  if (hash === 'simulasi') return 'simulasi';
  if (hash === 'ringkasan') return 'ringkasan';

  const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (path === 'studio') return 'studio';
  if (path === 'simulasi') return 'simulasi';
  return 'ringkasan';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [state, setState] = useState<LabamaxState>(() => loadState());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const onNav = () => setRoute(parseRouteFromLocation());
    window.addEventListener('hashchange', onNav);
    window.addEventListener('popstate', onNav);
    return () => {
      window.removeEventListener('hashchange', onNav);
      window.removeEventListener('popstate', onNav);
    };
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const isWorkspaceRoute = route === 'studio' || route === 'simulasi';

  const evaluations = useMemo(
    () => (isWorkspaceRoute ? evaluateAllChannels(state.sku, state.channelRules) : []),
    [isWorkspaceRoute, state.sku, state.channelRules]
  );

  const guardrail = useMemo(
    () => (isWorkspaceRoute ? evaluateGuardrail(evaluations, state.sku) : null),
    [isWorkspaceRoute, evaluations, state.sku]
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
      isWorkspaceRoute
        ? simulateBuyers(state.sku, activeSimChannelRule, state.referencePriceRp)
        : null,
    [isWorkspaceRoute, state.sku, activeSimChannelRule, state.referencePriceRp]
  );

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    if (typeof window !== 'undefined') {
      window.location.hash = nextRoute === 'ringkasan' ? '#/' : `#/${nextRoute}`;
      window.scrollTo({ top: 0, behavior: 'auto' });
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
    const filename = downloadStrategyCsv(
      state.sku,
      evaluations,
      simulation ?? undefined
    );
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
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="toast-in fixed bottom-[calc(84px+env(safe-area-inset-bottom))] left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-ink px-4 py-2.5 text-[13px] font-medium text-white shadow-[0_12px_32px_-8px_rgb(15_23_42/0.5)] lg:bottom-6"
          >
            {toastMessage}
          </div>
        )}

        {route === 'ringkasan' ? (
          <>
            <Navbar
              activeRoute={route}
              onNavigate={navigate}
              onResetDemo={handleResetDemo}
            />
            <LandingPage
              channelRules={state.channelRules}
              onOpenStudio={() => navigate('studio')}
              onOpenSimulation={() => navigate('simulasi')}
            />
          </>
        ) : (
          <AppShell
            activeRoute={route}
            onNavigate={navigate}
            onResetDemo={handleResetDemo}
            productName={state.sku.name}
          >
            <Suspense
              fallback={
                <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
                  <div
                    role="status"
                    aria-label="Memuat workspace"
                    className="h-48 animate-pulse rounded-xl border border-line bg-surface"
                  />
                </main>
              }
            >
              {route === 'studio' && guardrail && simulation ? (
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
              ) : simulation ? (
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
              ) : null}
            </Suspense>
          </AppShell>
        )}
      </div>

      {guardrail && simulation && (
        <PrintStrategyReport
          sku={state.sku}
          evaluations={evaluations}
          guardrail={guardrail}
          simulation={simulation}
        />
      )}
    </>
  );
}
