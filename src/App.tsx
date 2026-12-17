import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientBackground } from './components/AmbientBackground';
import { Navbar, type AppRoute } from './components/Navbar';
import { PrintStrategyReport } from './components/PrintStrategyReport';
import type { StudioStep } from './components/studio/StudioStepper';
import { simulateBuyers } from './lib/core/buyer-simulator';
import { evaluateAllChannels } from './lib/core/channel-fees';
import { evaluateGuardrail } from './lib/core/guardrail';
import { applyKloterToSku, joinKloter } from './lib/core/kloter-engine';
import { decodeKloterSharePayload } from './lib/core/kloter-share';
import { buildHashForRoute, parseLocation } from './lib/core/router';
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
import { NotFoundPage } from './pages/NotFoundPage';

// Pages are imported eagerly (not React.lazy) so a page change can run inside a
// View Transition without suspending to a fallback mid-animation.

function getLocationSnapshot() {
  if (typeof window === 'undefined') {
    return parseLocation('', '/');
  }
  return parseLocation(window.location.hash, window.location.pathname);
}

const GuidedTourOverlay = lazy(() =>
  import('./components/GuidedTourOverlay').then((m) => ({
    default: m.GuidedTourOverlay,
  }))
);

function parseSharedKloterFromHash(): { hasParam: boolean; batch: KloterBatch | null } {
  if (typeof window === 'undefined') return { hasParam: false, batch: null };
  const rawHash = window.location.hash;
  const queryIdx = rawHash.indexOf('?');
  if (queryIdx === -1) return { hasParam: false, batch: null };
  const params = new URLSearchParams(rawHash.slice(queryIdx + 1));
  const encoded = params.get('share');
  if (encoded === null) return { hasParam: false, batch: null };
  return {
    hasParam: true,
    batch: encoded ? decodeKloterSharePayload(encoded) : null,
  };
}

export default function App() {
  const initialLocation = useMemo(() => getLocationSnapshot(), []);
  const [route, setRoute] = useState<AppRoute>(initialLocation.route);
  const [studioStep, setStudioStep] = useState<StudioStep>(initialLocation.studioStep);
  const [unknownPath, setUnknownPath] = useState<string | null>(initialLocation.unknownPath);
  const [state, setState] = useState<LabamaxState>(() => loadState());
  const [highlightedKloterId, setHighlightedKloterId] = useState<string | null>(
    null
  );
  const [tourOpen, setTourOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const routeRef = useRef(route);
  routeRef.current = route;

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    // A shared kloter link (`#/kloter?share=…`) is imported into local state,
    // then the hash is cleaned so a refresh does not import it again.
    const importSharedKloter = () => {
      const { hasParam, batch: sharedBatch } = parseSharedKloterFromHash();
      if (!hasParam) return;
      if (!sharedBatch) {
        setToastMessage('Tautan patungan tidak valid atau rusak.');
        window.history.replaceState(null, '', `${window.location.pathname}#/kloter`);
        return;
      }
      setState((prev) => {
        const exists = prev.kloters.some((k) => k.id === sharedBatch.id);
        return {
          ...prev,
          kloters: exists
            ? prev.kloters.map((k) => (k.id === sharedBatch.id ? sharedBatch : k))
            : [sharedBatch, ...prev.kloters],
        };
      });
      setHighlightedKloterId(sharedBatch.id);
      setToastMessage(
        `Kloter "${sharedBatch.namaBarang}" (Kec. ${sharedBatch.kecamatan}) berhasil diimpor dari tautan bagikan!`
      );
      window.history.replaceState(null, '', `${window.location.pathname}#/kloter`);
    };

    const syncRouteAndShare = () => {
      const next = getLocationSnapshot();
      withPageTransition(next.route !== routeRef.current, () => {
        routeRef.current = next.route;
        setRoute(next.route);
        setStudioStep(next.studioStep);
        setUnknownPath(next.unknownPath);
      });
      importSharedKloter();
    };

    importSharedKloter();
    window.addEventListener('hashchange', syncRouteAndShare);
    window.addEventListener('popstate', syncRouteAndShare);
    return () => {
      window.removeEventListener('hashchange', syncRouteAndShare);
      window.removeEventListener('popstate', syncRouteAndShare);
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

  const { simulation, simComputeMs } = useMemo(() => {
    if (!isWorkspaceRoute) {
      return { simulation: null, simComputeMs: 0 };
    }
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const sim = simulateBuyers(
      state.sku,
      activeSimChannelRule,
      state.referencePriceRp
    );
    const elapsed =
      typeof performance !== 'undefined' ? performance.now() - t0 : 0;
    return { simulation: sim, simComputeMs: elapsed };
  }, [isWorkspaceRoute, state.sku, activeSimChannelRule, state.referencePriceRp]);

  const navigate = (nextRoute: AppRoute, step?: StudioStep) => {
    if (nextRoute === 'not-found') return;
    if (nextRoute === routeRef.current && nextRoute === 'studio' && step) {
      changeStudioStep(step);
      return;
    }
    withPageTransition(nextRoute !== route, () => {
      routeRef.current = nextRoute;
      setRoute(nextRoute);
      setUnknownPath(null);
      if (nextRoute === 'studio') setStudioStep(step ?? 1);
      if (typeof window !== 'undefined') {
        const nextHash = buildHashForRoute(nextRoute, step);
        if (window.location.pathname !== '/' && window.location.pathname !== '/index.html') {
          window.history.replaceState(null, '', `/${nextHash}`);
        } else {
          window.location.hash = nextHash;
        }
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

  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  // Stable identity: the tour lists it as an effect dependency.
  const tourNavigate = useCallback((r: AppRoute, step?: number) => {
    navigateRef.current(r, step as StudioStep | undefined);
  }, []);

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
        {route === 'not-found' ? (
          <NotFoundPage
            unknownPath={unknownPath}
            onGoHome={() => navigate('ringkasan')}
            onOpenStudio={() => navigate('studio', 1)}
          />
        ) : route === 'ringkasan' ? (
          <LandingPage
            channelRules={state.channelRules}
            kloters={state.kloters}
            onOpenStudio={() => navigate('studio')}
            onOpenKloter={() => navigate('kloter')}
            onOpenSimulation={() => navigate('simulasi')}
            onStartTour={() => setTourOpen(true)}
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
                onNotify={setToastMessage}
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
                simComputeMs={simComputeMs}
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

      {tourOpen && (
        <Suspense fallback={null}>
          <GuidedTourOverlay
            activeRoute={route}
            activeStudioStep={studioStep}
            onNavigate={tourNavigate}
            onClose={() => setTourOpen(false)}
          />
        </Suspense>
      )}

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
