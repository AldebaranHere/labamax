import { formatThousands } from '../../lib/ui/status';

interface MoneyInputProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  hint?: string;
  size?: 'md' | 'xl';
  max?: number;
}

/** Integer-Rupiah input with live thousands separators ("90.000"). */
export function MoneyInput({
  id,
  label,
  value,
  onChange,
  hint,
  size = 'md',
  max = 100_000_000,
}: MoneyInputProps) {
  const handle = (raw: string) => {
    const digits = raw.replace(/\D/g, '');
    const next = digits === '' ? 0 : Math.min(max, Number(digits));
    onChange(next);
  };

  if (size === 'xl') {
    return (
      <div>
        <label htmlFor={id} className="field-label">
          {label}
        </label>
        <div className="mt-2 flex items-baseline gap-3 border-b-2 border-line pb-2 transition-colors focus-within:border-electric">
          <span className="font-display text-2xl font-semibold text-ink-muted sm:text-3xl">Rp</span>
          <input
            id={id}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={formatThousands(value)}
            onChange={(e) => handle(e.target.value)}
            className="metric w-full min-w-0 bg-transparent text-5xl text-ink outline-none sm:text-6xl"
          />
        </div>
        {hint && <p className="mt-2 text-sm text-ink-muted">{hint}</p>}
      </div>
    );
  }

  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="input-affix">
        <span>Rp</span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={formatThousands(value)}
          onChange={(e) => handle(e.target.value)}
          className="input font-mono-num"
        />
      </div>
      {hint && <p className="mt-1.5 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}
