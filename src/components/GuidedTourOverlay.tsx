import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Compass, X } from 'lucide-react';
import type { AppRoute } from './Navbar';

export interface GuidedTourStep {
  id: string;
  route: AppRoute;
  target: string;
  /** Studio wizard step (1–5) the target lives on, when route is 'studio'. */
  studioStep?: number;
  pillar: string;
  title: string;
  masalah: string;
  kenapa: string;
}

const TOUR_STEPS: readonly GuidedTourStep[] = [
  {
    id: 'studio-controls',
    route: 'studio',
    target: 'studio-controls',
    studioStep: 1,
    pillar: 'Pilar 1 · Studio Harga',
    title: 'Input HPP & Promo Stack (SAPA UMKM −50% & Bundling)',
    masalah:
      'Seller sering lupa menghitung komisi berlapis, PPh 22, dan promo bertumpuk saat menetapkan harga jual.',
    kenapa:
      'Mulai dari 3 input utama plus panel lanjutan agar langsung tahu laba bersih integer-Rupiah sebelum pasang harga.',
  },
  {
    id: 'studio-guardrail',
    route: 'studio',
    target: 'studio-guardrail',
    studioStep: 3,
    pillar: 'Pilar 1 · Studio Harga',
    title: 'Guardrail Anti-Rugi & ROAS Floor',
    masalah:
      'Produk laris terjual, tetapi saldo justru minus atau boncos iklan karena target ROAS terlalu tinggi.',
    kenapa:
      'Fail-closed warning otomatis menghitung Harga Aman Minimum dan batas ROAS iklan maksimal sebelum promo tayang.',
  },
  {
    id: 'studio-bulk',
    route: 'studio',
    target: 'studio-bulk',
    pillar: 'Pilar 1 · Studio Harga',
    title: 'Audit Katalog Massal (CSV / Tempel Excel)',
    masalah:
      'Menghitung puluhan SKU satu per satu di spreadsheet menyita waktu dan rawan salah rumus potongan kanal.',
    kenapa:
      'Tempel langsung dari Excel/CSV untuk memindai SKU Merah/Kuning/Hijau dan ekspor Harga Baru Aman dalam <5 ms.',
  },
  {
    id: 'sim-shock',
    route: 'simulasi',
    target: 'sim-shock',
    pillar: 'Pilar 2 · Lab Simulasi',
    title: 'Efek Domino Kenaikan Bahan Baku',
    masalah:
      'Kenaikan satu bahan baku (mis. susu atau cup +15%) diam-diam menjebol margin banyak menu sekaligus.',
    kenapa:
      'Deteksi menu mana yang jebol duluan dan arahkan langsung ke kloter patungan bahan baku terkait.',
  },
  {
    id: 'sim-swarm',
    route: 'simulasi',
    target: 'sim-swarm',
    pillar: 'Pilar 2 · Lab Simulasi',
    title: 'Simulasi 300 Pembeli & 1.000-Run Monte Carlo VaR',
    masalah:
      'Menaikkan harga sembarangan berisiko mematikan penjualan saat hari sepi.',
    kenapa:
      'Uji sensitivitas harga secara deterministik (0 halusinasi AI) untuk melihat risiko P10 Hari Sepi hingga P90 Ramai.',
  },
  {
    id: 'kloter-catalog',
    route: 'kloter',
    target: 'kloter-catalog',
    pillar: 'Pilar 3 · Patungan Grosir',
    title: 'Patungan Grosir MOQ & Bagikan via QR/WhatsApp',
    masalah:
      'UMKM mikro membayar bahan dan kemasan eceran 30–42% lebih mahal karena tidak tembus MOQ pabrik.',
    kenapa:
      'Patungan kuota MOQ per kecamatan (DP 30%, QR/WA lintas HP tanpa akun) lalu terapkan HPP grosir ke Studio Harga agar margin Hijau tanpa menaikkan harga jual.',
  },
];

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface GuidedTourOverlayProps {
  activeRoute: AppRoute;
  /** Current Studio wizard step, so steps that live on a later step can jump there. */
  activeStudioStep?: number;
  onNavigate: (route: AppRoute, studioStep?: number) => void;
  onClose: () => void;
}

const PAD = 8;
const POPOVER_W = 400;
const POPOVER_EST_H = 310;
const VIEWPORT_MARGIN = 16;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function measureTarget(targetAttr: string): SpotlightRect | null {
  const el = document.querySelector<HTMLElement>(`[data-tour="${targetAttr}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const top = Math.max(8, r.top - PAD);
  const left = Math.max(8, r.left - PAD);
  const right = Math.min(vw - 8, r.right + PAD);
  const bottom = Math.min(vh - 8, r.bottom + PAD);

  const width = Math.max(32, right - left);
  const height = Math.max(32, bottom - top);
  return { top, left, width, height };
}

export function GuidedTourOverlay({
  activeRoute,
  activeStudioStep,
  onNavigate,
  onClose,
}: GuidedTourOverlayProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));
  const [popoverHeight, setPopoverHeight] = useState(POPOVER_EST_H);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const hasScrolledStepRef = useRef<string | null>(null);

  const step = TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  // Navigate automatically when the current step belongs to another route
  const wrongStudioStep =
    step.route === 'studio' &&
    step.studioStep !== undefined &&
    activeStudioStep !== step.studioStep;
  const onTarget = activeRoute === step.route && !wrongStudioStep;

  useEffect(() => {
    if (!onTarget) {
      setRect(null);
      hasScrolledStepRef.current = null;
      onNavigate(step.route, step.studioStep);
    }
  }, [onTarget, step.route, step.studioStep, onNavigate]);

  // Close cleanly on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const syncRect = useCallback(() => {
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    const next = measureTarget(step.target);
    if (next) setRect(next);
    return next;
  }, [step.target]);

  // Wait for lazy-loaded route + target element, scroll into view, and track position
  useEffect(() => {
    if (!onTarget) return;

    let cancelled = false;
    let rafId = 0;
    let settleTimer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;
    const maxAttempts = 120; // ~2s at 60fps

    const attachAndMeasure = () => {
      if (cancelled) return;
      const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
      if (!el) {
        if (attempts < maxAttempts) {
          attempts += 1;
          rafId = window.requestAnimationFrame(attachAndMeasure);
        }
        return;
      }

      if (hasScrolledStepRef.current !== step.id) {
        hasScrolledStepRef.current = step.id;
        el.scrollIntoView({
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          block: 'center',
          inline: 'nearest',
        });
        settleTimer = setTimeout(() => {
          if (!cancelled) syncRect();
        }, prefersReducedMotion() ? 40 : 380);
      }

      syncRect();
    };

    attachAndMeasure();

    const observer = new MutationObserver(() => {
      if (!cancelled) attachAndMeasure();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    const onScrollOrResize = () => {
      if (!cancelled) syncRect();
    };
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (settleTimer) clearTimeout(settleTimer);
      observer.disconnect();
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [onTarget, step.id, step.target, syncRect]);

  // Keep actual popover height measured for accurate desktop placement
  useLayoutEffect(() => {
    if (popoverRef.current) {
      const h = popoverRef.current.getBoundingClientRect().height;
      if (h > 0 && Math.abs(h - popoverHeight) > 4) {
        setPopoverHeight(h);
      }
    }
  }, [stepIndex, rect, viewport.w, popoverHeight]);

  const isMobile = viewport.w < 640;

  const desktopStyle: React.CSSProperties | undefined = (() => {
    if (isMobile) return undefined;
    const w = Math.min(POPOVER_W, viewport.w - VIEWPORT_MARGIN * 2);
    const h = popoverHeight;

    if (!rect) {
      return {
        width: w,
        right: 24,
        bottom: 24,
      };
    }

    const clampLeft = (x: number) =>
      Math.max(VIEWPORT_MARGIN, Math.min(viewport.w - w - VIEWPORT_MARGIN, x));
    const clampTop = (y: number) =>
      Math.max(VIEWPORT_MARGIN, Math.min(viewport.h - h - VIEWPORT_MARGIN, y));

    const spaceBelow = viewport.h - (rect.top + rect.height);
    const spaceAbove = rect.top;
    const spaceRight = viewport.w - (rect.left + rect.width);
    const spaceLeft = rect.left;

    // 1. Prefer below target
    if (spaceBelow >= h + 20) {
      return {
        width: w,
        top: rect.top + rect.height + 14,
        left: clampLeft(rect.left),
      };
    }
    // 2. Try above target
    if (spaceAbove >= h + 20) {
      return {
        width: w,
        top: rect.top - h - 14,
        left: clampLeft(rect.left),
      };
    }
    // 3. Try right of target
    if (spaceRight >= w + 24) {
      return {
        width: w,
        top: clampTop(rect.top),
        left: rect.left + rect.width + 16,
      };
    }
    // 4. Try left of target
    if (spaceLeft >= w + 24) {
      return {
        width: w,
        top: clampTop(rect.top),
        left: rect.left - w - 16,
      };
    }
    // 5. Tall full-width target: pin cleanly at bottom-right
    return {
      width: w,
      right: 24,
      bottom: 24,
    };
  })();

  const handlePrev = () => {
    if (!isFirst) {
      hasScrolledStepRef.current = null;
      setStepIndex((i) => i - 1);
    }
  };

  const handleNext = () => {
    if (isLast) {
      onClose();
      return;
    }
    hasScrolledStepRef.current = null;
    setStepIndex((i) => i + 1);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 pointer-events-none"
      aria-live="polite"
    >
      {/* Subtle dimmed backdrop when target is still mounting */}
      {!rect && (
        <div
          aria-hidden="true"
          className="fixed inset-0 bg-ink/40 transition-opacity duration-200"
        />
      )}

      {/* Spotlight cutout + accent focus ring */}
      {rect && (
        <div
          aria-hidden="true"
          className="fixed rounded-2xl border-2 border-accent transition-[top,left,width,height] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow:
              '0 0 0 4px rgba(8, 125, 193, 0.22), 0 0 0 9999px rgba(8, 15, 30, 0.44)',
          }}
        />
      )}

      {/* Editorial Popover Card (Desktop floating / Mobile bottom sheet) */}
      <div
        ref={popoverRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby="guided-tour-title"
        style={desktopStyle}
        className={
          isMobile
            ? 'pointer-events-auto fixed inset-x-3 bottom-3 max-h-[65dvh] overflow-y-auto rounded-2xl border border-(--hair-strong) bg-surface p-4 shadow-[0_20px_50px_-12px_rgb(15_23_42/0.45)]'
            : 'pointer-events-auto fixed rounded-2xl border border-(--hair-strong) bg-surface p-5 shadow-[0_20px_50px_-12px_rgb(15_23_42/0.42)] transition-[top,left] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
        }
      >
        {/* Header: step progress + close */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-tint px-2.5 py-0.5 font-mono-num font-semibold text-accent">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Langkah {stepIndex + 1} dari {TOUR_STEPS.length}
            </span>
            <span className="truncate font-medium text-ink-muted">
              {step.pillar}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup tur interaktif"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-subtle hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Progress segments */}
        <div
          className="mt-3 grid grid-cols-6 gap-1.5"
          aria-hidden="true"
        >
          {TOUR_STEPS.map((s, idx) => (
            <span
              key={s.id}
              className={`h-1 rounded-full transition-colors ${
                idx <= stepIndex ? 'bg-accent' : 'bg-subtle'
              }`}
            />
          ))}
        </div>

        {/* Title */}
        <h2
          id="guided-tour-title"
          className="mt-3.5 text-base font-bold leading-snug tracking-tight text-ink"
        >
          {step.title}
        </h2>

        {/* Structured Masalah + Kenapa */}
        <dl className="mt-3 space-y-2.5 text-[13px] leading-relaxed">
          <div className="rounded-xl border border-(--hair) bg-ground px-3 py-2">
            <dt className="text-[11px] font-bold uppercase tracking-[0.06em] text-danger-fg">
              Masalah UMKM
            </dt>
            <dd className="mt-0.5 text-ink">{step.masalah}</dd>
          </div>
          <div className="rounded-xl border border-accent/20 bg-accent-tint/55 px-3 py-2">
            <dt className="text-[11px] font-bold uppercase tracking-[0.06em] text-accent">
              Kenapa Fitur Ini Ada
            </dt>
            <dd className="mt-0.5 text-ink">{step.kenapa}</dd>
          </div>
        </dl>

        {/* Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-(--hair) pt-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-2 text-xs font-semibold text-ink-muted hover:text-ink"
          >
            Lewati
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={handlePrev}
                className="btn btn-outline btn-sm"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Kembali
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="btn btn-primary btn-sm"
            >
              {isLast ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Selesai &amp; Coba Sendiri
                </>
              ) : (
                <>
                  Lanjut
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
