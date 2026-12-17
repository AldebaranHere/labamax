import { describe, expect, it } from 'vitest';
import {
  formatCompactRp,
  formatPct,
  formatThousands,
  statusMeta,
} from '../ui/status';

describe('ui/status formatting helpers', () => {
  it('maps all GuardrailStatus values to Indonesian presentation metadata', () => {
    expect(statusMeta('RUGI_KRITIS').label).toBe('Rugi');
    expect(statusMeta('MARGIN_TIPIS').label).toBe('Tipis');
    expect(statusMeta('AMAN').label).toBe('Aman');
  });

  it('formats thousands with dot separators and clamps negatives to 0', () => {
    expect(formatThousands(0)).toBe('0');
    expect(formatThousands(-5000)).toBe('0');
    expect(formatThousands(90_000)).toBe('90.000');
    expect(formatThousands(15_500_000)).toBe('15.500.000');
  });

  it('formats percentages using Indonesian comma decimal', () => {
    expect(formatPct(0)).toBe('0,0%');
    expect(formatPct(18.75)).toBe('18,8%');
    expect(formatPct(-4.2)).toBe('-4,2%');
  });

  it('formats compact Rupiah across negative, small, rb, and jt ranges', () => {
    expect(formatCompactRp(500)).toBe('Rp 500');
    expect(formatCompactRp(850_000)).toBe('Rp 850 rb');
    expect(formatCompactRp(1_070_000)).toBe('Rp 1,07 jt');
    expect(formatCompactRp(12_500_000)).toBe('Rp 12,5 jt');
    expect(formatCompactRp(-250_000)).toBe('−Rp 250 rb');
  });
});
