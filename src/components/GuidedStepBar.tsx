import { Check } from 'lucide-react';

export type StudioStep = 1 | 2 | 3;

interface GuidedStepBarProps {
  activeStep: StudioStep;
  onSelectStep: (step: StudioStep) => void;
  hasKloterApplied?: boolean;
}

const STEPS: ReadonlyArray<{
  step: StudioStep;
  title: string;
  subtitle: string;
}> = [
  {
    step: 1,
    title: '1. HPP Eceran',
    subtitle: 'Pilih preset atau isi modal bahan & kemasan',
  },
  {
    step: 2,
    title: '2. Target Harga & Kanal',
    subtitle: 'Atur harga jual, diskon promo & SAPA UMKM',
  },
  {
    step: 3,
    title: '3. Hasil & Selamatkan Margin',
    subtitle: 'Bandingkan kanal & potong HPP via Kloter MOQ',
  },
];

export function GuidedStepBar({
  activeStep,
  onSelectStep,
  hasKloterApplied,
}: GuidedStepBarProps) {
  return (
    <nav
      aria-label="Alur 3 langkah Studio Margin"
      className="rounded-xl border border-line bg-surface p-2.5"
    >
      <ol className="grid grid-cols-1 gap-2 md:grid-cols-3">
        {STEPS.map((item) => {
          const isActive = activeStep === item.step;
          const isCompleted = activeStep > item.step;

          return (
            <li key={item.step}>
              <button
                type="button"
                onClick={() => onSelectStep(item.step)}
                aria-current={isActive ? 'step' : undefined}
                className={`flex min-h-12 w-full items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                  isActive
                    ? 'border-accent bg-accent-tint text-accent'
                    : 'border-transparent bg-ground text-ink hover:border-line-strong hover:bg-subtle'
                }`}
              >
                <span
                  className={`font-mono-num inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isActive
                      ? 'bg-accent text-white'
                      : isCompleted
                        ? 'bg-safe-bg text-safe-fg'
                        : 'bg-subtle text-ink-muted'
                  }`}
                  aria-hidden="true"
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : item.step}
                </span>

                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold leading-tight">
                    {item.title}
                    {item.step === 3 && hasKloterApplied ? ' · Kloter Aktif' : ''}
                  </span>
                  <span
                    className={`mt-0.5 block truncate text-xs ${
                      isActive ? 'text-accent/85' : 'text-ink-muted'
                    }`}
                  >
                    {item.subtitle}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
