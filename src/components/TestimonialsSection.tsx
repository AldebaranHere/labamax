import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ArrowLeft, ArrowRight, Quote } from 'lucide-react';
import { TESTIMONIALS, TESTIMONIALS_ARE_PLACEHOLDER, type Testimonial } from '../data/testimonials';

const AUTOPLAY_MS = 6500;

/**
 * Dark band under the pitch deck: people who use LABAMAX, in their words.
 * One row; the centred card is the main one (bigger, light), its neighbours
 * sit smaller and dimmer. Arrows, dots, swipe, or click a side card to move.
 * Advances on its own unless the visitor hovers, focuses or prefers less motion.
 */
export function TestimonialsSection({ allowPlaceholder = false }: { allowPlaceholder?: boolean } = {}) {
  // Never show sample quotes on the live site. The section comes back by itself
  // once real, permissioned quotes are in and TESTIMONIALS_ARE_PLACEHOLDER is false.
  if (TESTIMONIALS.length === 0) return null;
  if (TESTIMONIALS_ARE_PLACEHOLDER && !allowPlaceholder) return null;
  return <TestimonialsCarousel />;
}

function TestimonialsCarousel() {
  const total = TESTIMONIALS.length;
  // Start on the second card so both neighbours show beside the main one
  const [index, setIndex] = useState(() => Math.min(1, Math.max(0, total - 1)));
  const [paused, setPaused] = useState(false);
  const swipeRef = useRef<{ x: number; y: number } | null>(null);

  const go = useCallback((next: number) => setIndex(((next % total) + total) % total), [total]);

  useEffect(() => {
    if (paused || total < 2) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setTimeout(() => go(index + 1), AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [index, paused, total, go]);

  if (total === 0) return null;

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return;
    swipeRef.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.clientY - start.y) * 1.4) go(index + (dx < 0 ? 1 : -1));
  };

  return (
    <section
      id="pengguna"
      aria-labelledby="pengguna-title"
      className="grain overflow-hidden text-white"
      style={{
        background:
          'radial-gradient(50% 60% at 12% 110%, rgb(8 125 193 / 0.30), transparent 65%), radial-gradient(40% 50% at 92% -5%, rgb(114 185 231 / 0.12), transparent 70%), linear-gradient(165deg, #080F1E 0%, #0E1C3D 55%, #152A55 100%)',
      }}
    >
      <div className="mx-auto max-w-6xl px-5 pt-20 sm:px-8 sm:pt-28">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mono text-white/55">dipakai pelaku umkm</p>
            <h2 id="pengguna-title" className="display mt-4 max-w-xl text-4xl sm:text-[3.25rem]">
              Kata mereka yang sudah cek <span className="hl-mark hl-mark-dark hl-mark-late">labanya</span>.
            </h2>
          </div>
          {TESTIMONIALS_ARE_PLACEHOLDER && <p className="testi-flag">Data contoh · diganti hasil survei pengguna</p>}
        </div>
      </div>

      <div
        className="testi-carousel"
        role="region"
        aria-roledescription="carousel"
        aria-label="Testimoni pengguna"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipeRef.current = null)}
      >
        <ul className="testi-track" style={{ '--i': index } as CSSProperties}>
          {TESTIMONIALS.map((t, i) => {
            const active = i === index;
            return (
              <li
                key={t.name + t.business}
                className="testi-slide"
                data-active={active || undefined}
                aria-roledescription="slide"
                aria-label={`${i + 1} dari ${total}`}
                aria-hidden={!active}
                onClick={active ? undefined : () => go(i)}
              >
                <TestimonialCard t={t} />
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mx-auto flex max-w-6xl items-center justify-center gap-4 px-5 pb-20 pt-8 sm:px-8 sm:pb-28">
        <button type="button" className="testi-nav" onClick={() => go(index - 1)} aria-label="Testimoni sebelumnya">
          <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </button>
        <div className="flex items-center gap-2" role="group" aria-label="Pilih testimoni">
          {TESTIMONIALS.map((t, i) => (
            <button
              key={t.name + t.business}
              type="button"
              className="testi-dot"
              data-on={i === index || undefined}
              aria-label={`Testimoni ${i + 1}: ${t.name}`}
              aria-current={i === index ? 'true' : undefined}
              onClick={() => go(i)}
            />
          ))}
        </div>
        <button type="button" className="testi-nav" onClick={() => go(index + 1)} aria-label="Testimoni berikutnya">
          <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        Testimoni {index + 1} dari {total}: {TESTIMONIALS[index].name}, {TESTIMONIALS[index].business}
      </p>
    </section>
  );
}

function TestimonialCard({ t }: { t: Testimonial }) {
  const initials = t.name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <figure className="testi-card">
      <div className="testi-photo">
        {t.photo ? (
          <img src={t.photo} alt={`Foto ${t.name}`} loading="lazy" draggable={false} />
        ) : (
          <span aria-hidden="true">{initials}</span>
        )}
      </div>
      <div className="testi-body">
        <div className="flex items-center justify-between gap-3">
          <Quote className="testi-quote-icon" strokeWidth={2} aria-hidden="true" />
          {t.tool && <span className="testi-tool">{t.tool}</span>}
        </div>
        <blockquote className="testi-quote">{t.quote}</blockquote>
        <figcaption className="testi-who">
          <span className="testi-name">{t.name}</span>
          <span className="testi-biz">{t.business}</span>
          <span className="testi-detail">{t.detail}</span>
        </figcaption>
      </div>
    </figure>
  );
}
