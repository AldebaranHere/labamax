// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { encodeKloterSharePayload } from '../lib/core/kloter-share';
import { getDefaultKloters, resetDemo } from '../lib/storage/demo-store';

function setLocation(hash: string, pathname = '/') {
  window.history.replaceState(null, '', `${pathname}${hash}`);
}

describe('DFSM Routing & 404 Not Found', () => {
  beforeEach(() => {
    resetDemo();
    setLocation('#/', '/');
  });

  it('renders LandingPage on root route and transitions across valid nav tabs', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: /Laris belum tentu untung/i })).toBeInTheDocument();

    const desktopNav = within(screen.getByRole('navigation', { name: 'Navigasi utama' }));

    await user.click(desktopNav.getByRole('button', { name: 'Studio Harga' }));
    expect(window.location.hash).toBe('#/studio');
    expect(document.querySelector('[data-tour="studio-controls"]')).not.toBeNull();

    await user.click(desktopNav.getByRole('button', { name: 'Lab Simulasi' }));
    expect(window.location.hash).toBe('#/simulasi');

    await user.click(desktopNav.getByRole('button', { name: 'Patungan Grosir' }));
    expect(window.location.hash).toBe('#/kloter');
  });

  it('renders 404 NotFoundPage for unknown hashes and invalid studio steps', () => {
    setLocation('#/halaman-tidak-ada', '/');
    const { unmount } = render(<App />);
    expect(screen.getByRole('heading', { name: /Halaman ini tidak ada/i })).toBeInTheDocument();
    expect(screen.getByText('/halaman-tidak-ada')).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Navigasi utama' });
    expect(nav.querySelector('[aria-current="page"]')).toBeNull();
    unmount();

    setLocation('#/studio/199', '/');
    render(<App />);
    expect(screen.getByRole('heading', { name: /Halaman ini tidak ada/i })).toBeInTheDocument();
    expect(screen.getByText('/studio/199')).toBeInTheDocument();
  });

  it('recovers cleanly from 404 to Ringkasan and Studio Harga', async () => {
    const user = userEvent.setup();
    setLocation('#/broken-link', '/');
    render(<App />);

    const main = within(screen.getByRole('main'));
    await user.click(main.getByRole('button', { name: /Kembali ke Ringkasan/i }));
    expect(screen.getByRole('heading', { name: /Laris belum tentu untung/i })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');

    // Trigger 404 again via hashchange and recover to Studio Harga
    window.location.hash = '#/studio/9';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Halaman ini tidak ada/i })).toBeInTheDocument();
    });

    await user.click(within(screen.getByRole('main')).getByRole('button', { name: /Buka Studio Harga/i }));
    expect(window.location.hash).toBe('#/studio/1');
    expect(document.querySelector('[data-tour="studio-controls"]')).not.toBeNull();
  });

  it('imports a valid shared kloter from #/kloter?share=... and cleans URL', async () => {
    const sample = {
      ...getDefaultKloters()[0],
      id: 'kloter-shared-test',
      namaBarang: 'Kemasan Stand Pouch Uji',
    };
    const encoded = encodeKloterSharePayload(sample);
    setLocation(`#/kloter?share=${encoded}`, '/');

    render(<App />);

    await waitFor(() => {
      const catalog = document.querySelector<HTMLElement>('[data-tour="kloter-catalog"]');
      expect(catalog).not.toBeNull();
      expect(within(catalog!).getByText(/Kemasan Stand Pouch Uji/i)).toBeInTheDocument();
    });
    expect(window.location.hash).toBe('#/kloter');
  });

  it('shows an error toast and cleans URL when #/kloter?share= is corrupted', async () => {
    setLocation('#/kloter?share=NOT_VALID_BASE64_PAYLOAD!!!', '/');
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Tautan patungan tidak valid atau rusak/i)).toBeInTheDocument();
    });
    expect(window.location.hash).toBe('#/kloter');
  });
});
