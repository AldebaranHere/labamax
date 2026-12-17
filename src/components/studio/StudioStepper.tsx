import { Check } from 'lucide-react';

export type StudioStep = 1 | 2 | 3 | 4 | 5;

export const STUDIO_STEPS: ReadonlyArray<{ step: StudioStep; label: string }> = [
  { step: 1, label: 'Modal' },
  { step: 2, label: 'Kanal' },
  { step: 3, label: 'Harga' },
  { step: 4, label: 'Promo' },
  { step: 5, label: 'Hasil' },
];

interface StudioStepperProps {
  activeStep: StudioStep;
  onSelectStep: (step: StudioStep) => void;
}

export function StudioStepper({ activeStep, onSelectStep }: StudioStepperProps) {
  const current = STUDIO_STEPS[activeStep - 1];

  return (
    <nav aria-label="Langkah Studio Harga">
      {/* Mobile: compact label + segmented progress */}
      <div className="sm:hidden">
        <p className="text-sm text-ink-muted">
          Langkah <span className="font-mono-num font-semibold text-ink">{activeStep}</span> dari 5 ·{' '}
          <span className="font-semibold text-ink">{current.label}</span>
        </p>
        <ol className="mt-3 grid grid-cols-5 gap-1.5">
          {STUDIO_STEPS.map((item) => (
            <li key={item.step}>
              <button
                type="button"
                onClick={() => onSelectStep(item.step)}
                aria-label={`Langkah ${item.step}: ${item.label}`}
                aria-current={item.step === activeStep ? 'step' : undefined}
                className="flex h-6 w-full items-center"
              >
                <span
                  className={`block h-1 w-full rounded-full transition-colors duration-200 ${
                    item.step <= activeStep ? 'bg-electric' : 'bg-line'
                  }`}
                />
              </button>
            </li>
          ))}
        </ol>
      </div>

      {/* Desktop: numbered steps joined by a hairline */}
      <ol className="hidden items-center sm:flex">
        {STUDIO_STEPS.map((item, i) => {
          const isActive = item.step === activeStep;
          const isDone = item.step < activeStep;
          return (
            <li key={item.step} className="flex flex-1 items-center last:flex-none">
              <button
                type="button"
                onClick={() => onSelectStep(item.step)}
                aria-current={isActive ? 'step' : undefined}
                className="group flex min-h-11 items-center gap-2.5 rounded-full pr-2"
              >
                <span
                  className={`font-mono-num inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold transition-colors duration-200 ${
                    isActive
                      ? 'bg-midnight text-white'
                      : isDone
                        ? 'bg-frost text-electric'
                        : 'border border-line-strong text-ink-muted group-hover:border-ink-muted'
                  }`}
                  aria-hidden="true"
                >
                  {isDone ? <Check className="h-4 w-4" strokeWidth={2} /> : item.step}
                </span>
                <span
                  className={`text-sm transition-colors ${
                    isActive ? 'font-semibold text-ink' : 'font-medium text-ink-muted group-hover:text-ink'
                  }`}
                >
                  {item.label}
                </span>
              </button>
              {i < STUDIO_STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`mx-3 h-px flex-1 transition-colors duration-200 ${isDone ? 'bg-electric/40' : 'bg-line'}`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
