import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, Maximize2, Minimize2 } from 'lucide-react';
import type { PitchSlide } from '../data/pitch-deck';

export interface PitchDeckAction {
  label: string;
  onClick: () => void;
  primary?: boolean;
}

interface PitchDeckProps {
  slides: PitchSlide[];
  /** Buttons on the closing slide (e.g. open Studio, start the tour). */
  actions?: PitchDeckAction[];
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Slide deck that lives inside a page: 16:9 on desktop, 4:5 on phones.
 * Arrow keys, swipe, or the bar below to move; full screen for presenting.
 * Slide text is sized in container units, so it scales with the stage.
 */
export function PitchDeck({ slides, actions = [] }: PitchDeckProps) {
  const [index, setIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const swipeRef = useRef<{ x: number; y: number } | null>(null);
  const total = slides.length;
  const current = slides[Math.min(index, total - 1)];

  const go = useCallback((next: number) => setIndex(Math.max(0, Math.min(total - 1, next))), [total]);

  useEffect(() => {
    setCanFullscreen(typeof document !== 'undefined' && Boolean(document.fullscreenEnabled));
    const onChange = () => setFullscreen(document.fullscreenElement === rootRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = () => {
    // The browser may refuse (no permission, iframe); the deck simply stays inline.
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else
      void rootRef.current
        ?.requestFullscreen()
        .then(() => rootRef.current?.focus())
        .catch(() => {});
  };

  const runAction = (action: PitchDeckAction) => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    action.onClick();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 };
    if (e.key in keys) {
      e.preventDefault();
      go(index + keys[e.key]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      go(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      go(total - 1);
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return;
    swipeRef.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) go(index + (dx < 0 ? 1 : -1));
  };

  return (
    <div
      ref={rootRef}
      className="deck"
      role="region"
      aria-roledescription="carousel"
      aria-label="Pitch deck LABAMAX"
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <div className="deck-stage" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (swipeRef.current = null)}>
        {slides.map((slide, i) => (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} dari ${total}: ${slide.label}`}
            aria-hidden={i !== index}
            inert={i !== index}
            data-state={i === index ? 'on' : i < index ? 'past' : 'next'}
            data-kind={slide.kind}
            data-tone={slide.kind === 'cover' || slide.kind === 'closing' ? 'dark' : slide.kind === 'pillars' ? 'frost' : 'light'}
            className="deck-slide"
          >
            <SlideBody slide={slide} actions={actions} onAction={runAction} />
            {slide.kind !== 'image' && (
              <p className="ds-foot" aria-hidden="true">
                <span>labamax</span>
                <span>
                  {pad(i + 1)} / {pad(total)}
                </span>
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="deck-bar">
        <p className="deck-count" aria-hidden="true">
          <span className="text-ink">{pad(index + 1)}</span> / {pad(total)}
          <span className="deck-count-label"> · {current.label}</span>
        </p>

        <div className="deck-progress" role="group" aria-label="Pilih slide">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => go(i)}
              aria-label={`Slide ${i + 1}: ${slide.label}`}
              aria-current={i === index ? 'step' : undefined}
              className="deck-tick"
              data-on={i <= index || undefined}
            />
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Slide sebelumnya" className="deck-nav">
            <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            disabled={index === total - 1}
            aria-label="Slide berikutnya"
            className="deck-nav deck-nav-primary"
          >
            <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </button>
          {canFullscreen && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? 'Keluar layar penuh' : 'Presentasi layar penuh'}
              title={fullscreen ? 'Keluar layar penuh' : 'Presentasi layar penuh'}
              className="deck-nav"
            >
              {fullscreen ? (
                <Minimize2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        Slide {index + 1} dari {total}: {current.label}
      </p>
    </div>
  );
}

function SlideBody({
  slide,
  actions,
  onAction,
}: {
  slide: PitchSlide;
  actions: PitchDeckAction[];
  onAction: (a: PitchDeckAction) => void;
}) {
  switch (slide.kind) {
    case 'cover':
      return (
        <div className="ds-fill">
          <p className="ds-kicker">{slide.kicker}</p>
          <div className="ds-push">
            <h3 className="ds-hero">{slide.title}</h3>
            <p className="ds-tagline">{slide.tagline}</p>
            <p className="ds-body ds-measure mt-[calc(var(--u)*1.6)]">{slide.body}</p>
          </div>
          <ul className="ds-tags">
            {slide.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      );

    case 'points':
      return (
        <div className="ds-fill">
          <p className="ds-kicker">{slide.kicker}</p>
          <h3 className="ds-title">{slide.title}</h3>
          <div className="ds-cols ds-push" style={{ '--cols': slide.points.length } as CSSProperties}>
            {slide.points.map((p) => (
              <div key={p.label} className="ds-point">
                <p className="ds-stat">{p.stat}</p>
                <div>
                  <p className="ds-label">{p.label}</p>
                  <p className="ds-body ds-muted">{p.body}</p>
                </div>
              </div>
            ))}
          </div>
          {slide.note && <p className="ds-note">{slide.note}</p>}
        </div>
      );

    case 'pillars':
      return (
        <div className="ds-fill">
          <p className="ds-kicker">{slide.kicker}</p>
          <h3 className="ds-title">{slide.title}</h3>
          {slide.lead && <p className="ds-lead">{slide.lead}</p>}
          <ol className="ds-cols ds-push" style={{ '--cols': slide.pillars.length } as CSSProperties}>
            {slide.pillars.map((p) => (
              <li key={p.n} className="ds-card">
                <p className="ds-kicker">{p.n}</p>
                <p className="ds-label mt-[calc(var(--u)*1.2)]">{p.name}</p>
                <p className="ds-body ds-muted mt-[calc(var(--u)*0.6)]">{p.body}</p>
              </li>
            ))}
          </ol>
        </div>
      );

    case 'flow':
      return (
        <div className="ds-fill">
          <p className="ds-kicker">{slide.kicker}</p>
          <h3 className="ds-title">{slide.title}</h3>
          {slide.lead && <p className="ds-lead">{slide.lead}</p>}
          <ol className="ds-flow ds-push" style={{ '--cols': slide.steps.length } as CSSProperties}>
            {slide.steps.map((s) => (
              <li key={s.label} className="ds-step" data-tone={s.tone}>
                <p className="ds-small ds-muted">{s.label}</p>
                <p className="ds-value">{s.value}</p>
                <p className="ds-small ds-muted">{s.note}</p>
              </li>
            ))}
          </ol>
        </div>
      );

    case 'list':
      return (
        <div className="ds-fill">
          <p className="ds-kicker">{slide.kicker}</p>
          <h3 className="ds-title">{slide.title}</h3>
          <ul className="ds-list ds-push">
            {slide.items.map((item) => (
              <li key={item.title}>
                <span className="ds-check" aria-hidden="true">
                  <Check strokeWidth={2.5} />
                </span>
                <div>
                  <p className="ds-label">{item.title}</p>
                  <p className="ds-body ds-muted">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      );

    case 'closing':
      return (
        <div className="ds-fill">
          <p className="ds-kicker">{slide.kicker}</p>
          <div className="ds-push">
            <h3 className="ds-hero ds-hero-sm">{slide.title}</h3>
            <p className="ds-body ds-measure mt-[calc(var(--u)*1.6)]">{slide.body}</p>
            {actions.length > 0 && (
              <div className="ds-actions">
                {actions.map((a) => (
                  <button
                    key={a.label}
                    type="button"
                    onClick={() => onAction(a)}
                    className={a.primary ? 'ds-btn ds-btn-primary' : 'ds-btn'}
                  >
                    {a.label}
                    {a.primary && <ArrowRight aria-hidden="true" strokeWidth={2} />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      );

    case 'image':
      return <img src={slide.src} alt={slide.alt} className="h-full w-full object-contain" loading="lazy" draggable={false} />;
  }
}
