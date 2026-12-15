import { Check } from 'lucide-react';

export type StudioStep = 1 | 2 | 3;

interface GuidedStepBarProps {
  activeStep: StudioStep;
  onSelectStep: (step: StudioStep) => void;
  hasKloterApplied?: boolean;
}

const STEPS: ReadonlyArray<{ step: StudioStep; title: string; subtitle: string }> = [
  { step: 1, title: 'HPP', subtitle: 'Modal bahan & kemasan' },
  { step: 2, title: 'Harga & Kanal', subtitle: 'Harga jual, promo, SAPA' },
  { step: 3, title: 'Hasil & Selamatkan', subtitle: 'Bandingkan, potong HPP' },
];

/** Editorial stepper: three nodes on one hairline track, no boxed tiles. */
export function GuidedStepBar({ activeStep, onSelectStep, hasKloterApplied }: GuidedStepBarProps) {
  const progress = ((activeStep - 1) / (STEPS.length - 1)) * 100;
  return (
    <nav aria-label="Alur 3 langkah Studio Harga" className="relative">
      {/* track */}
      <div aria-hidden="true" className="absolute left-[18px] right-[18px] top-[17px] hidden h-px bg-[var(--hair-strong)] sm:block">
        <div className="h-full bg-ink transition-[width] duration-500 ease-out" style={{ width: `${progress}%` }} />
      </div>
      <ol className="relative grid grid-cols-3 gap-2">
        {STEPS.map((item, i) => {
          const isActive = activeStep === item.step;
          const isDone = activeStep > item.step;
          const align = i === 0 ? 'items-start text-left' : i === 1 ? 'items-center text-center' : 'items-end text-right';
          return (
            <li key={item.step} className={`flex flex-col ${align}`}>
              <button
                type="button"
                onClick={() => onSelectStep(item.step)}
                aria-current={isActive ? 'step' : undefined}
                className={`group flex min-h-11 flex-col gap-2 rounded-xl ${align}`}
              >
                <span
                  aria-hidden="true"
                  className={`font-mono-num inline-flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-colors ${
                    isActive
                      ? 'bg-ink text-white shadow-[0_0_0_5px_var(--bg-ground)]'
                      : isDone
                        ? 'bg-accent text-white shadow-[0_0_0_5px_var(--bg-ground)]'
                        : 'bg-ground text-ink-muted shadow-[0_0_0_1px_var(--hair-strong),0_0_0_5px_var(--bg-ground)] group-hover:text-ink'
                  }`}
                >
                  {isDone ? <Check className="h-4 w-4" strokeWidth={2.5} /> : item.step}
                </span>
                <span>
                  <span className={`block text-sm font-semibold ${isActive ? 'text-ink' : 'text-ink-muted group-hover:text-ink'}`}>
                    {item.title}
                    {item.step === 3 && hasKloterApplied ? ' · kloter aktif' : ''}
                  </span>
                  <span className="hidden text-xs text-ink-muted sm:block">{item.subtitle}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
