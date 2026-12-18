import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import labamaxTypeLogo from '../Labamax Type.svg';
import { ArrowLeft, ArrowRight, Check, Maximize2, Minimize2 } from 'lucide-react';
import { SECTION_LABELS, SECTION_PILLS, slideTone, type DeckSection, type FeatureVisual, type PitchSlide, type PitchStat } from '../data/pitch-deck';

export interface PitchDeckAction {
  label: string;
  onClick: () => void;
  primary?: boolean;
}

interface PitchDeckProps {
  slides: PitchSlide[];
  /** Buttons on the closing slide (e.g. open Studio, start the tour). */
  actions?: PitchDeckAction[];
  onSlideChange?: (index: number) => void;
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Slide deck that lives inside a page: 16:9 on desktop, 4:5 on phones.
 * Arrow keys, swipe, or the bar below to move; full screen for presenting.
 * Slide text is sized in container units, so it scales with the stage.
 */
export function PitchDeck({ slides, actions = [], onSlideChange }: PitchDeckProps) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    onSlideChange?.(index);
  }, [index, onSlideChange]);
  const [fullscreen, setFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const swipeRef = useRef<{ x: number; y: number } | null>(null);
  const total = slides.length;
  const current = slides[Math.min(index, total - 1)];

  // Consecutive slides of one section form a group in the bottom navigation.
  const groups = useMemo(() => {
    const out: Array<{ section?: DeckSection; start: number; count: number }> = [];
    slides.forEach((slide, i) => {
      const last = out[out.length - 1];
      if (last && last.section === slide.section) last.count += 1;
      else out.push({ section: slide.section, start: i, count: 1 });
    });
    return out;
  }, [slides]);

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
      {/* Left rail on desktop (Google Docs tabs), compact footer strip on mobile */}
      <aside className="deck-rail group md:col-start-1 md:row-start-1" aria-label="Daftar bagian slide">
        <div className="deck-count flex flex-col items-end text-right" aria-hidden="true">
          <span className="deck-count-num">
            <span className="text-ink">{pad(index + 1)}</span> / {pad(total)}
          </span>
          <span className="deck-count-label">{current.label}</span>
          {current.section && <span className="deck-count-section"> · {SECTION_LABELS[current.section]}</span>}
        </div>

        <nav className="deck-sections" aria-label="Bagian presentasi">
          {groups.map((g) => {
            if (!g.section && g.start === 0) return null;
            const active = index >= g.start && index < g.start + g.count;
            return (
              <div
                key={g.start}
                className="deck-section"
                data-active={active || undefined}
                data-labelled={g.section ? true : undefined}
                style={{ flexGrow: g.count }}
              >
                {g.section ? (
                  <button
                    type="button"
                    className="deck-section-label w-full text-right"
                    onClick={() => go(g.start)}
                    aria-current={active ? 'true' : undefined}
                  >
                    {SECTION_LABELS[g.section]}
                  </button>
                ) : (
                  <span className="deck-section-label" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      <div
        className="deck-stage"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipeRef.current = null)}
      >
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
            data-tone={slideTone(slide)}
            className="deck-slide"
          >
            <SlideBody slide={slide} actions={actions} onAction={runAction} />
            {slide.kind !== 'image' && slide.kind !== 'cover' && (
              <p className="ds-foot" aria-hidden="true">
                {i + 1}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Group 2: Progress bars underneath the carousel, grouped by title */}
      <div className="mt-3 flex w-full items-center gap-3 md:col-start-2" aria-label="Progres slide">
        {groups.map((g) => (
          <div
            key={g.start}
            className="deck-progress flex min-w-0 items-center gap-1"
            style={{ flexGrow: g.count, flexBasis: 0 }}
          >
            {slides.slice(g.start, g.start + g.count).map((slide, j) => {
              const i = g.start + j;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Slide ${i + 1}: ${slide.label}`}
                  aria-current={i === index ? 'step' : undefined}
                  className="deck-tick flex-1"
                  data-on={i <= index || undefined}
                />
              );
            })}
          </div>
        ))}
      </div>

      {/* Right rail on desktop (vertical nav + fullscreen), inline controls on mobile */}
      <div className="deck-buttons items-start justify-self-start md:col-start-3 md:row-start-1">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Slide sebelumnya" className="deck-nav deck-nav-primary">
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
            className="deck-nav deck-nav-primary"
          >
            {fullscreen ? (
              <Minimize2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        )}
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
        <div className="ds-cover">
          <div className="ds-fill">
            <SlidePills slide={slide} />
            <div className="ds-push">
              <p className="mb-1.5 text-sm font-bold tracking-wide text-white/85 sm:text-base">
                Yuk kenalan sama
              </p>
              <img
                src={labamaxTypeLogo}
                alt={slide.title}
                className="my-2 h-20 max-w-full w-auto object-contain brightness-0 invert sm:h-28"
              />
              <p className="ds-tagline">{slide.tagline}</p>
            </div>
            <ul className="ds-tags">
              {slide.tags.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <AppShots shots={slide.shots} />
        </div>
      );

    case 'context':
      return <ContextSlide slide={slide} />;

    case 'keyissue':
      return (
        <div className="ds-fill">
          <SlidePills slide={slide} />
          <h3 className="ds-title">{slide.title}</h3>
          <div className="ds-issue ds-push">
            <div className="ds-issue-core">
              <p className="ds-issue-tag">key issue</p>
              <p className="ds-issue-text">{slide.issue}</p>
              <p className="ds-small ds-issue-body">{slide.issueBody}</p>
            </div>
            <ol className="ds-issue-causes">
              {slide.causes.map((c, i) => (
                <li key={c.title}>
                  <span className="ds-issue-n">{i + 1}</span>
                  <div>
                    <p className="ds-issue-cause">{c.title}</p>
                    <p className="ds-small ds-muted">{c.body}</p>
                  </div>
                  <p className="ds-issue-stat">{c.stat}</p>
                </li>
              ))}
            </ol>
            <div className="ds-issue-result">
              <p className="ds-small">{slide.consequence.label}</p>
              <p className="ds-issue-value">{slide.consequence.value}</p>
              <p className="ds-small">{slide.consequence.body}</p>
            </div>
          </div>
          {slide.note && <p className="ds-note">{slide.note}</p>}
        </div>
      );

    case 'arch':
      return (
        <div className="ds-fill">
          <SlidePills slide={slide} />
          <h3 className="ds-title">{slide.title}</h3>
          <div className="ds-push">
            <p className="ds-arch-frame" aria-hidden="true">
              <span>browser pengguna</span>
            </p>
            <ol className="ds-arch">
              {slide.layers.map((l, i) => (
                <li key={l.name}>
                  <p className="ds-arch-n">{String(i + 1).padStart(2, '0')}</p>
                  <p className="ds-label">{l.name}</p>
                  <p className="ds-arch-tech">{l.tech}</p>
                  <p className="ds-small ds-muted">{l.body}</p>
                </li>
              ))}
            </ol>
            <ul className="ds-chips">
              {slide.principles.map((p) => (
                <li key={p}>
                  <Check aria-hidden="true" strokeWidth={2.5} />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
      );

    case 'pipeline':
      return (
        <div className="ds-fill">
          <SlidePills slide={slide} />
          <h3 className="ds-title">{slide.title}</h3>
          <div className="ds-push">
            <ol className="ds-pipe">
              {slide.steps.map((st) => (
                <li key={st.name} data-gate={st.checks ? true : undefined}>
                  <p className="ds-pipe-name">{st.name}</p>
                  <p className="ds-small ds-muted">{st.body}</p>
                  {st.checks && (
                    <ul className="ds-pipe-checks">
                      {st.checks.map((c) => (
                        <li key={c}>
                          <Check aria-hidden="true" strokeWidth={2.5} />
                          {c}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
            <div className="ds-cols ds-pipe-stats" style={{ '--cols': slide.stats.length } as CSSProperties}>
              {slide.stats.map((p) => (
                <StatBlock key={p.label} stat={p} />
              ))}
            </div>
          </div>
        </div>
      );

    case 'points':
      return (
        <div className="ds-fill">
          <SlidePills slide={slide} />
          <h3 className="ds-title">{slide.title}</h3>
          {slide.lead && <p className="ds-lead">{slide.lead}</p>}
          <div className={`ds-cols ds-push${slide.big ? ' ds-big' : ''}`} style={{ '--cols': slide.points.length } as CSSProperties}>
            {slide.points.map((p) => (
              <StatBlock key={p.label} stat={p} />
            ))}
          </div>
          {slide.note && <p className="ds-note">{slide.note}</p>}
        </div>
      );

    case 'quote':
      return (
        <div className="ds-fill">
          <SlidePills slide={slide} />
          <h3 className="ds-title">{slide.title}</h3>
          <div className="ds-split ds-push">
            <figure className="ds-quote">
              <span className="ds-quote-mark" aria-hidden="true">“</span>
              <blockquote>{slide.quote}</blockquote>
              <figcaption className="ds-small ds-muted">{slide.cite}</figcaption>
            </figure>
            <div className="ds-stack">
              {slide.stats.map((p) => (
                <StatBlock key={p.label} stat={p} />
              ))}
            </div>
          </div>
          {slide.note && <p className="ds-note">{slide.note}</p>}
        </div>
      );

    case 'timeline':
      return (
        <div className="ds-fill">
          <SlidePills slide={slide} />
          <h3 className="ds-title">{slide.title}</h3>
          {slide.lead && <p className="ds-lead">{slide.lead}</p>}
          <ol className="ds-timeline ds-push" style={{ '--cols': slide.events.length } as CSSProperties}>
            {slide.events.map((e) => (
              <li key={e.date + e.title} data-highlight={e.highlight || undefined}>
                <span className="ds-tl-dot" aria-hidden="true" />
                <p className="ds-tl-date">{e.date}</p>
                <p className="ds-tl-title">{e.title}</p>
                <p className="ds-small ds-muted">{e.body}</p>
              </li>
            ))}
          </ol>
          {slide.note && <p className="ds-note">{slide.note}</p>}
        </div>
      );

    case 'waterfall':
      return <WaterfallSlide slide={slide} />;

    case 'bars':
      return (
        <div className="ds-fill">
          <SlidePills slide={slide} />
          <h3 className="ds-title">{slide.title}</h3>
          <div className="ds-split ds-push">
            <figure>
              <figcaption className="ds-small ds-muted">{slide.caption}</figcaption>
              <ul className="ds-hbars">
                {slide.rows.map((r) => (
                  <li key={r.label} data-highlight={r.highlight || undefined}>
                    <div className="ds-hbar-head">
                      <span className="ds-hbar-label">{r.label}</span>
                      <span className="ds-hbar-value">{r.pct}%</span>
                    </div>
                    <span className="ds-hbar-track" aria-hidden="true">
                      <span className="ds-hbar-fill" style={{ width: `${r.pct}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            </figure>
            <div className="ds-stack">
              {slide.aside.map((p) => (
                <StatBlock key={p.label} stat={p} />
              ))}
            </div>
          </div>
          {slide.note && <p className="ds-note">{slide.note}</p>}
        </div>
      );

    case 'bridge':
      return (
        <div className="ds-fill">
          <SlidePills slide={slide} />
          <h3 className="ds-title">{slide.title}</h3>
          <div className="ds-bridge ds-push">
            <div className="ds-bridge-head" aria-hidden="true">
              <span>masalah</span>
              <span>pertanyaan penjual</span>
              <span>jawaban labamax</span>
            </div>
            <ol>
              {slide.rows.map((r) => (
                <li key={r.n}>
                  <p className="ds-bridge-problem">
                    <span className="sr-only">Masalah: </span>
                    {r.problem}
                  </p>
                  <p className="ds-bridge-q">
                    <span className="sr-only">Pertanyaan: </span>
                    {r.question}
                  </p>
                  <p className="ds-bridge-feature">
                    <span className="ds-bridge-n">{r.n}</span>
                    <span className="sr-only">Jawaban: </span>
                    {r.feature}
                    <ArrowRight aria-hidden="true" strokeWidth={2} />
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      );

    case 'feature':
      return (
        <div className="ds-fill">
          <SlidePills slide={slide} />
          <div className="ds-feature ds-center">
            <div className="ds-feature-copy">
              <h3 className="ds-title ds-title-sm">{slide.title}</h3>
              <p className="ds-answers">{slide.answers}</p>
              <ul className="ds-bullets">
                {slide.bullets.map((b) => (
                  <li key={b}>
                    <span className="ds-check" aria-hidden="true">
                      <Check strokeWidth={2.5} />
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
            <FeatureChart visual={slide.visual} />
          </div>
          {slide.note && <p className="ds-note">{slide.note}</p>}
        </div>
      );

    case 'sources':
      return (
        <div className="ds-fill">
          <SlidePills slide={slide} />
          <h3 className="ds-title ds-title-sm">{slide.title}</h3>
          <ol className="ds-sources ds-center">
            {slide.items.map((it) => (
              <li key={it.ref}>
                <p className="ds-sources-ref">{it.ref}</p>
                <p className="ds-muted">{it.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      );

    case 'roadmap':
      return (
        <div className="ds-fill">
          <SlidePills slide={slide} />
          <h3 className="ds-title">{slide.title}</h3>
          <p className="ds-lead">
            <b className="ds-road-nowlabel">{slide.now.label}:</b> {slide.now.body}
          </p>
          <div className="ds-road ds-push">
            <ol className="ds-road-phases">
              {slide.phases.map((ph) => (
                <li key={ph.year}>
                  <span className="ds-road-dot" aria-hidden="true" />
                  <p className="ds-road-year">{ph.year}</p>
                  <p className="ds-label">{ph.name}</p>
                  <ul className="ds-road-items">
                    {ph.items.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                  <p className="ds-road-partner-label">LABAMAX × calon mitra</p>
                  <ul className="ds-road-partners">
                    {ph.partners.map((pt) => (
                      <li key={pt.name}>
                        <b>{pt.name}</b>
                        <span className="ds-road-role">{pt.role}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
          {slide.note && <p className="ds-note">{slide.note}</p>}
        </div>
      );

    case 'pillars':
      return (
        <div className="ds-fill">
          <SlidePills slide={slide} />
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

    case 'flow': {
      const maxMargin = Math.max(1, ...slide.steps.map((st) => st.margin ?? 0));
      const hasBars = slide.steps.some((st) => st.margin !== undefined);
      return (
        <div className="ds-fill">
          <SlidePills slide={slide} />
          <h3 className="ds-title">{slide.title}</h3>
          {slide.lead && <p className="ds-lead">{slide.lead}</p>}
          <ol
            className={`ds-flow ${hasBars ? 'ds-flow-bars' : 'ds-push'}`}
            style={{ '--cols': slide.steps.length } as CSSProperties}
          >
            {slide.steps.map((st) => (
              <li key={st.label} className="ds-step" data-tone={st.tone}>
                {st.margin !== undefined && (
                  <div className="ds-step-bar" aria-hidden="true">
                    <span className="ds-step-margin">{formatPctShort(st.margin)}</span>
                    <span className="ds-step-fill" style={{ height: `${(Math.max(0, st.margin) / maxMargin) * 100}%` }} />
                  </div>
                )}
                <p className="ds-small ds-muted">{st.label}</p>
                <p className="ds-value">{st.value}</p>
                <p className="ds-small ds-muted">
                  {st.margin !== undefined && <span className="sr-only">Margin {formatPctShort(st.margin)}. </span>}
                  {st.note}
                </p>
              </li>
            ))}
          </ol>
        </div>
      );
    }

    case 'list':
      return (
        <div className="ds-fill">
          <SlidePills slide={slide} />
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
        <div className={slide.shots ? 'ds-cover' : 'ds-fill'}>
          <div className="ds-fill">
            <SlidePills slide={slide} />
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
          {slide.shots && <AppShots shots={slide.shots} />}
        </div>
      );

    case 'image':
      return <img src={slide.src} alt={slide.alt} className="h-full w-full object-contain" loading="lazy" draggable={false} />;
  }
}


function AppShots({ shots }: { shots: Array<{ src: string; label: string }> }) {
  return (
    <ul className="ds-shots" aria-label="Halaman fitur LABAMAX">
      {shots.map((shot, i) => (
        <li key={shot.src} className="ds-shot" style={{ '--i': i } as CSSProperties}>
          <img src={shot.src} alt={`Tampilan ${shot.label}`} loading="lazy" draggable={false} />
          <span className="ds-shot-label">{shot.label}</span>
        </li>
      ))}
    </ul>
  );
}

const formatPctShort = (n: number) => `${n.toFixed(1).replace('.', ',')}%`;

function SlidePills({ slide }: { slide: PitchSlide }) {
  const main = slide.section ? SECTION_PILLS[slide.section] : slide.pill;
  if (!main && !slide.kicker) return null;
  return (
    <p className="ds-pills">
      {main && (
        <span className="ds-pill" data-section={slide.section ?? 'none'}>
          {main}
        </span>
      )}
      {slide.kicker && <span className="ds-pill ds-pill-ghost">{slide.kicker}</span>}
    </p>
  );
}

function StatBlock({ stat }: { stat: PitchStat }) {
  return (
    <div className="ds-point">
      <p className="ds-stat">{stat.stat}</p>
      <div>
        <p className="ds-label">{stat.label}</p>
        {stat.meter !== undefined && (
          <span className="ds-meter" aria-hidden="true">
            <span style={{ width: `${Math.min(100, Math.max(0, stat.meter))}%` }} />
          </span>
        )}
        <p className="ds-body ds-muted">{stat.body}</p>
      </div>
    </div>
  );
}

function ContextSlide({ slide }: { slide: Extract<PitchSlide, { kind: 'context' }> }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <div className="ds-fill">
      <SlidePills slide={slide} />
      <h3 className="ds-title">{slide.title}</h3>
      <div className="ds-ctx ds-push">
        <figure className="ds-ctx-card ds-ctx-waffle">
          <div className="ds-waffle" aria-hidden="true">
            {Array.from({ length: 100 }, (_, i) => (
              <span key={i} data-on={i < slide.waffle.pct || undefined} />
            ))}
          </div>
          <figcaption>
            <p className="ds-stat">{slide.waffle.pct}%</p>
            <p className="ds-label">{slide.waffle.label}</p>
            <p className="ds-small ds-muted">{slide.waffle.body}</p>
          </figcaption>
        </figure>
        <figure className="ds-ctx-card">
          <div className="ds-donut" aria-hidden="true">
            <svg viewBox="0 0 100 100">
              <circle cx="50" cy="50" r={r} className="ds-donut-track" />
              <circle
                cx="50"
                cy="50"
                r={r}
                className="ds-donut-fill"
                strokeDasharray={`${(slide.donut.pct / 100) * c} ${c}`}
                transform="rotate(-90 50 50)"
              />
            </svg>
            <span className="ds-donut-value">{slide.donut.stat}</span>
          </div>
          <figcaption>
            <p className="ds-label">{slide.donut.label}</p>
            <p className="ds-small ds-muted">{slide.donut.body}</p>
          </figcaption>
        </figure>
        <figure className="ds-ctx-card ds-ctx-dark">
          <p className="ds-stat">{slide.units.stat}</p>
          <p className="ds-label">{slide.units.label}</p>
          <p className="ds-small">{slide.units.body}</p>
        </figure>
        <p className="ds-takeaway">
          <span className="ds-takeaway-tag">inti</span>
          {slide.takeaway}
        </p>
      </div>
      {slide.note && <p className="ds-note">{slide.note}</p>}
    </div>
  );
}

const rpPlain = (n: number) => `Rp ${Math.round(n).toLocaleString('id-ID')}`;

function WaterfallSlide({ slide }: { slide: Extract<PitchSlide, { kind: 'waterfall' }> }) {
  const groups: Array<{ id: 'promo' | 'potongan' | 'modal' | 'laba'; name: string }> = [
    { id: 'promo', name: 'Diskon promo' },
    { id: 'potongan', name: 'Potongan kanal' },
    { id: 'modal', name: 'Modal' },
    { id: 'laba', name: 'Laba bersih' },
  ];
  const sum = (g: string) => slide.segments.filter((s) => s.group === g).reduce((a, s) => a + s.amount, 0);
  return (
    <div className="ds-fill">
      <SlidePills slide={slide} />
      <h3 className="ds-title">{slide.title}</h3>
      <div className="ds-push">
        <figure className="ds-wf">
          <figcaption className="sr-only">
            Rincian harga {rpPlain(slide.total)}: {slide.segments.map((s) => `${s.label} ${rpPlain(s.amount)}`).join(', ')}.
          </figcaption>
          <div className="ds-wf-bar" aria-hidden="true">
            {slide.segments
              .filter((s) => s.amount > 0)
              .map((s) => (
                <span
                  key={s.label}
                  className="ds-wf-seg"
                  data-group={s.group}
                  style={{ flexGrow: s.amount }}
                  title={`${s.label}: ${rpPlain(s.amount)}`}
                />
              ))}
          </div>
          <ul className="ds-wf-legend" aria-hidden="true">
            {groups.map((g) => (
              <li key={g.id} data-group={g.id}>
                <span className="ds-wf-swatch" />
                <span className="ds-wf-name">{g.name}</span>
                <span className="ds-wf-amt">{rpPlain(sum(g.id))}</span>
              </li>
            ))}
          </ul>
          <p className="ds-wf-detail" aria-hidden="true">
            {slide.segments
              .filter((s) => s.group === 'potongan')
              .map((s) => `${s.label} ${rpPlain(s.amount)}`)
              .join(' · ')}
          </p>
        </figure>
        <div className="ds-cols ds-wf-callouts" style={{ '--cols': slide.callouts.length } as CSSProperties}>
          {slide.callouts.map((p) => (
            <StatBlock key={p.label} stat={p} />
          ))}
        </div>
      </div>
      {slide.note && <p className="ds-note">{slide.note}</p>}
    </div>
  );
}

function FeatureChart({ visual }: { visual: FeatureVisual }) {
  switch (visual.type) {
    case 'bars': {
      const max = Math.max(1, ...visual.rows.map((r) => r.value));
      return (
        <figure className="ds-viz">
          <figcaption className="ds-viz-cap">{visual.caption}</figcaption>
          <ul className="ds-vbars">
            {visual.rows.map((r) => (
              <li key={r.label} data-highlight={r.highlight || undefined} title={`${r.label}: ${r.display}`}>
                <span className="ds-vbar-value">{r.display}</span>
                <span className="ds-vbar-track" aria-hidden="true">
                  <span className="ds-vbar-fill" style={{ height: `${(Math.max(0, r.value) / max) * 100}%` }} />
                </span>
                <span className="ds-vbar-label">{r.label}</span>
                {r.sub && <span className="ds-vbar-sub">{r.sub}</span>}
              </li>
            ))}
          </ul>
        </figure>
      );
    }

    case 'curve': {
      const W = 400;
      const H = 200;
      const xs = visual.points.map((p) => p.x);
      const ys = visual.points.map((p) => p.y);
      const x0 = Math.min(...xs);
      const x1 = Math.max(...xs);
      const y0 = Math.min(0, ...ys);
      const y1 = Math.max(...ys) * 1.4;
      const sx = (x: number) => ((x - x0) / (x1 - x0 || 1)) * W;
      const sy = (y: number) => H - ((y - y0) / (y1 - y0 || 1)) * H;
      const path = (pts: Array<{ x: number; y: number }>) =>
        pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
      const line = path(visual.points);
      // Fill only the profitable part; below zero is the loss zone.
      const zero = sy(0).toFixed(1);
      const area = `${path(visual.points.map((p) => ({ x: p.x, y: Math.max(0, p.y) })))} L${W},${zero} L0,${zero} Z`;
      return (
        <figure className="ds-viz">
          <figcaption className="ds-viz-cap">{visual.caption}</figcaption>
          <div className="ds-curve">
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="ds-curve-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--electric)" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="var(--electric)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <rect x="0" y={sy(0)} width={W} height={Math.max(0, H - sy(0))} className="ds-curve-loss" />
              <path d={area} fill="url(#ds-curve-fill)" />
              <line x1="0" x2={W} y1={sy(0)} y2={sy(0)} className="ds-curve-zero" vectorEffect="non-scaling-stroke" />
              <path d={line} className="ds-curve-line" vectorEffect="non-scaling-stroke" />
            </svg>
            {visual.markers.map((m) => (
              <span
                key={m.label}
                className="ds-curve-marker"
                data-tone={m.tone}
                style={{ left: `${(sx(m.x) / W) * 100}%`, top: `${(sy(m.y) / H) * 100}%` }}
              >
                <span className="ds-curve-tip">
                  <b>{m.value}</b>
                  <span>{m.label}</span>
                </span>
              </span>
            ))}
            <span className="ds-curve-zone" aria-hidden="true">
              <span>zona rugi</span>
            </span>
          </div>
          <div className="ds-curve-axis" aria-hidden="true">
            <span>{visual.xLabels[0]}</span>
            <span>harga jual</span>
            <span>{visual.xLabels[1]}</span>
          </div>
          <p className="sr-only">
            {visual.markers.map((m) => `${m.label}: total laba ${m.value}`).join('. ')}.
          </p>
        </figure>
      );
    }

    case 'compare': {
      const max = Math.max(1, ...visual.rows.map((r) => r.value));
      const fill = Math.min(100, (visual.progress.value / Math.max(1, visual.progress.max)) * 100);
      return (
        <figure className="ds-viz">
          <figcaption className="ds-viz-cap">{visual.caption}</figcaption>
          <ul className="ds-hbars ds-hbars-tight">
            {visual.rows.map((r) => (
              <li key={r.label} data-highlight={r.highlight || undefined}>
                <div className="ds-hbar-head">
                  <span className="ds-hbar-label">{r.label}</span>
                  <span className="ds-hbar-value">{r.display}</span>
                </div>
                <span className="ds-hbar-track" aria-hidden="true">
                  <span className="ds-hbar-fill" style={{ width: `${(r.value / max) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
          <p className="ds-viz-badge">{visual.badge}</p>
          <div className="ds-progress">
            <div className="ds-hbar-head">
              <span className="ds-hbar-label">{visual.progress.label}</span>
              <span className="ds-hbar-value">{visual.progress.display}</span>
            </div>
            <span
              className="ds-progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={visual.progress.max}
              aria-valuenow={visual.progress.value}
              aria-label={visual.progress.label}
            >
              <span className="ds-progress-fill" style={{ width: `${fill}%` }} />
            </span>
          </div>
        </figure>
      );
    }
  }
}
