import { useEffect, useState } from 'react';
import { Navbar, type AppRoute } from './components/Navbar';
import type { ChannelId, SkuInput, SkuPreset } from './lib/core/types';
import {
  getDefaultChannelRules,
  loadState,
  resetDemo,
  saveState,
  type LabamaxState,
} from './lib/storage/demo-store';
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

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const onHashChange = () => setRoute(parseRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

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
  };

  return (
    <div className="min-h-screen bg-ground text-ink">
      <Navbar
        activeRoute={route}
        onNavigate={navigate}
        onResetDemo={handleResetDemo}
      />

      {route === 'studio' ? (
        <MarginStudioPage
          activePresetId={state.activePresetId}
          sku={state.sku}
          referencePriceRp={state.referencePriceRp}
          channelRules={state.channelRules}
          selectedSimChannelId={state.selectedSimChannelId}
          onSelectPreset={handleSelectPreset}
          onUpdateSku={handleUpdateSku}
          onSelectSimChannel={handleSelectSimChannel}
          onUpdateFee={handleUpdateFee}
          onResetDefaultFees={handleResetDefaultFees}
        />
      ) : (
        <main className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6">
          <h1 className="text-xl font-bold text-ink">
            {route === 'simulasi'
              ? 'Simulasi 300 Pembeli (Tahap 3)'
              : 'Ringkasan Produk (Tahap 4)'}
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Halaman ini disiapkan pada fase berikutnya. Gunakan Studio Margin
            untuk menguji harga, diskon promo, dan potongan kanal secara
            langsung.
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
  );
}
