import type { LucideIcon } from 'lucide-react';
import { Gift, GraduationCap, Heart, Tag } from 'lucide-react';
import type { BuyerCohortId, CohortSummary } from '../lib/core/types';

/** One figure = this many buyers. 300 buyers → 60 figures: countable at a glance. */
const PER_FIGURE = 5;

const COHORT_META: Record<BuyerCohortId, { icon: LucideIcon; short: string; note: string }> = {
  mahasiswa: { icon: GraduationCap, short: 'Mahasiswa', note: 'peka harga' },
  pemburu_promo: { icon: Tag, short: 'Pemburu promo', note: 'beli kalau diskon ≥ 10%' },
  pelanggan_loyal: { icon: Heart, short: 'Pelanggan loyal', note: 'rela bayar s.d. 1,2×' },
  pembeli_hadiah: { icon: Gift, short: 'Pembeli hadiah', note: 'rela bayar s.d. 1,35×' },
};

type Outcome = 'beli' | 'tunggu' | 'batal';

const OUTCOME: Record<Outcome, { label: string; fill: string; dot: string }> = {
  beli: { label: 'Beli', fill: 'text-profit', dot: 'bg-profit' },
  tunggu: { label: 'Tunggu promo', fill: 'text-caution', dot: 'bg-caution' },
  batal: { label: 'Batal, kemahalan', fill: 'text-loss', dot: 'bg-loss' },
};

/** Split `figures` across outcomes by largest remainder so the icons always add up. */
function allocate(c: CohortSummary): Outcome[] {
  const figures = Math.max(1, Math.round(c.total / PER_FIGURE));
  const raw: [Outcome, number][] = [
    ['beli', (c.beli / c.total) * figures],
    ['tunggu', (c.tungguPromo / c.total) * figures],
    ['batal', (c.batalMahal / c.total) * figures],
  ];
  const counts = raw.map(([k, v]) => [k, Math.floor(v), v - Math.floor(v)] as const);
  let left = figures - counts.reduce((s, [, n]) => s + n, 0);
  const order = [...counts].sort((a, b) => b[2] - a[2]);
  const extra = new Map<Outcome, number>();
  for (const [k] of order) {
    if (left <= 0) break;
    extra.set(k, 1);
    left--;
  }
  return counts.flatMap(([k, n]) => Array<Outcome>(n + (extra.get(k) ?? 0)).fill(k));
}

/** Plain-language verdict for the row, so the eye doesn't have to count. */
function verdict(c: CohortSummary): { text: string; tone: Outcome } {
  const beliPct = c.beli / c.total;
  if (beliPct >= 0.9) return { text: 'Hampir semua beli', tone: 'beli' };
  if (c.beli === 0 && c.batalMahal >= c.tungguPromo) return { text: 'Tidak ada yang beli', tone: 'batal' };
  if (c.batalMahal > c.beli && c.batalMahal >= c.tungguPromo) return { text: 'Kemahalan buat mereka', tone: 'batal' };
  if (c.tungguPromo > c.beli) return { text: 'Nunggu promo dulu', tone: 'tunggu' };
  return { text: `${Math.round(beliPct * 100)}% beli`, tone: 'beli' };
}

function Person({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 12 16" className={`h-4 w-3 shrink-0 transition-colors duration-500 sm:h-5 sm:w-[15px] ${className}`} aria-hidden="true">
      <circle cx="6" cy="3.6" r="3" fill="currentColor" />
      <path d="M0.8 16v-3.2C0.8 9.9 3.1 7.8 6 7.8s5.2 2.1 5.2 5V16z" fill="currentColor" />
    </svg>
  );
}

export function CohortPictogram({ cohorts, priceLabel }: { cohorts: CohortSummary[]; priceLabel: string }) {
  const total = cohorts.reduce((s, c) => s + c.total, 0);
  const totals = {
    beli: cohorts.reduce((s, c) => s + c.beli, 0),
    tunggu: cohorts.reduce((s, c) => s + c.tungguPromo, 0),
    batal: cohorts.reduce((s, c) => s + c.batalMahal, 0),
  };

  return (
    <div className="card p-6 sm:p-8">
      {/* Headline numbers: the answer first */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="heading text-2xl text-ink">Siapa yang beli?</h2>
          <p className="mt-1 text-[15px] text-ink-muted">
            {total} calon pembeli di harga <span className="font-semibold text-ink">{priceLabel}</span>
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-2 sm:gap-3">
          {(Object.keys(OUTCOME) as Outcome[]).map((k) => (
            <div key={k} className="rounded-2xl bg-subtle/70 px-3 py-2.5 sm:px-4">
              <dt className="flex items-center gap-1.5 text-xs text-ink-muted">
                <span className={`h-2 w-2 rounded-full ${OUTCOME[k].dot}`} aria-hidden="true" />
                {OUTCOME[k].label}
              </dt>
              <dd className={`metric mt-1 text-2xl ${totals[k] === 0 ? 'text-ink-muted/60' : 'text-ink'}`}>{totals[k]}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* One row per buyer type; each figure = 5 people */}
      <ul className="mt-8 divide-y divide-line">
        {cohorts.map((c) => {
          const meta = COHORT_META[c.cohort];
          const Icon = meta.icon;
          const figures = allocate(c);
          const v = verdict(c);
          return (
            <li
              key={c.cohort}
              className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-3 py-4 sm:grid-cols-[13rem_1fr_9rem]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-frost text-electric">
                  <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div className="hidden min-w-0 sm:block">
                  <p className="truncate text-[15px] font-semibold text-ink">{meta.short}</p>
                  <p className="truncate text-xs text-ink-muted">
                    {c.total} orang · {meta.note}
                  </p>
                </div>
              </div>

              <div className="min-w-0 sm:hidden">
                <p className="truncate text-[15px] font-semibold text-ink">{meta.short}</p>
                <p className="truncate text-xs text-ink-muted">{c.total} orang · {meta.note}</p>
              </div>

              <div
                className="col-span-3 flex flex-wrap gap-x-[3px] gap-y-1 sm:col-span-1"
                role="img"
                aria-label={`${meta.short}: ${c.beli} beli, ${c.tungguPromo} tunggu promo, ${c.batalMahal} batal dari ${c.total}`}
              >
                {figures.map((o, i) => (
                  <Person key={i} className={OUTCOME[o].fill} />
                ))}
              </div>

              <div className="col-start-3 row-start-1 text-right sm:col-start-auto sm:row-start-auto">
                <p className="metric text-xl text-ink">
                  {c.beli}
                  <span className="text-sm text-ink-muted">/{c.total}</span>
                </p>
                <p
                  className={`text-xs font-semibold ${
                    v.tone === 'beli' ? 'text-safe-fg' : v.tone === 'tunggu' ? 'text-warn-fg' : 'text-danger-fg'
                  }`}
                >
                  {v.text}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-muted">
        <Person className="text-ink-muted/60" /> = {PER_FIGURE} orang
      </p>
    </div>
  );
}
