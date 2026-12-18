// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PitchDeck } from '../components/PitchDeck';
import { TestimonialsSection } from '../components/TestimonialsSection';
import { slideTone, type PitchSlide } from '../data/pitch-deck';
import { TESTIMONIALS, TESTIMONIALS_ARE_PLACEHOLDER } from '../data/testimonials';
import App from '../App';
import { resetDemo } from '../lib/storage/demo-store';

describe('PitchDeck DFSM navigation, keyboard, swipe, fullscreen & closing actions', () => {
  beforeEach(() => {
    resetDemo();
    window.history.replaceState(null, '', '/#/');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    Object.defineProperty(document, 'fullscreenEnabled', { value: false, configurable: true });
    Object.defineProperty(document, 'fullscreenElement', { value: null, configurable: true });
  });

  it('navigates live LandingPage PitchDeck via keyboard (Arrow/Page/Home/End), section buttons, and touch swipe', async () => {
    const user = userEvent.setup();
    render(<App />);

    const deck = screen.getByRole('region', { name: 'Pitch deck LABAMAX' });
    const slides = deck.querySelectorAll<HTMLElement>('.deck-slide');
    expect(slides.length).toBeGreaterThan(5);
    expect(slides[0]).toHaveAttribute('data-state', 'on');

    // Keyboard: ArrowRight, PageDown, ArrowLeft, PageUp, End, Home
    fireEvent.keyDown(deck, { key: 'ArrowRight' });
    expect(slides[1]).toHaveAttribute('data-state', 'on');
    expect(slides[0]).toHaveAttribute('data-state', 'past');

    fireEvent.keyDown(deck, { key: 'PageDown' });
    expect(slides[2]).toHaveAttribute('data-state', 'on');

    fireEvent.keyDown(deck, { key: 'ArrowLeft' });
    expect(slides[1]).toHaveAttribute('data-state', 'on');

    fireEvent.keyDown(deck, { key: 'PageUp' });
    expect(slides[0]).toHaveAttribute('data-state', 'on');

    // Clamps at 0 when pressing ArrowLeft on first slide
    fireEvent.keyDown(deck, { key: 'ArrowLeft' });
    expect(slides[0]).toHaveAttribute('data-state', 'on');

    // End jumps to last slide, Home returns to first
    fireEvent.keyDown(deck, { key: 'End' });
    expect(slides[slides.length - 1]).toHaveAttribute('data-state', 'on');
    fireEvent.keyDown(deck, { key: 'ArrowRight' });
    expect(slides[slides.length - 1]).toHaveAttribute('data-state', 'on');

    fireEvent.keyDown(deck, { key: 'Home' });
    expect(slides[0]).toHaveAttribute('data-state', 'on');

    // Section navigation jumps to section start
    const sectionNav = within(deck).getByRole('navigation', { name: 'Bagian presentasi' });
    const sectionButtons = within(sectionNav).getAllByRole('button');
    await user.click(sectionButtons[sectionButtons.length - 1]);
    expect(slides[0]).toHaveAttribute('data-state', 'past');

    // Touch swipe left/right on stage (mouse drag ignored)
    const stage = deck.querySelector<HTMLElement>('.deck-stage')!;
    fireEvent.keyDown(deck, { key: 'Home' });
    fireEvent.pointerDown(stage, { pointerType: 'mouse', clientX: 300, clientY: 100 });
    fireEvent.pointerUp(stage, { pointerType: 'mouse', clientX: 50, clientY: 100 });
    expect(slides[0]).toHaveAttribute('data-state', 'on');

    fireEvent.pointerDown(stage, { pointerType: 'touch', clientX: 300, clientY: 100 });
    fireEvent.pointerUp(stage, { pointerType: 'touch', clientX: 100, clientY: 105 });
    expect(slides[1]).toHaveAttribute('data-state', 'on');

    fireEvent.pointerDown(stage, { pointerType: 'touch', clientX: 100, clientY: 100 });
    fireEvent.pointerUp(stage, { pointerType: 'touch', clientX: 300, clientY: 105 });
    expect(slides[0]).toHaveAttribute('data-state', 'on');

    fireEvent.pointerCancel(stage);
  });

  it('supports fullscreen toggle, image slide kind, and closing slide action buttons', async () => {
    const user = userEvent.setup();
    Object.defineProperty(document, 'fullscreenEnabled', { value: true, configurable: true });
    const reqFs = vi.fn().mockResolvedValue(undefined);
    const exitFs = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', { value: reqFs, configurable: true });
    Object.defineProperty(document, 'exitFullscreen', { value: exitFs, configurable: true });

    const onActionClick = vi.fn();
    const miniSlides: PitchSlide[] = [
      {
        kind: 'image',
        id: 'img-slide',
        label: 'Lampiran',
        src: '/pitch/app-studio.webp',
        alt: 'Tampilan Studio Harga',
      },
      {
        kind: 'closing',
        id: 'close-slide',
        label: 'Mulai',
        title: 'Coba LABAMAX sekarang',
        body: 'Tanpa login.',
        shots: [{ src: '/pitch/app-studio.webp', label: 'Studio Harga' }],
      },
    ];

    expect(slideTone(miniSlides[0])).toBe('light');

    render(
      <PitchDeck
        slides={miniSlides}
        actions={[{ label: 'Buka Studio', onClick: onActionClick, primary: true }]}
      />
    );

    const deck = screen.getByRole('region', { name: 'Pitch deck LABAMAX' });
    const fsBtn = within(deck).getByRole('button', { name: /Layar penuh|Fullscreen/i });
    await user.click(fsBtn);
    expect(reqFs).toHaveBeenCalledTimes(1);

    // Simulate entering fullscreen, then exiting via closing action
    Object.defineProperty(document, 'fullscreenElement', { value: deck, configurable: true });
    fireEvent(document, new Event('fullscreenchange'));

    fireEvent.keyDown(deck, { key: 'End' });
    await user.click(within(deck).getByRole('button', { name: 'Buka Studio' }));
    expect(exitFs).toHaveBeenCalled();
    expect(onActionClick).toHaveBeenCalledTimes(1);
  });
});

describe('TestimonialsSection placeholder gate', () => {
  it('renders nothing while the quotes are placeholders', () => {
    expect(TESTIMONIALS_ARE_PLACEHOLDER).toBe(true);
    const { container } = render(<TestimonialsSection />);
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole('region', { name: 'Testimoni pengguna' })).not.toBeInTheDocument();
  });

  it('keeps placeholder quotes off the live landing page', () => {
    window.history.replaceState(null, '', '/#/');
    render(<App />);
    expect(screen.queryByRole('region', { name: 'Testimoni pengguna' })).not.toBeInTheDocument();
    for (const t of TESTIMONIALS) {
      expect(screen.queryByText(t.quote)).not.toBeInTheDocument();
    }
  });
});

describe('TestimonialsSection carousel navigation, wrap-around, swipe & autoplay', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('starts on slide 2, wraps prev/next, jumps via dots & side cards, and handles touch swipe', async () => {
    const user = userEvent.setup();
    render(<TestimonialsSection allowPlaceholder />);

    const region = screen.getByRole('region', { name: 'Testimoni pengguna' });
    const slides = region.querySelectorAll<HTMLElement>('.testi-slide');
    expect(slides.length).toBe(TESTIMONIALS.length);
    expect(slides[1]).toHaveAttribute('data-active', 'true');

    // Next -> index 2
    await user.click(screen.getByRole('button', { name: 'Testimoni berikutnya' }));
    expect(slides[2]).toHaveAttribute('data-active', 'true');

    // Click dot 1 -> index 0
    await user.click(screen.getByRole('button', { name: new RegExp(`Testimoni 1: ${TESTIMONIALS[0].name}`) }));
    expect(slides[0]).toHaveAttribute('data-active', 'true');

    // Prev from 0 wraps around to last slide
    await user.click(screen.getByRole('button', { name: 'Testimoni sebelumnya' }));
    expect(slides[TESTIMONIALS.length - 1]).toHaveAttribute('data-active', 'true');

    // Clicking an inactive side card selects it
    await user.click(slides[0]);
    expect(slides[0]).toHaveAttribute('data-active', 'true');

    // Touch swipe left -> index 1; mouse pointer ignored
    fireEvent.pointerDown(region, { pointerType: 'mouse', clientX: 300, clientY: 50 });
    fireEvent.pointerUp(region, { pointerType: 'mouse', clientX: 50, clientY: 50 });
    expect(slides[0]).toHaveAttribute('data-active', 'true');

    fireEvent.pointerDown(region, { pointerType: 'touch', clientX: 300, clientY: 50 });
    fireEvent.pointerUp(region, { pointerType: 'touch', clientX: 100, clientY: 55 });
    expect(slides[1]).toHaveAttribute('data-active', 'true');

    fireEvent.pointerCancel(region);
  });

  it('auto-advances after 6.5s and pauses on hover/focus', () => {
    vi.useFakeTimers();
    render(<TestimonialsSection allowPlaceholder />);

    const region = screen.getByRole('region', { name: 'Testimoni pengguna' });
    const slides = region.querySelectorAll<HTMLElement>('.testi-slide');
    expect(slides[1]).toHaveAttribute('data-active', 'true');

    // Autoplay advances 1 -> 2
    act(() => {
      vi.advanceTimersByTime(6500);
    });
    expect(slides[2]).toHaveAttribute('data-active', 'true');

    // Hover pauses autoplay
    fireEvent.mouseEnter(region);
    act(() => {
      vi.advanceTimersByTime(13000);
    });
    expect(slides[2]).toHaveAttribute('data-active', 'true');

    // Leave resumes autoplay
    fireEvent.mouseLeave(region);
    act(() => {
      vi.advanceTimersByTime(6500);
    });
    expect(slides[3]).toHaveAttribute('data-active', 'true');
  });
});
