import type { ReactNode } from 'react';
import { Calculator, Home, RotateCcw, Users } from 'lucide-react';
import type { AppRoute } from './Navbar';
import { BrandMark } from './Navbar';

interface AppShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onResetDemo: () => void;
  productName: string;
  children: ReactNode;
}

const ITEMS = [
  { id: 'ringkasan' as const, label: 'Ringkasan', short: 'Beranda', Icon: Home },
  { id: 'studio' as const, label: 'Studio Margin', short: 'Studio', Icon: Calculator },
  { id: 'simulasi' as const, label: 'Simulasi 300 Pembeli', short: 'Simulasi', Icon: Users },
];

/**
 * Workspace shell. Desktop: SaaS sidebar (nav + context + reset).
 * Mobile: compact top bar + iOS bottom tab bar with safe-area padding.
 */
export function AppShell({
  activeRoute,
  onNavigate,
  onResetDemo,
  productName,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-line/80 bg-[#F4F3EF] px-3 py-4 lg:flex">
        <button
          type="button"
          onClick={() => onNavigate('ringkasan')}
          className="flex min-h-11 items-center gap-2.5 rounded-[10px] px-2"
          aria-label="LABAMAX, kembali ke ringkasan"
        >
          <BrandMark />
          <span className="text-[15px] font-bold tracking-[-0.02em] text-ink">LABAMAX</span>
        </button>

        <nav aria-label="Navigasi utama" className="mt-6 space-y-1">
          {ITEMS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={activeRoute === id ? 'page' : undefined}
              className="side-item w-full"
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={activeRoute === id ? 2.25 : 1.75} aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>

        <div className="mt-6 rounded-[14px] bg-surface p-3.5 shadow-[0_0_0_1px_var(--border-subtle)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            Produk aktif
          </p>
          <p className="mt-1 text-sm font-semibold leading-snug text-ink">{productName}</p>
          <p className="mt-1 text-xs text-ink-muted">Ganti produk di bagian atas halaman.</p>
        </div>

        <div className="mt-auto">
          <button type="button" onClick={onResetDemo} className="side-item w-full">
            <RotateCcw className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            Reset demo
          </button>
          <p className="px-3 pt-2 text-[11px] leading-relaxed text-ink-muted">
            Data tersimpan di browser kamu. Tanpa akun, tanpa server.
          </p>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line/70 bg-ground/85 px-4 py-2 backdrop-blur-xl backdrop-saturate-150 lg:hidden">
          <button
            type="button"
            onClick={() => onNavigate('ringkasan')}
            className="flex min-h-11 items-center gap-2"
            aria-label="LABAMAX, kembali ke ringkasan"
          >
            <BrandMark size={28} />
            <span className="text-[15px] font-bold tracking-[-0.02em] text-ink">LABAMAX</span>
          </button>
          <button
            type="button"
            onClick={onResetDemo}
            className="btn btn-ghost btn-sm"
            aria-label="Reset demo"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="pb-[calc(72px+env(safe-area-inset-bottom))] lg:pb-0">{children}</div>
      </div>

      {/* iOS tab bar */}
      <nav aria-label="Navigasi utama (seluler)" className="tabbar lg:hidden">
        {ITEMS.map(({ id, short, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-current={activeRoute === id ? 'page' : undefined}
            className="tabbar-item"
          >
            <Icon className="h-6 w-6" strokeWidth={activeRoute === id ? 2.25 : 1.75} aria-hidden="true" />
            {short}
          </button>
        ))}
      </nav>
    </div>
  );
}
