import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getDefaultChannelRules,
  getDefaultKloters,
  getDefaultState,
  loadState,
  resetDemo,
  saveState,
  SKU_PRESETS,
  STORAGE_KEY,
} from '../storage/demo-store';

describe('demo-store persistence & fallback', () => {
  beforeEach(() => {
    resetDemo();
  });

  it('returns clean default state matching the first SKU preset and 4 Semarang kloters', () => {
    const state = getDefaultState();
    expect(state.activePresetId).toBe(SKU_PRESETS[0].id);
    expect(state.sku.hargaJual).toBe(SKU_PRESETS[0].sku.hargaJual);
    expect(state.sku.activeKloterApplied).toBeNull();
    expect(state.channelRules.length).toBeGreaterThanOrEqual(4);
    expect(state.kloters.length).toBe(4);
    expect(state.selectedSimChannelId).toBe('tokopedia');
  });

  it('returns fresh deep copies from getDefaultChannelRules and getDefaultKloters', () => {
    const rulesA = getDefaultChannelRules();
    const rulesB = getDefaultChannelRules();
    rulesA[0].fees[0].ratePct = 99;
    expect(rulesB[0].fees[0].ratePct).not.toBe(99);

    const klotersA = getDefaultKloters();
    const klotersB = getDefaultKloters();
    klotersA[0].participants.push({ ...klotersA[0].participants[0] });
    expect(klotersB[0].participants.length).toBeLessThan(klotersA[0].participants.length);
  });

  it('persists and reloads state via in-memory fallback in node environment', () => {
    const state = getDefaultState();
    state.sku.hargaJual = 125_000;
    state.selectedSimChannelId = 'shopee';
    saveState(state);

    const reloaded = loadState();
    expect(reloaded.sku.hargaJual).toBe(125_000);
    expect(reloaded.selectedSimChannelId).toBe('shopee');
  });

  it('falls back cleanly to defaults when localStorage contains corrupted JSON', () => {
    const fakeStorage = {
      getItem: vi.fn((k: string) => (k === STORAGE_KEY ? '{corrupt-json' : null)),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    };
    vi.stubGlobal('window', { localStorage: fakeStorage });
    try {
      const loaded = loadState();
      expect(loaded.activePresetId).toBe(SKU_PRESETS[0].id);
      expect(loaded.kloters.length).toBe(4);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('survives localStorage SecurityError without throwing', () => {
    const blockedStorage = {
      getItem: vi.fn(() => {
        throw new Error('SecurityError');
      }),
      setItem: vi.fn(() => {
        throw new Error('QuotaExceededError');
      }),
      removeItem: vi.fn(() => {
        throw new Error('SecurityError');
      }),
    };
    vi.stubGlobal('window', { localStorage: blockedStorage });
    try {
      const state = getDefaultState();
      state.sku.hargaJual = 111_000;
      expect(() => saveState(state)).not.toThrow();
      const loaded = loadState();
      expect(loaded.sku.hargaJual).toBe(111_000);
      expect(() => resetDemo()).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
