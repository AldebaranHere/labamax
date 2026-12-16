import { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  Home,
  Package,
  RotateCcw,
  Settings,
  User,
  Users,
} from 'lucide-react';

export type AppRoute = 'ringkasan' | 'studio' | 'simulasi' | 'kloter';

interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onResetDemo: () => void;
  onNotify?: (message: string) => void;
}

const NAV_ITEMS: Array<{
  id: AppRoute;
  label: string;
  short: string;
  Icon: typeof Home;
}> = [
  { id: 'ringkasan', label: 'Ringkasan', short: 'Beranda', Icon: Home },
  { id: 'studio', label: 'Studio Harga', short: 'Studio', Icon: Calculator },
  { id: 'simulasi', label: 'Lab Simulasi', short: 'Simulasi', Icon: Users },
  { id: 'kloter', label: 'Patungan Grosir', short: 'Patungan', Icon: Package },
];

export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center justify-center bg-accent text-white"
      style={{ width: size, height: size, borderRadius: size * 0.28 }}
    >
      <svg
        viewBox="0 0 20 20"
        style={{ width: size / 2, height: size / 2 }}
        fill="currentColor"
      >
        <rect x="3" y="11" width="3.2" height="6" rx="1" opacity="0.55" />
        <rect x="8.4" y="7" width="3.2" height="10" rx="1" opacity="0.8" />
        <rect x="13.8" y="3" width="3.2" height="14" rx="1" />
      </svg>
    </span>
  );
}

function FloatingPfp({
  onResetDemo,
  onNotify,
}: {
  onResetDemo: () => void;
  onNotify?: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="fixed top-4 right-4 z-50 sm:right-6">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Menu akun"
        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#121318]/90 text-ink shadow-[0_8px_24px_-6px_rgb(0_0_0/0.6)] backdrop-blur-md transition-all duration-150 hover:scale-105 hover:border-white/30 hover:bg-[#1C1E26] active:scale-95"
      >
        <User className="h-5 w-5 text-ink" strokeWidth={1.9} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Opsi akun"
          className="absolute right-0 mt-2 w-48 origin-top-right rounded-2xl border border-white/12 bg-[#121318]/95 p-1.5 shadow-[0_20px_48px_-12px_rgb(0_0_0/0.75)] backdrop-blur-xl"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onNotify?.('Profil: Akun Demo UMKM (lokal di browser)');
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-ink transition-colors hover:bg-white/10"
          >
            <User className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            Profil
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onNotify?.('Pengaturan: Mode Demo Lokal aktif');
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-ink transition-colors hover:bg-white/10"
          >
            <Settings className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            Pengaturan
          </button>

          <div className="my-1 h-px bg-white/10" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onResetDemo();
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-danger-fg transition-colors hover:bg-danger-bg"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset Demo
          </button>
        </div>
      )}
    </div>
  );
}

export function Navbar({
  activeRoute,
  onNavigate,
  onResetDemo,
  onNotify,
}: NavbarProps) {
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeRoute)
  );

  return (
    <>
      {/* Floating PFP at the very top-right */}
      <FloatingPfp onResetDemo={onResetDemo} onNotify={onNotify} />

      {/* Desktop side navbar (Apple iPadOS-style vertical gliding box + hover expand) */}
      <aside
        aria-label="Navigasi utama"
        className="group fixed top-0 bottom-0 left-0 z-40 hidden w-[68px] flex-col justify-center bg-transparent px-2.5 py-6 transition-[width] duration-200 ease-out hover:w-[224px] md:flex"
      >
        <nav className="relative flex flex-col gap-1.5">
          {/* Vertical gliding active pill */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 left-0 h-11 rounded-xl bg-white/12 shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `translateY(${activeIndex * 50}px)` }}
          />

          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeRoute === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                aria-current={isActive ? 'page' : undefined}
                title={label}
                className={`relative z-10 flex h-11 w-full items-center gap-3.5 overflow-hidden rounded-xl px-3 text-left text-[14px] transition-colors ${
                  isActive
                    ? 'font-semibold text-white'
                    : 'font-medium text-ink-muted hover:bg-white/6 hover:text-white'
                }`}
              >
                <Icon
                  className="h-5 w-5 shrink-0"
                  strokeWidth={isActive ? 2.25 : 1.75}
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                  {label}
                </span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Navigasi utama (seluler)"
        className="tabbar md:hidden"
      >
        {NAV_ITEMS.map(({ id, short, Icon }) => {
          const isActive = activeRoute === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={isActive ? 'page' : undefined}
              className="tabbar-item"
            >
              <Icon
                className="h-6 w-6"
                strokeWidth={isActive ? 2.25 : 1.75}
                aria-hidden="true"
              />
              {short}
            </button>
          );
        })}
      </nav>
    </>
  );
}
