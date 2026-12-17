import type { GuardrailStatus } from '../core/types';

/** Presentation mapping for margin outcomes. Green/red are used only here. */
export function statusMeta(status: GuardrailStatus) {
  if (status === 'RUGI_KRITIS') {
    return { label: 'Rugi', long: 'Rugi', badge: 'badge-danger', text: 'text-danger-fg' } as const;
  }
  if (status === 'MARGIN_TIPIS') {
    return { label: 'Tipis', long: 'Margin tipis', badge: 'badge-warn', text: 'text-warn-fg' } as const;
  }
  return { label: 'Aman', long: 'Margin aman', badge: 'badge-safe', text: 'text-safe-fg' } as const;
}

export function formatThousands(value: number): string {
  return Math.max(0, Math.round(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatPct(value: number): string {
  return `${value.toFixed(1).replace('.', ',')}%`;
}

/** Short Rupiah for tight stat slots: Rp 1,07 jt / Rp 850 rb. */
export function formatCompactRp(n: number): string {
  const sign = n < 0 ? '−' : '';
  const a = Math.abs(n);
  if (a >= 1_000_000) return `${sign}Rp ${(a / 1_000_000).toFixed(a >= 10_000_000 ? 1 : 2).replace('.', ',')} jt`;
  if (a >= 1_000) return `${sign}Rp ${Math.round(a / 1_000)} rb`;
  return `${sign}Rp ${a}`;
}
