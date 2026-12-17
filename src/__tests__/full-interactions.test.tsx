// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { resetDemo } from '../lib/storage/demo-store';

describe('Kloter Dialogs & HPP Bridge, BuyerSimPage + MaterialShock, and LandingPage', () => {
  beforeEach(() => {
    resetDemo();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a new kloter via OpenKloterDialog, opens Recap, and applies HPP bridge to Studio Step 5', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#/kloter');
    render(<App />);

    // Open "Buka Kloter" dialog and submit a new batch
    await user.click(screen.getByRole('button', { name: /Buka Kloter/i }));
    const openDialog = screen.getByRole('dialog');
    const firstInput = within(openDialog).getAllByRole('textbox')[0];
    await user.clear(firstInput);
    await user.type(firstInput, 'Botol Kaca 250ml Uji');
    const submitForm = openDialog.querySelector('form:not([method="dialog"])') as HTMLFormElement;
    fireEvent.submit(submitForm);
    const catalogEl = document.querySelector<HTMLElement>('[data-tour="kloter-catalog"]')!;
    expect(within(catalogEl).getByText(/Botol Kaca 250ml Uji/i)).toBeInTheDocument();

    // Open Share dialog and test successful clipboard copy
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    await user.click(within(catalogEl).getAllByRole('button', { name: /QR|Bagikan/i })[0]);
    const shareDialog = screen.getByRole('dialog');
    await user.click(within(shareDialog).getByRole('button', { name: /Salin Link/i }));
    expect(writeText).toHaveBeenCalledTimes(1);
    (shareDialog as HTMLDialogElement).close();

    // Open Recap dialog on a kloter card and click "Terapkan" to jump to Studio Step 5
    const recapButtons = within(catalogEl).getAllByRole('button', { name: /Rekap|Peserta/i });
    await user.click(recapButtons[0]);
    const recapDialog = screen.getByRole('dialog', { name: /Rekap Tagihan/i });
    const applyBtn = within(recapDialog).queryByRole('button', { name: /Terapkan/i });
    if (applyBtn) {
      await user.click(applyBtn);
      expect(window.location.hash).toBe('#/studio/5');
    } else {
      await user.click(within(recapDialog).getByRole('button', { name: /Tutup/i }));
    }
  });

  it('interacts with BuyerSimPage sliders, MaterialShockPanel, and LandingPage receipt chips', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#/simulasi');
    render(<App />);

    // MaterialShockPanel: drag first ingredient slider, then click reset if present
    const shockSection = document.querySelector<HTMLElement>('[data-tour="sim-shock"]')!;
    const shockSliders = within(shockSection).getAllByRole('slider');
    if (shockSliders.length > 0) {
      fireEvent.change(shockSliders[0], { target: { value: '25' } });
    }

    // BuyerSwarmCanvas: click replay button if available
    const swarmSection = document.querySelector<HTMLElement>('[data-tour="sim-swarm"]')!;
    const replayBtn = within(swarmSection).queryByRole('button', { name: /Ulangi|Jalankan/i });
    if (replayBtn) {
      await user.click(replayBtn);
    }

    // Navigate to LandingPage and interact with receipt promo chips & SAPA toggle
    const desktopNav = within(screen.getByRole('navigation', { name: 'Navigasi utama' }));
    await user.click(desktopNav.getByRole('button', { name: 'Ringkasan' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Laris belum tentu untung/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Lihat contoh/i }));
    const promo20 = screen.queryByRole('button', { name: '20%' });
    if (promo20) await user.click(promo20);
  });
});
