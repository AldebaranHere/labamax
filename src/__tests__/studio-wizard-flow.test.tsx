// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { resetDemo } from '../lib/storage/demo-store';

describe('DFSM Studio Harga 5-Step Wizard & Bulk CSV Mode', () => {
  beforeEach(() => {
    resetDemo();
    window.history.replaceState(null, '', '/#/studio/1');
  });

  it('walks through all 5 wizard steps (1 -> 2 -> 3 -> 4 -> 5 -> 1) cleanly', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(window.location.hash).toBe('#/studio/1');
    expect(document.querySelector('[data-tour="studio-controls"]')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: /Lanjut ke kanal/i }));
    expect(window.location.hash).toBe('#/studio/2');

    await user.click(screen.getByRole('button', { name: /Lanjut ke harga/i }));
    expect(window.location.hash).toBe('#/studio/3');
    expect(document.querySelector('[data-tour="studio-guardrail"]')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: /Lanjut ke promo/i }));
    expect(window.location.hash).toBe('#/studio/4');

    await user.click(screen.getByRole('button', { name: /Tanpa promo/i }));
    expect(window.location.hash).toBe('#/studio/5');

    await user.click(screen.getByRole('button', { name: /Ubah dari awal/i }));
    expect(window.location.hash).toBe('#/studio/1');
  });

  it('toggles into Bulk CSV Audit mode and returns cleanly to Studio flow', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Audit banyak produk/i }));
    expect(screen.getByRole('heading', { name: /Audit banyak produk/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Kembali ke Studio Harga/i }));
    expect(document.querySelector('[data-tour="studio-controls"]')).not.toBeNull();
  });

  it('applies Guardrail safe price on Step 3 and turns margin safe', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#/studio/3');
    render(<App />);

    const applySafeBtn = screen.getByRole('button', { name: /Pakai harga aman/i });
    await user.click(applySafeBtn);

    expect(screen.queryByRole('button', { name: /Pakai harga aman/i })).not.toBeInTheDocument();
  });
});
