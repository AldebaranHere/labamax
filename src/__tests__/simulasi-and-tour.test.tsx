// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import '../components/GuidedTourOverlay';
import { resetDemo } from '../lib/storage/demo-store';

describe('DFSM Guided Tour (6-Step Cross-Route) & Reset Demo', () => {
  beforeEach(() => {
    resetDemo();
    window.history.replaceState(null, '', '/#/');
  });

  it('walks through all 6 Guided Tour steps with every data-tour anchor present in DOM', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Tour must NOT auto-open on page load
    expect(screen.queryByText('Langkah 1 dari 6')).not.toBeInTheDocument();

    // Start tour from LandingPage
    await user.click(screen.getByRole('button', { name: /Lihat cara pakainya|Tur Interaktif/i }));
    // Flush React.lazy microtask for GuidedTourOverlay
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });

    const expectedAnchors = [
      { stepText: 'Langkah 1 dari 6', target: 'studio-controls' },
      { stepText: 'Langkah 2 dari 6', target: 'studio-guardrail' },
      { stepText: 'Langkah 3 dari 6', target: 'studio-bulk' },
      { stepText: 'Langkah 4 dari 6', target: 'sim-shock' },
      { stepText: 'Langkah 5 dari 6', target: 'sim-swarm' },
      { stepText: 'Langkah 6 dari 6', target: 'kloter-catalog' },
    ];

    for (let i = 0; i < expectedAnchors.length; i++) {
      const { stepText, target } = expectedAnchors[i];
      await waitFor(
        () => {
          expect(screen.getByText(stepText)).toBeInTheDocument();
          expect(document.querySelector(`[data-tour="${target}"]`)).not.toBeNull();
        },
        { timeout: 20000 }
      );

      if (i < expectedAnchors.length - 1) {
        await user.click(screen.getByRole('button', { name: /^Lanjut$/i }));
      } else {
        await user.click(screen.getByRole('button', { name: /Selesai & Coba Sendiri/i }));
      }
    }

    await waitFor(() => {
      expect(screen.queryByText(/Langkah \d+ dari 6/)).not.toBeInTheDocument();
    });
  }, 30000);

  it('closes Guided Tour cleanly on Escape key', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Lihat cara pakainya|Tur Interaktif/i }));
    await waitFor(
      () => {
        expect(screen.getByText('Langkah 1 dari 6')).toBeInTheDocument();
      },
      { timeout: 4000 }
    );

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByText('Langkah 1 dari 6')).not.toBeInTheDocument();
    });
  });

  it('resets mutated demo state cleanly via Reset demo button', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Reset demo/i }));
    expect(screen.getByText(/Demo dikembalikan ke kondisi awal/i)).toBeInTheDocument();
  });
});
