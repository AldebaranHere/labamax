import { RotateCcw } from 'lucide-react';

export type AppRoute = 'ringkasan' | 'studio' | 'simulasi' | 'kloter';

interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onResetDemo: () => void;
}

const NAV_ITEMS: Array<{ id: AppRoute; label: string; short: string }> = [
  { id: 'ringkasan', label: 'Ringkasan', short: 'Ringkasan' },
  { id: 'studio', label: 'Studio Harga', short: 'Studio' },
  { id: 'simulasi', label: 'Lab Simulasi', short: 'Simulasi' },
  { id: 'kloter', label: 'Patungan Grosir', short: 'Patungan' },
];

export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center justify-center bg-accent text-white"
      style={{ width: size, height: size, borderRadius: size * 0.28 }}
    >
      <svg viewBox="0 0 20 20" style={{ width: size / 2, height: size / 2 }} fill="currentColor">
        <rect x="3" y="11" width="3.2" height="6" rx="1" opacity="0.55" />
        <rect x="8.4" y="7" width="3.2" height="10" rx="1" opacity="0.8" />
        <rect x="13.8" y="3" width="3.2" height="14" rx="1" />
      </svg>
    </span>
  );
}

function Tabs({ activeRoute, onNavigate, compact }: { activeRoute: AppRoute; onNavigate: (r: AppRoute) => void; compact?: boolean }) {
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

export function Navbar({ activeRoute, onNavigate, onResetDemo }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--hair)] bg-ground/85 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-10">
        <button
          type="button"
          onClick={() => onNavigate('ringkasan')}
          className="-ml-1 flex min-h-11 items-center gap-2.5 rounded-lg px-1"
          aria-label="LABAMAX, kembali ke ringkasan"
        >
          <BrandMark />
          <span className="text-[15px] font-bold tracking-[-0.02em] text-ink">LABAMAX</span>
        </button>

        <nav aria-label="Navigasi utama" className="hidden md:block">
          <Tabs activeRoute={activeRoute} onNavigate={onNavigate} />
        </nav>

        <button type="button" onClick={onResetDemo} className="btn btn-ghost btn-sm" aria-label="Reset demo">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Reset Demo</span>
        </button>
      </div>
      <nav aria-label="Navigasi utama (seluler)" className="px-4 pb-2.5 md:hidden">
        <Tabs activeRoute={activeRoute} onNavigate={onNavigate} compact />
      </nav>
    </header>
  );
}
