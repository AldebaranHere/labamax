import { Quote } from 'lucide-react';
import { TESTIMONIALS, TESTIMONIALS_ARE_PLACEHOLDER, type Testimonial } from '../data/testimonials';

/** Dark band under the pitch deck: people who use LABAMAX, in their words. */
export function TestimonialsSection() {
  if (TESTIMONIALS.length === 0) return null;
  return (
    <section
      id="pengguna"
      aria-labelledby="pengguna-title"
      className="grain text-white"
      style={{
        background:
          'radial-gradient(50% 60% at 12% 110%, rgb(8 125 193 / 0.30), transparent 65%), radial-gradient(40% 50% at 92% -5%, rgb(114 185 231 / 0.12), transparent 70%), linear-gradient(165deg, #080F1E 0%, #0E1C3D 55%, #152A55 100%)',
      }}
    >
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mono text-white/55">dipakai pelaku umkm</p>
            <h2 id="pengguna-title" className="display mt-4 max-w-xl text-4xl sm:text-[3.25rem]">
              Kata mereka yang sudah cek labanya.
            </h2>
          </div>
          {TESTIMONIALS_ARE_PLACEHOLDER && (
            <p className="testi-flag">Data contoh · diganti hasil survei pengguna</p>
          )}
        </div>

        <ul className="testi-list mt-12">
          {TESTIMONIALS.map((t) => (
            <li key={t.name + t.business} className="testi-card">
              <TestimonialCard t={t} />
            </li>
          ))}
        </ul>
      </div>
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
    <figure className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-3">
        <Quote className="h-6 w-6 text-glacier" strokeWidth={2} aria-hidden="true" />
        {t.tool && <span className="testi-tool">{t.tool}</span>}
      </div>
      <blockquote className="mt-4 flex-1 text-[1.0625rem] leading-relaxed text-white/90">{t.quote}</blockquote>
      <figcaption className="mt-6 flex items-center gap-3 border-t border-white/10 pt-5">
        {t.photo ? (
          <img src={t.photo} alt="" className="testi-avatar object-cover" loading="lazy" width={48} height={48} />
        ) : (
          <span className="testi-avatar" aria-hidden="true">
            {initials}
          </span>
        )}
        <span className="min-w-0">
          <span className="block truncate font-semibold text-white">{t.name}</span>
          <span className="block truncate text-sm text-white/70">{t.business}</span>
          <span className="block truncate text-xs text-white/50">{t.detail}</span>
        </span>
      </figcaption>
    </figure>
  );
}
