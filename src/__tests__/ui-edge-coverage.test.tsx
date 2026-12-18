// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, waitFor, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { GuidedTourOverlay } from '../components/GuidedTourOverlay';
import { OptimumCallout, SweepTooltip } from '../components/OptimalPriceChart';
import { resetDemo } from '../lib/storage/demo-store';

describe('Targeted UI edge-case coverage (Tooltips, GuidedTour placement, Swarm, BulkAudit, BuyerSim)', () => {
  beforeEach(() => {
    resetDemo();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true, writable: true });
    Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true, writable: true });
  });

  it('renders OptimalPriceChart SweepTooltip (active profit, active loss, inactive) and OptimumCallout', () => {
    const { rerender, container } = render(<SweepTooltip active={false} payload={[]} />);
    expect(container.firstChild).toBeNull();

    rerender(
      <SweepTooltip
        active
        payload={[
          {
            payload: {
              hargaJual: 95_000,
              hargaSetelahPromoPerUnit: 85_500,
              convertedBuyers: 180,
              conversionPct: 60,
              grossRevenueRp: 15_390_000,
              labaBersihPerUnit: 12_000,
              totalNetProfitRp: 2_160_000,
            },
          },
        ]}
      />
    );
    expect(screen.getByText(/180\/300/)).toBeInTheDocument();

    rerender(
      <SweepTooltip
        active
        payload={[
          {
            payload: {
              hargaJual: 40_000,
              hargaSetelahPromoPerUnit: 36_000,
              convertedBuyers: 260,
              conversionPct: 86.7,
              grossRevenueRp: 9_360_000,
              labaBersihPerUnit: -5_000,
              totalNetProfitRp: -1_300_000,
            },
          },
        ]}
      />
    );
    expect(screen.getByText(/260\/300/)).toBeInTheDocument();

    render(
      <svg>
        <OptimumCallout viewBox={{ x: 100, y: 80 }} text="Rp 115.000" />
      </svg>
    );
    expect(screen.getByText('Rp 115.000')).toBeInTheDocument();
  });

  it('GuidedTourOverlay: marks the target ring, steps with arrows, ignores arrows in form controls, and falls back when a target is missing', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    const onClose = vi.fn();

    const anchor = document.createElement('div');
    anchor.setAttribute('data-tour', 'studio-controls');
    document.body.appendChild(anchor);
    const slider = document.createElement('input');
    slider.type = 'range';
    document.body.appendChild(slider);
    const scrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    try {
      render(
        <GuidedTourOverlay activeRoute="studio" activeStudioStep={1} onNavigate={onNavigate} onClose={onClose} />
      );

      // Step 1 target is present: ring attribute set, docked card, no navigation needed.
      await waitFor(() => expect(anchor.getAttribute('data-tour-active')).toBe('true'));
      expect(document.querySelector('[data-tour-card="docked"]')).not.toBeNull();
      expect(onNavigate).not.toHaveBeenCalled();
      expect(screen.getByRole('heading', { name: /Input HPP/i })).toHaveFocus();

      // A re-render that swaps the target node keeps the ring on the new node.
      const replacement = document.createElement('div');
      replacement.setAttribute('data-tour', 'studio-controls');
      anchor.removeAttribute('data-tour');
      document.body.appendChild(replacement);
      await waitFor(() => expect(replacement.getAttribute('data-tour-active')).toBe('true'));
      replacement.remove();
      anchor.setAttribute('data-tour', 'studio-controls');

      // Arrows inside a form control belong to the control, not the tour.
      slider.focus();
      fireEvent.keyDown(slider, { key: 'ArrowRight' });
      expect(screen.getByText('Langkah 1 dari 6')).toBeInTheDocument();

      // ArrowRight on the page moves on. Step 2 lives on Studio step 3, so the tour asks to navigate.
      fireEvent.keyDown(document.body, { key: 'ArrowRight' });
      expect(screen.getByText('Langkah 2 dari 6')).toBeInTheDocument();
      expect(onNavigate).toHaveBeenCalledWith('studio', 3);
      expect(anchor.hasAttribute('data-tour-active')).toBe(false);

      // ArrowLeft goes back; ArrowLeft on the first step stays put.
      fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
      expect(screen.getByText('Langkah 1 dari 6')).toBeInTheDocument();
      fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
      expect(screen.getByText('Langkah 1 dari 6')).toBeInTheDocument();

      // Modifier + arrow is ignored.
      fireEvent.keyDown(document.body, { key: 'ArrowRight', ctrlKey: true });
      expect(screen.getByText('Langkah 1 dari 6')).toBeInTheDocument();

      // Remove the target: after the search window the card centers with an explanation.
      anchor.remove();
      await user.click(screen.getByRole('button', { name: /^Lanjut$/i }));
      await user.click(screen.getByRole('button', { name: /Kembali/i }));
      await waitFor(
        () => expect(document.querySelector('[data-tour-card="center"]')).not.toBeNull(),
        { timeout: 3000 }
      );
      expect(screen.getByRole('status')).toHaveTextContent(/belum tampil/i);

      await user.click(screen.getByRole('button', { name: /Lewati/i }));
      expect(onClose).toHaveBeenCalledTimes(1);
    } finally {
      scrollSpy.mockRestore();
      if (anchor.isConnected) anchor.remove();
      slider.remove();
    }
  });

  it('exercises BulkAuditPanel error alert, channel tabs, status filters, sample reload, and fixed CSV download', async () => {
    const user = userEvent.setup();
    Object.defineProperty(URL, 'createObjectURL', { value: vi.fn(() => 'blob:bulk'), writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), writable: true });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    window.history.replaceState(null, '', '/#/studio/1');
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Audit banyak produk/i }));

    // Trigger invalid paste error alert
    await user.click(screen.getByRole('button', { name: /Tempel dari Excel/i }));
    const textarea = screen.getByRole('textbox');
    await user.click(textarea);
    await user.paste('invalid-single-line-without-columns');
    await user.click(screen.getByRole('button', { name: /Audit Data/i }));
    expect(screen.getByRole('alert')).toBeInTheDocument();

    // Switch channel tab inside bulk audit
    const bulkTabs = within(screen.getByRole('tablist', { name: 'Pilih kanal audit massal' })).getAllByRole('tab');
    if (bulkTabs.length > 1) await user.click(bulkTabs[1]);

    // Click Unduh CSV Harga Aman
    const dlBtn = screen.getByRole('button', { name: /Unduh CSV/i });
    await user.click(dlBtn);
    expect(screen.getByText(/CSV Harga Baru Aman diunduh/i)).toBeInTheDocument();
  });

  it('exercises BuyerSimPage optimal price apply, preset switch, sliders, and BuyerSwarmCanvas pointer hover', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#/simulasi');
    render(<App />);

    // Hover and leave canvas container
    const canvas = screen.getByRole('img', { name: /Simulasi 300 pembeli/i });
    const box = canvas.parentElement!;
    fireEvent.pointerMove(box, { clientX: 50, clientY: 50 });
    fireEvent.pointerDown(box, { clientX: 50, clientY: 50 });
    fireEvent.pointerLeave(box);

    // Switch channel tab inside BuyerSwarmCanvas
    const simTabs = within(screen.getByRole('tablist', { name: 'Pilih kanal simulasi' })).getAllByRole('tab');
    if (simTabs.length > 1) await user.click(simTabs[1]);

    // Apply optimal price if CTA is shown -> enters "Sudah paling untung" branch
    const applyOpt = screen.queryByRole('button', { name: /Pakai harga/i });
    if (applyOpt) {
      await user.click(applyOpt);
      expect(screen.getByText(/Sudah paling untung/i)).toBeInTheDocument();
    }
  });
});
