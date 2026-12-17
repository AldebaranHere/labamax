// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { auditBulkCatalog } from '../core/bulk-audit';
import { compareEceranVsKloter } from '../core/buyer-simulator';
import {
  calculateKloterSavings,
  generateKloterRecap,
} from '../core/kloter-engine';
import {
  buildWhatsAppKloterMessage,
  decodeKloterSharePayload,
} from '../core/kloter-share';
import type { ChannelId, KloterBatch } from '../core/types';
import {
  getDefaultChannelRules,
  getDefaultKloters,
  SKU_PRESETS,
} from '../storage/demo-store';
import { channelMeta, CHANNEL_META } from '../ui/channel-meta';
import { smoothScrollToElement } from '../ui/motion';

describe('src/lib/** edge cases for 100% core & utility coverage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('kloter-engine handles zero hargaEceranUnit and zero moqTarget safely', () => {
    const zeroBatch: KloterBatch = {
      ...getDefaultKloters()[0],
      hargaEceranUnit: 0,
      hargaGrosirUnit: 0,
      moqTarget: 0,
      currentJoinedQty: 0,
    };
    const savings = calculateKloterSavings(zeroBatch, 10);
    expect(savings.hematPct).toBe(0);
    expect(savings.projectedFillPct).toBe(100);

    const recap = generateKloterRecap(zeroBatch);
    expect(recap.fillPct).toBe(100);
  });

  it('kloter-share rejects malformed participant tuples and formats full-quota / zero-retail WA messages', () => {
    // Malformed participant entry inside valid JSON base64url payload
    const badPayload = {
      v: 1,
      i: 'k-bad',
      n: 'Test',
      c: 'Tembalang',
      m: 100,
      j: 50,
      e: 2000,
      g: 1000,
      r: [['only-one-field']],
    };
    const b64 = Buffer.from(JSON.stringify(badPayload), 'utf-8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
    expect(decodeKloterSharePayload(b64)).toBeNull();

    const fullZeroBatch: KloterBatch = {
      ...getDefaultKloters()[0],
      hargaEceranUnit: 0,
      currentJoinedQty: getDefaultKloters()[0].moqTarget,
      status: 'KUOTA_PENUH',
    };
    const msg = buildWhatsAppKloterMessage(fullZeroBatch, 'https://example.com/#/kloter');
    expect(msg).toContain('Hemat 0%');
    expect(msg).toContain('KUOTA PENUH 100%');
  });

  it('bulk-audit returns avgMarginPct = 0 for an empty catalog', () => {
    const rule = getDefaultChannelRules()[0];
    const summary = auditBulkCatalog([], rule, {
      targetMarginPct: 20,
      sapaUmkmVerified: false,
    });
    expect(summary.totalSkus).toBe(0);
    expect(summary.avgMarginPct).toBe(0);
  });

  it('compareEceranVsKloter returns null BEP when both retail and kloter scenarios lose money', () => {
    const rule = getDefaultChannelRules()[0];
    const losingSku = { ...SKU_PRESETS[0].sku, hargaJual: 10_000 };
    const result = compareEceranVsKloter(losingSku, losingSku, rule, 300);
    expect(result.bepUnitEceran).toBeNull();
    expect(result.bepUnitKloter).toBeNull();
  });

  it('channelMeta falls back to direct metadata for unknown channel ids', () => {
    expect(channelMeta('unknown-channel' as ChannelId)).toEqual(CHANNEL_META.direct);
  });

  it('smoothScrollToElement animates rAF ticks to completion and cleans up listeners', () => {
    const scrollTo = vi.fn();
    window.scrollTo = scrollTo;

    let now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const rafQueue: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafQueue.push(cb);
      return rafQueue.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const el = document.createElement('div');
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
      top: 500,
      left: 0,
      right: 100,
      bottom: 540,
      width: 100,
      height: 40,
      x: 0,
      y: 500,
      toJSON: () => ({}),
    });

    smoothScrollToElement(el, 80);
    expect(rafQueue.length).toBe(1);

    // Mid-animation tick
    now = 300;
    rafQueue.shift()!(now);
    expect(rafQueue.length).toBe(1);

    // Completion tick (p >= 1)
    now = 1500;
    rafQueue.shift()!(now);
    expect(scrollTo).toHaveBeenLastCalledWith(0, 420);
  });
});
