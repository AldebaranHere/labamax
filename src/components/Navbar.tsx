import { RotateCcw } from 'lucide-react';

export type AppRoute = 'ringkasan' | 'studio' | 'simulasi';

interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onResetDemo: () => void;
}

const NAV_ITEMS: Array<{ id: AppRoute; label: string; short: string }> = [
  { id: 'ringkasan', label: 'Ringkasan', short: 'Ringkasan' },
  { id: 'studio', label: 'Studio Margin', short: 'Studio' },
  { id: 'simulasi', label: 'Simulasi 300 Pembeli', short: 'Simulasi' },
];

function NavTabs({
  activeRoute,
  onNavigate,
  compact,
}: {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  compact?: boolean;
}) {
  return (
    <div className={`seg ${compact ? 'w-full' : ''}`}>
      {NAV_ITEMS.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onNavigate(item.id)}
          aria-current={activeRoute === item.id ? 'page' : undefined}
          className="seg-item"
        >
          {compact ? item.short : item.label}
        </button>
      ))}
    </div>
  );
}

export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex items-center justify-center overflow-hidden bg-[linear-gradient(160deg,#10B981,#047857)] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_2px_6px_-2px_rgb(4_120_87/0.5)]"
      style={{ width: size, height: size, borderRadius: size * 0.3 }}
    >
      <svg viewBox="0 0 20 20" style={{ width: size / 2, height: size / 2 }} fill="currentColor">
        <rect x="3" y="11" width="3.2" height="6" rx="1.2" opacity="0.6" />
        <rect x="8.4" y="7" width="3.2" height="10" rx="1.2" opacity="0.85" />
        <rect x="13.8" y="3" width="3.2" height="14" rx="1.2" />
      </svg>
    </span>
  );
}

export function Navbar({ activeRoute, onNavigate, onResetDemo }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-ground/75 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('ringkasan')}
          className="-ml-1 flex min-h-11 items-center gap-2.5 rounded-lg px-1"
          aria-label="LABAMAX, kembali ke ringkasan"
        >
          <BrandMark />
          <span className="text-[15px] font-bold tracking-[-0.02em] text-ink">
            LABAMAX
          </span>
        </button>

        <nav aria-label="Navigasi utama" className="hidden md:block">
          <NavTabs activeRoute={activeRoute} onNavigate={onNavigate} />
        </nav>

        <button
          type="button"
          onClick={onResetDemo}
          className="btn btn-ghost btn-sm"
          aria-label="Reset demo ke preset awal"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Reset Demo</span>
        </button>
      </div>

      <nav
        aria-label="Navigasi utama (seluler)"
        className="mx-auto max-w-7xl px-4 pb-2.5 md:hidden"
      >
        <NavTabs activeRoute={activeRoute} onNavigate={onNavigate} compact />
      </nav>
    </header>
  );
}
