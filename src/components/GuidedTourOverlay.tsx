import { useEffect, useId, useRef, useState } from 'react';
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

export const TOUR_STEPS: readonly GuidedTourStep[] = [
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

interface GuidedTourOverlayProps {
  activeRoute: AppRoute;
  /** Current Studio wizard step, so steps that live on a later step can jump there. */
  activeStudioStep?: number;
  onNavigate: (route: AppRoute, studioStep?: number) => void;
  onClose: () => void;
}

/** How long to wait for a lazy page to mount its target before showing the fallback card. */
const FIND_TIMEOUT_MS = 1500;
const FIND_INTERVAL_MS = 50;
/** Space kept clear above the target for the sticky navbar. */
const TOP_CLEARANCE = 96;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Keys that a focused form control needs for itself (sliders, inputs, menus). */
function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  const role = el.getAttribute('role');
  return role === 'slider' || role === 'spinbutton' || role === 'combobox' || role === 'tab';
}

/**
 * Park the target just under the navbar, once per step. The coachmark card is
 * docked to the bottom, so the top of the viewport is the space it never covers.
 */
function revealTarget(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  // Already parked just under the navbar: leave the scroll alone.
  if (Math.abs(r.top - TOP_CLEARANCE) <= 24) return;
  const top = Math.max(0, r.top + window.scrollY - TOP_CLEARANCE);
  window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

type FindState = 'searching' | 'found' | 'missing';

/**
 * Guided tour as a docked coachmark.
 *
 * Earlier versions drew a cut-out spotlight from `getBoundingClientRect()` and
 * positioned a floating card next to it. That broke on scroll, zoom, route
 * transitions and lazy mounts. This version never measures layout for
 * positioning: the card is docked (bottom-center), and the target is marked
 * with `data-tour-active="true"`, which CSS turns into an outline ring that
 * moves with the element for free.
 */
export function GuidedTourOverlay({
  activeRoute,
  activeStudioStep,
  onNavigate,
  onClose,
}: GuidedTourOverlayProps) {
  const titleId = useId();
  const descId = useId();
  const [stepIndex, setStepIndex] = useState(0);
  const [findState, setFindState] = useState<FindState>('searching');

  const cardRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const step = TOUR_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  const wrongStudioStep =
    step.route === 'studio' &&
    step.studioStep !== undefined &&
    activeStudioStep !== step.studioStep;
  const onTarget = activeRoute === step.route && !wrongStudioStep;

  // 1. Route + Studio step: ask the app to go where this step lives.
  useEffect(() => {
    if (!onTarget) onNavigate(step.route, step.studioStep);
  }, [onTarget, step.route, step.studioStep, onNavigate]);

  // 2. Find the target (pages are lazy), mark it, scroll it into view once.
  useEffect(() => {
    setFindState('searching');
    if (!onTarget) return;

    let cancelled = false;
    let marked: HTMLElement | null = null;
    let elapsed = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const tryFind = () => {
      if (cancelled) return;
      const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
      if (el) {
        marked = el;
        el.setAttribute('data-tour-active', 'true');
        setFindState('found');
        revealTarget(el);
        // A route change scrolls the page to the top once its transition ends,
        // which can undo the first reveal. Check again after it settles.
        timer = setTimeout(() => {
          if (!cancelled && el.isConnected) revealTarget(el);
        }, prefersReducedMotion() ? 120 : 450);
        return;
      }
      elapsed += FIND_INTERVAL_MS;
      if (elapsed >= FIND_TIMEOUT_MS) {
        setFindState('missing');
        return;
      }
      timer = setTimeout(tryFind, FIND_INTERVAL_MS);
    };
    tryFind();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      marked?.removeAttribute('data-tour-active');
    };
  }, [onTarget, step.target, step.id]);

  // 3. A re-render of the page can replace the target node (e.g. a keyed section).
  //    Keep the ring on whatever node currently carries the data-tour attribute.
  useEffect(() => {
    if (findState !== 'found' || typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(() => {
      const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
      if (el && el.getAttribute('data-tour-active') !== 'true') {
        document
          .querySelectorAll('[data-tour-active="true"]')
          .forEach((n) => n.removeAttribute('data-tour-active'));
        el.setAttribute('data-tour-active', 'true');
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [findState, step.target]);

  // 4. Focus: remember the opener, move focus into the card on every step, restore on close.
  useEffect(() => {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Room under the page the size of the docked card, so a target at the very
    // end of a short page can still scroll up clear of the card.
    document.documentElement.classList.add('tour-open');
    return () => {
      document.documentElement.classList.remove('tour-open');
      document
        .querySelectorAll('[data-tour-active="true"]')
        .forEach((n) => n.removeAttribute('data-tour-active'));
      const back = returnFocusRef.current;
      if (back && back.isConnected) back.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [stepIndex]);

  const goPrev = () => setStepIndex((i) => Math.max(0, i - 1));
  const goNext = () => {
    if (stepIndex >= TOUR_STEPS.length - 1) {
      onCloseRef.current();
      return;
    }
    setStepIndex((i) => i + 1);
  };
  const goNextRef = useRef(goNext);
  goNextRef.current = goNext;

  // 5. Keyboard: Escape closes, arrows step. Arrows are left alone inside form controls.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey || isTypingTarget(e.target)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNextRef.current();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStepIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const missing = findState === 'missing';

  return (
    <div className="no-print" data-tour-overlay="true">
      {/* Only the fallback dims the page: a docked card must never trap the controls it explains. */}
      {missing && (
        <div aria-hidden="true" className="fixed inset-0 z-50 bg-[rgb(8_15_30/0.36)]" />
      )}

      <div
        ref={cardRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby={titleId}
        aria-describedby={descId}
        data-tour-card={missing ? 'center' : 'docked'}
        className={
          missing
            ? 'fixed left-1/2 top-1/2 z-[60] w-[min(28rem,calc(100vw-1.5rem))] max-h-[85dvh] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-(--hair-strong) bg-surface p-5 shadow-[0_20px_50px_-12px_rgb(15_23_42/0.45)]'
            : 'fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[60] mx-auto max-h-[min(58dvh,26rem)] max-w-[30rem] overflow-y-auto rounded-2xl border border-(--hair-strong) bg-surface p-4 shadow-[0_20px_50px_-12px_rgb(15_23_42/0.42)] sm:bottom-6 sm:p-5'
        }
      >
        <div key={step.id} className="tour-card-in">
          {/* Header: step progress + close */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent-tint px-2.5 py-0.5 font-mono-num font-semibold text-accent">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                Langkah {stepIndex + 1} dari {TOUR_STEPS.length}
              </span>
              <span className="truncate font-medium text-ink-muted">{step.pillar}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup tur interaktif"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-subtle hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Progress segments */}
          <div className="mt-2 grid grid-cols-6 gap-1.5" aria-hidden="true">
            {TOUR_STEPS.map((s, idx) => (
              <span
                key={s.id}
                className={`h-1 rounded-full transition-colors ${idx <= stepIndex ? 'bg-accent' : 'bg-subtle'}`}
              />
            ))}
          </div>

          <h2
            id={titleId}
            ref={headingRef}
            tabIndex={-1}
            className="tour-title mt-3 text-base font-bold leading-snug tracking-tight text-ink"
          >
            {step.title}
          </h2>

          <div id={descId}>
            {missing && (
              <p role="status" className="mt-2 rounded-xl bg-subtle px-3 py-2 text-xs text-ink-muted">
                Bagian ini belum tampil di layar. Penjelasannya tetap bisa kamu baca di sini.
              </p>
            )}
            <dl className="mt-3 space-y-2 text-[13px] leading-relaxed">
              <div className="rounded-xl border border-(--hair) bg-ground px-3 py-2">
                <dt className="text-[11px] font-bold uppercase tracking-[0.06em] text-danger-fg">Masalah UMKM</dt>
                <dd className="mt-0.5 text-ink">{step.masalah}</dd>
              </div>
              <div className="rounded-xl border border-accent/20 bg-accent-tint/55 px-3 py-2">
                <dt className="text-[11px] font-bold uppercase tracking-[0.06em] text-accent">Kenapa Fitur Ini Ada</dt>
                <dd className="mt-0.5 text-ink">{step.kenapa}</dd>
              </div>
            </dl>
          </div>

          {/* Controls */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-(--hair) pt-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-2 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              Lewati
            </button>
            <div className="flex items-center gap-2">
              {!isFirst && (
                <button type="button" onClick={goPrev} className="btn btn-outline btn-sm min-h-11">
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Kembali
                </button>
              )}
              <button type="button" onClick={goNext} className="btn btn-primary btn-sm min-h-11">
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
          <p className="mt-1 hidden text-right text-[11px] text-ink-muted sm:block">
            <kbd className="font-mono-num">←</kbd> <kbd className="font-mono-num">→</kbd> pindah langkah ·{' '}
            <kbd className="font-mono-num">Esc</kbd> tutup
          </p>
        </div>
      </div>
    </div>
  );
}
