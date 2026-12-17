import { useLayoutEffect, useRef, useState } from 'react';
import { Calculator, FlaskConical, Home, PackagePlus, RotateCcw, Tag } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { AppRoute } from '../lib/core/router';

export type { AppRoute };

type NavRoute = Exclude<AppRoute, 'not-found'>;

interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onResetDemo: () => void;
}

const NAV_ITEMS: Array<{ id: NavRoute; label: string; short: string; icon: LucideIcon }> = [
  { id: 'ringkasan', label: 'Ringkasan', short: 'Ringkasan', icon: Home },
  { id: 'studio', label: 'Studio Harga', short: 'Studio', icon: Tag },
  { id: 'simulasi', label: 'Lab Simulasi', short: 'Simulasi', icon: FlaskConical },
  { id: 'kloter', label: 'Patungan Grosir', short: 'Patungan', icon: PackagePlus },
];

/** Thin-line logomark: a rising margin line over a baseline. */
export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <span
      style={{ width: size, height: size, borderRadius: size * 0.3 }}
      className="surface-ocean inline-flex shrink-0 items-center justify-center"
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" width={size * 0.78} height={size * 0.78} fill="none">
        <path
          d="M7 21 L12.5 15 L16.5 18.5 L24.5 10"
          stroke="#C5F3F8"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M7 25 H25" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Navbar({ activeRoute, onNavigate, onResetDemo }: NavbarProps) {
  const segRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);

  // Measure the active item so the white pill can slide between tabs
  useLayoutEffect(() => {
    const measure = () => {
      const active = segRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
      if (active) setPill({ left: active.offsetLeft, width: active.offsetWidth });
      else setPill(null);
    };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [activeRoute]);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line/70 bg-white/85 backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <button
            type="button"
            onClick={() => onNavigate('ringkasan')}
            className="group flex min-h-11 items-center gap-2.5 rounded-lg text-left"
            aria-label="LABAMAX — kembali ke Ringkasan"
          >
            <span className="transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
              <BrandMark size={30} />
            </span>
            <span className="font-display text-[15px] font-bold tracking-[-0.02em] text-ink">
              Labamax
            </span>
          </button>

          <nav aria-label="Navigasi utama" className="hidden md:block">
            <div ref={segRef} className="seg nav-seg relative">
              {pill && <span className="nav-pill" style={{ left: pill.left, width: pill.width }} aria-hidden="true" />}
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={activeRoute === item.id ? 'page' : undefined}
                  className="seg-item px-4"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </nav>

          <button
            type="button"
            onClick={onResetDemo}
            className="btn btn-ghost btn-sm"
            title="Kembalikan semua data demo ke awal"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Reset demo</span>
          </button>
        </div>
      </header>

      {/* Mobile dock: three destinations in a pill, Studio Harga as the round primary action */}
      <nav aria-label="Navigasi utama (seluler)" className="dock md:hidden">
        <div className="dock-pill">
          {NAV_ITEMS.filter((item) => item.id !== 'studio').map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={activeRoute === item.id ? 'page' : undefined}
                className="dock-item"
              >
                <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                <span>{item.short}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => onNavigate('studio')}
          aria-current={activeRoute === 'studio' ? 'page' : undefined}
          aria-label="Studio Harga"
          className="dock-fab"
        >
          <Calculator className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </nav>
    </>
  );
}
