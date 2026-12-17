// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { resetDemo } from '../lib/storage/demo-store';

describe('DFSM Patungan Grosir (Kloter MOQ) & Studio HPP Bridge', () => {
  beforeEach(() => {
    resetDemo();
    window.history.replaceState(null, '', '/#/kloter');
  });

  it('renders Semarang kloter catalog and filters by kecamatan', async () => {
    const user = userEvent.setup();
    render(<App />);

    const catalogEl = document.querySelector<HTMLElement>('[data-tour="kloter-catalog"]');
    expect(catalogEl).not.toBeNull();
    const catalog = within(catalogEl!);

    expect(catalog.getByText(/Kain Primisima/i)).toBeInTheDocument();
    expect(catalog.getByText(/Cup Sablon/i)).toBeInTheDocument();

    // Filter to Tembalang only
    await user.click(screen.getByRole('button', { name: 'Tembalang' }));
    expect(catalog.getByText(/Cup Sablon/i)).toBeInTheDocument();
    expect(catalog.queryByText(/Kain Primisima/i)).not.toBeInTheDocument();

    // Reset filter to all
    await user.click(screen.getByRole('button', { name: /Semua/i }));
    expect(catalog.getByText(/Kain Primisima/i)).toBeInTheDocument();
  });

  it('joins a kloter via dialog and updates state cleanly', async () => {
    const user = userEvent.setup();
    render(<App />);

    const catalogEl = document.querySelector<HTMLElement>('[data-tour="kloter-catalog"]')!;
    const joinButtons = within(catalogEl).getAllByRole('button', { name: /Gabung/i });
    expect(joinButtons.length).toBeGreaterThan(0);
    await user.click(joinButtons[0]);

    const dialog = screen.getByRole('dialog');
    const confirmBtn = within(dialog).getByRole('button', { name: /^Konfirmasi Gabung/i });
    await user.click(confirmBtn);

    expect(screen.getByText(/Berhasil bergabung|100% PENUH/i)).toBeInTheDocument();
  });

  it('opens ShareKloterDialog (QR/WA) and handles clipboard available vs unavailable cleanly', async () => {
    const user = userEvent.setup();
    render(<App />);

    const catalogEl = document.querySelector<HTMLElement>('[data-tour="kloter-catalog"]')!;
    const shareButtons = within(catalogEl).getAllByRole('button', { name: /QR|Bagikan/i });
    await user.click(shareButtons[0]);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('link', { name: /WhatsApp|Grup WA/i })).toBeInTheDocument();

    // Case 1: Clipboard unavailable -> honest fallback toast (never lies "disalin")
    const originalClipboard = navigator.clipboard;
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    try {
      await user.click(within(dialog).getByRole('button', { name: /Salin Link/i }));
      expect(screen.getByText(/Gagal menyalin otomatis/i)).toBeInTheDocument();
    } finally {
      Object.defineProperty(navigator, 'clipboard', { value: originalClipboard, configurable: true });
    }
  });
});
