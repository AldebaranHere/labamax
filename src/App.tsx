import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientBackground } from './components/AmbientBackground';
import { Navbar, type AppRoute } from './components/Navbar';
import { PrintStrategyReport } from './components/PrintStrategyReport';
import type { StudioStep } from './components/studio/StudioStepper';
import { simulateBuyers } from './lib/core/buyer-simulator';
import { evaluateAllChannels } from './lib/core/channel-fees';
import { evaluateGuardrail } from './lib/core/guardrail';
import { applyKloterToSku, joinKloter } from './lib/core/kloter-engine';
import type {
  ChannelId,
  KloterBatch,
  SkuInput,
  SkuPreset,
} from './lib/core/types';
import {
  getDefaultChannelRules,
  loadState,
  resetDemo,
  saveState,
  SKU_PRESETS,
  type LabamaxState,
} from './lib/storage/demo-store';
import { downloadStrategyCsv } from './lib/storage/export-actions';
import { HARGA_JUAL_MAX } from './lib/ui/price-range';
import { supportsViewTransitions, withPageTransition } from './lib/ui/motion';
import { LandingPage } from './pages/LandingPage';
import { MarginStudioPage } from './pages/MarginStudioPage';
import { KloterPage } from './pages/KloterPage';
import { BuyerSimPage } from './pages/BuyerSimPage';

// Pages are imported eagerly (not React.lazy) so a page change can run inside a
// View Transition without suspending to a fallback mid-animation.

function parseStudioStep(): StudioStep {
  if (typeof window === 'undefined') return 1;
  const match = window.location.hash.match(/^#\/?studio\/([1-5])/);
  return match ? (Number(match[1]) as StudioStep) : 1;
}

function parseRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return 'ringkasan';
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (hash === 'studio' || hash.startsWith('studio/')) return 'studio';
  if (hash === 'kloter') return 'kloter';
  if (hash === 'simulasi') return 'simulasi';
  if (hash === 'ringkasan') return 'ringkasan';

  const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (path === 'studio') return 'studio';
  if (path === 'kloter') return 'kloter';
  if (path === 'simulasi') return 'simulasi';
  return 'ringkasan';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [studioStep, setStudioStep] = useState<StudioStep>(() => parseStudioStep());
  const [state, setState] = useState<LabamaxState>(() => loadState());
  const [highlightedKloterId, setHighlightedKloterId] = useState<string | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const routeRef = useRef(route);
  routeRef.current = route;

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const onNav = () => {
      const next = parseRouteFromLocation();
      withPageTransition(next !== routeRef.current, () => {
        setRoute(next);
        setStudioStep(parseStudioStep());
      });
    };
    window.addEventListener('hashchange', onNav);
    window.addEventListener('popstate', onNav);
    return () => {
      window.removeEventListener('hashchange', onNav);
      window.removeEventListener('popstate', onNav);
    };
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const isWorkspaceRoute = route === 'studio' || route === 'simulasi';

  const evaluations = useMemo(
    () =>
      isWorkspaceRoute
        ? evaluateAllChannels(state.sku, state.channelRules)
        : [],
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
        ? simulateBuyers(
            state.sku,
            activeSimChannelRule,
            state.referencePriceRp
          )
        : null,
    [isWorkspaceRoute, state.sku, activeSimChannelRule, state.referencePriceRp]
  );

  const navigate = (nextRoute: AppRoute, step?: StudioStep) => {
    withPageTransition(nextRoute !== route, () => {
      routeRef.current = nextRoute;
      setRoute(nextRoute);
      if (nextRoute === 'studio') setStudioStep(step ?? 1);
      if (typeof window !== 'undefined') {
        window.location.hash =
          nextRoute === 'ringkasan'
            ? '#/'
            : nextRoute === 'studio' && step
              ? `#/studio/${step}`
              : `#/${nextRoute}`;
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    });
  };

  const changeStudioStep = (step: StudioStep) => {
    setStudioStep(step);
    if (typeof window !== 'undefined') {
      window.location.hash = `#/studio/${step}`;
    }
  };

  const handleSelectPreset = (preset: SkuPreset) => {
    setState((prev) => ({
      ...prev,
      activePresetId: preset.id,
      sku: { ...preset.sku, activeKloterApplied: null },
      baselineSku: { ...preset.sku, activeKloterApplied: null },
      referencePriceRp: preset.referencePriceRp,
    }));
  };

  const handleUpdateSku = (patch: Partial<SkuInput>) => {
    setState((prev) => {
      if (patch.hargaJual !== undefined) {
        const v = Number.isFinite(patch.hargaJual) ? patch.hargaJual : 0;
        patch = { ...patch, hargaJual: Math.min(HARGA_JUAL_MAX, Math.max(0, Math.round(v))) };
      }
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
        baselineSku: isCostOrNameChange
          ? { ...prev.baselineSku, ...patch, activeKloterApplied: null }
          : prev.baselineSku,
      };
    });
  };

  const handleClearAppliedKloter = () => {
    setState((prev) => ({
      ...prev,
      sku: {
        ...prev.sku,
        hppBahan: prev.baselineSku.hppBahan,
        biayaKemasan: prev.baselineSku.biayaKemasan,
        activeKloterApplied: null,
      },
    }));
    setToastMessage('HPP dikembalikan ke harga beli eceran.');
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

  const handleJoinKloter = (
    batchId: string,
    participantName: string,
    qty: number
  ): KloterBatch | null => {
    const target = state.kloters.find((k) => k.id === batchId);
    if (!target || target.status === 'KUOTA_PENUH') return null;

    const result = joinKloter(target, participantName, qty);
    setState((prev) => ({
      ...prev,
      kloters: prev.kloters.map((k) => (k.id === batchId ? result.batch : k)),
    }));
    setToastMessage(
      result.reachedFullQuota
        ? `Kuota ${result.batch.namaBarang} 100% PENUH! Rekap tagihan & Drop Point siap dibuka.`
        : `Berhasil bergabung ${result.acceptedQty} ${result.batch.satuan} ke kloter ${result.batch.namaBarang}.`
    );
    return result.batch;
  };

  const handleCreateKloter = (batch: KloterBatch) => {
    setState((prev) => ({
      ...prev,
      kloters: [batch, ...prev.kloters],
    }));
    setHighlightedKloterId(batch.id);
    setToastMessage(`Kloter baru "${batch.namaBarang}" diterbitkan di Kec. ${batch.kecamatan}.`);
  };

  const handleApplyKloterToStudio = (batch: KloterBatch) => {
    setState((prev) => {
      // If the user is on a different preset than the kloter's linked preset, switch to the linked preset first so the HPP drop matches cleanly
      const linkedPreset = SKU_PRESETS.find(
        (p) => p.id === batch.linkedPresetId
      );
      const shouldSwitchPreset =
        Boolean(linkedPreset) && prev.activePresetId !== batch.linkedPresetId;

      const baseSku: SkuInput = shouldSwitchPreset && linkedPreset
        ? { ...linkedPreset.sku, activeKloterApplied: null }
        : { ...prev.sku };

      const baselineForComparison: SkuInput =
        shouldSwitchPreset && linkedPreset
          ? { ...linkedPreset.sku, activeKloterApplied: null }
          : prev.baselineSku;

      const updatedSku = applyKloterToSku(baseSku, batch);

      return {
        ...prev,
        activePresetId:
          shouldSwitchPreset && linkedPreset
            ? linkedPreset.id
            : prev.activePresetId,
        referencePriceRp:
          shouldSwitchPreset && linkedPreset
            ? linkedPreset.referencePriceRp
            : prev.referencePriceRp,
        sku: updatedSku,
        baselineSku: baselineForComparison,
      };
    });

    setToastMessage(
      `Harga grosir "${batch.namaBarang}" dipakai sebagai modal di Studio Harga.`
    );
    navigate('studio', 5);
  };

  const handleOpenKloterRescue = (kloterId?: string) => {
    setHighlightedKloterId(kloterId ?? null);
    navigate('kloter');
  };

  const handleResetDemo = () => {
    const fresh = resetDemo();
    setState(fresh);
    setHighlightedKloterId(null);
    setToastMessage('Demo dikembalikan ke kondisi awal (Batik Tulis & 4 Kloter Semarang).');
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
      <div className="no-print relative isolate min-h-screen text-ink">
        <AmbientBackground />
        <Navbar
          activeRoute={route}
          onNavigate={(r) => navigate(r)}
          onResetDemo={handleResetDemo}
        />

        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 md:bottom-8"
        >
          {toastMessage && (
            <div className="toast-in pointer-events-auto max-w-md rounded-full bg-midnight px-5 py-3 text-center text-sm font-medium text-white shadow-[var(--shadow-float)]">
              {toastMessage}
            </div>
          )}
        </div>

        <div key={route} className={`page-view${supportsViewTransitions() ? '' : ' page-enter'}`}>
        {route === 'ringkasan' ? (
          <LandingPage
            channelRules={state.channelRules}
            kloters={state.kloters}
            onOpenStudio={() => navigate('studio')}
            onOpenKloter={() => navigate('kloter')}
            onOpenSimulation={() => navigate('simulasi')}
          />
        ) : (
          <Suspense
            fallback={
              <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
                <div
                  role="status"
                  aria-label="Memuat halaman"
                  className="h-48 animate-pulse rounded-2xl bg-subtle"
                />
              </main>
            }
          >
            {route === 'studio' && guardrail && simulation ? (
              <MarginStudioPage
                step={studioStep}
                onStepChange={changeStudioStep}
                activePresetId={state.activePresetId}
                sku={state.sku}
                referencePriceRp={state.referencePriceRp}
                channelRules={state.channelRules}
                kloters={state.kloters}
                evaluations={evaluations}
                guardrail={guardrail}
                simulation={simulation}
                selectedSimChannelId={activeSimChannelRule.id}
                onSelectPreset={handleSelectPreset}
                onUpdateSku={handleUpdateSku}
                onClearAppliedKloter={handleClearAppliedKloter}
                onSelectSimChannel={handleSelectSimChannel}
                onUpdateFee={handleUpdateFee}
                onResetDefaultFees={handleResetDefaultFees}
                onOpenKloterRescue={handleOpenKloterRescue}
                onExportCsv={handleExportCsv}
                onPrintReport={handlePrintReport}
                onNotify={setToastMessage}
              />
            ) : route === 'kloter' ? (
              <KloterPage
                kloters={state.kloters}
                activePresetId={state.activePresetId}
                productName={state.sku.name}
                channelRules={state.channelRules}
                highlightedKloterId={highlightedKloterId}
                activeAppliedKloterId={state.sku.activeKloterApplied?.batchId}
                onJoinKloter={handleJoinKloter}
                onCreateKloter={handleCreateKloter}
                onApplyKloterToStudio={handleApplyKloterToStudio}
              />
            ) : simulation ? (
              <BuyerSimPage
                activePresetId={state.activePresetId}
                sku={state.sku}
                baselineSku={state.baselineSku}
                referencePriceRp={state.referencePriceRp}
                channelRules={state.channelRules}
                activeChannelRule={activeSimChannelRule}
                kloters={state.kloters}
                evaluations={evaluations}
                selectedChannelId={activeSimChannelRule.id}
                simulation={simulation}
                onSelectPreset={handleSelectPreset}
                onUpdateSku={handleUpdateSku}
                onSelectChannel={handleSelectSimChannel}
                onOpenKloterPage={handleOpenKloterRescue}
                onExportCsv={handleExportCsv}
                onPrintReport={handlePrintReport}
              />
            ) : null}
          </Suspense>
        )}
        </div>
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
