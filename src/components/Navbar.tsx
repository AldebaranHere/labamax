import { RotateCcw } from 'lucide-react';

export type AppRoute = 'ringkasan' | 'studio' | 'kloter' | 'simulasi';

interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onResetDemo: () => void;
}

const NAV_ITEMS: Array<{ id: AppRoute; label: string }> = [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'studio', label: 'Studio Margin' },
  { id: 'kloter', label: 'Kloter MOQ' },
  { id: 'simulasi', label: 'Simulasi' },
];

export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <span
      style={{ width: size, height: size }}
      className="inline-flex items-center justify-center rounded-md bg-accent text-sm font-extrabold tracking-tight text-white"
      aria-hidden="true"
    >
      LM
    </span>
  );
}

export function Navbar({ activeRoute, onNavigate, onResetDemo }: NavbarProps) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('ringkasan')}
            className="flex min-h-11 items-center gap-2 rounded-md text-left focus-visible:outline-2"
          >
            <BrandMark />
            <div>
              <span className="block text-base font-extrabold tracking-tight text-ink">
                LABAMAX
              </span>
            </div>
          </button>
        </div>

        <nav
          aria-label="Navigasi utama"
          className="flex flex-wrap items-center gap-1 sm:gap-2"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-11 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-accent-tint font-semibold text-accent'
                    : 'text-ink-muted hover:bg-subtle hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset Demo</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
