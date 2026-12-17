// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { resetDemo } from '../lib/storage/demo-store';

describe('Studio Wizard Deep Interactions, ChannelFeeDrawer & StepHasil Exports', () => {
  beforeEach(() => {
    resetDemo();
    window.history.replaceState(null, '', '/#/studio/1');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('covers Step 1 (presets + custom HPP inputs) and Step 2 (channel switches + ChannelFeeDrawer edit/reset)', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Switch preset to Kopi Susu, then edit custom inputs
    const presetGroup = within(screen.getByRole('group', { name: 'Contoh produk' }));
    await user.click(presetGroup.getByRole('button', { name: /Kopi Susu/i }));

    const nameInput = screen.getByLabelText(/Nama produk/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Kopi Robusta Semarang');
    expect(screen.getByText('Produk saya')).toBeInTheDocument();

    const bahanInput = screen.getByLabelText(/^Bahan baku$/i);
    await user.clear(bahanInput);
    await user.type(bahanInput, '12000');

    const kemasanInput = screen.getByLabelText(/Kemasan/i);
    await user.clear(kemasanInput);
    await user.type(kemasanInput, '2500');

    const opsInput = screen.getByLabelText(/Operasional/i);
    await user.clear(opsInput);
    await user.type(opsInput, '1500');

    // Go to Step 2 (Kanal)
    await user.click(screen.getByRole('button', { name: /Lanjut ke kanal/i }));
    expect(window.location.hash).toBe('#/studio/2');

    // Toggle GoFood, SAPA UMKM, Gratis Ongkir XTRA, and select Shopee radio
    const switches = screen.getAllByRole('switch');
    for (const sw of switches) {
      await user.click(sw);
    }
    const radios = screen.getAllByRole('radio');
    const shopeeRadio = radios.find((r) => r.textContent?.includes('Shopee'));
    if (shopeeRadio) await user.click(shopeeRadio);

    // Open ChannelFeeDrawer, edit percent & flat fee, reset defaults, close
    await user.click(screen.getByRole('button', { name: /Atur tarif kanal sendiri/i }));
    const drawer = screen.getByRole('dialog');
    const numberInputs = within(drawer).getAllByRole('spinbutton');
    if (numberInputs.length >= 2) {
      fireEvent.change(numberInputs[0], { target: { value: '9.5' } });
      fireEvent.change(numberInputs[numberInputs.length - 1], { target: { value: '2500' } });
    }
    const resetBtn = within(drawer).getByRole('button', { name: /Reset|Kembalikan/i });
    await user.click(resetBtn);
    await user.click(within(drawer).getByRole('button', { name: /Tutup panel tarif kanal/i }));
  });

  it('covers Step 3 sliders, Step 4 promo stack & bundling, and Step 5 export/print actions', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/#/studio/3');
    render(<App />);

    // Step 3: drag price slider and target margin slider
    const priceSlider = screen.getByLabelText(/Geser harga jual/i);
    fireEvent.change(priceSlider, { target: { value: '450' } });
    const marginSlider = screen.getByLabelText(/Target margin bersih/i);
    fireEvent.change(marginSlider, { target: { value: '25' } });

    // Go to Step 4 (Promo)
    await user.click(screen.getByRole('button', { name: /Lanjut ke promo/i }));
    expect(window.location.hash).toBe('#/studio/4');

    const discountGroup = within(screen.getByRole('group', { name: 'Pilihan cepat diskon' }));
    await user.click(discountGroup.getByRole('button', { name: '20%' }));

    const voucherInput = screen.getByLabelText(/Voucher toko/i);
    await user.clear(voucherInput);
    await user.type(voucherInput, '5000');

    const affiliateInput = screen.getByLabelText(/Komisi affiliate/i);
    fireEvent.change(affiliateInput, { target: { value: '8' } });

    const bundleGroup = within(screen.getByRole('group', { name: 'Jumlah per paket' }));
    await user.click(bundleGroup.getByRole('button', { name: '2 pcs' }));

    // Go to Step 5 (Hasil)
    await user.click(screen.getByRole('button', { name: /Lanjut ke hasil/i }));
    expect(window.location.hash).toBe('#/studio/5');

    // Test Export CSV & Cetak laporan
    Object.defineProperty(URL, 'createObjectURL', { value: vi.fn(() => 'blob:csv'), writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), writable: true });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    await user.click(screen.getByRole('button', { name: /Export CSV/i }));
    expect(screen.getByText(/CSV strategi diunduh/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Cetak laporan/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
  });
});
