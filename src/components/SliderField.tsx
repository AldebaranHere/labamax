import type { CSSProperties, ReactNode } from 'react';

interface SliderFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: ReactNode;
  valueText: string;
  minLabel: string;
  maxLabel: string;
  accent?: boolean;
  onChange: (value: number) => void;
}

function progressStyle(value: number, min: number, max: number): CSSProperties {
  const clamped = Math.min(max, Math.max(min, value));
  const pct = max > min ? ((clamped - min) / (max - min)) * 100 : 0;
  return { '--slider-progress': `${pct.toFixed(1)}%` } as CSSProperties;
}

export function SliderField({
  id,
  label,
  value,
  min,
  max,
  step,
  display,
  valueText,
  minLabel,
  maxLabel,
  accent,
  onChange,
}: SliderFieldProps) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="min-w-0 text-sm font-medium text-ink">
          {label}
        </label>
        <output
          htmlFor={id}
          className={`value-pill font-mono-num shrink-0 justify-end ${
            accent ? 'bg-accent-tint text-accent' : ''
          }`}
        >
          {display}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText}
        style={progressStyle(value, min, max)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-slider"
      />
      <div className="font-mono-num -mt-1 flex justify-between text-[11px] text-ink-muted">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
    </div>
  );
}
