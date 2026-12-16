import { describe, it, expect } from 'vitest';
import kloterCatalogData from '../../../data/kloter-catalog.json';
import type { KloterBatch } from '../types';
import { generateKloterRecap, joinKloter } from '../kloter-engine';
import {
  buildKloterShareUrl,
  buildWhatsAppKloterMessage,
  buildWhatsAppRecapMessage,
  buildWhatsAppShareLink,
  decodeKloterSharePayload,
  encodeKloterSharePayload,
} from '../kloter-share';

const kloterCatalog = kloterCatalogData as KloterBatch[];
const cupKloter = kloterCatalog[0];

describe('kloter-share: serverless URL-safe UTF-8 base64 codec', () => {
  it('round-trips a KloterBatch cleanly including Indonesian punctuation and participants', () => {
    const encoded = encodeKloterSharePayload(cupKloter);
    expect(typeof encoded).toBe('string');
    expect(encoded.length).toBeGreaterThan(20);
    // URL-safe base64 has no +, /, or =
    expect(encoded).not.toMatch(/[+/=]/);

    const decoded = decodeKloterSharePayload(encoded);
    expect(decoded).toEqual(cupKloter);
  });

  it('returns null safely on empty, malformed, or truncated payloads without throwing', () => {
    expect(decodeKloterSharePayload('')).toBeNull();
    expect(decodeKloterSharePayload('!!!not-base64!!!')).toBeNull();
    expect(decodeKloterSharePayload('e30')).toBeNull(); // "{}" missing required fields
    const valid = encodeKloterSharePayload(cupKloter);
    expect(decodeKloterSharePayload(valid.slice(0, 18))).toBeNull();
  });

  it('builds a valid #/kloter?share=<encoded> link', () => {
    const url = buildKloterShareUrl('https://labamax.example.com/', cupKloter);
    expect(url).toMatch(/^https:\/\/labamax\.example\.com\/#\/kloter\?share=[A-Za-z0-9_-]+$/);
  });
});

describe('kloter-share: WhatsApp broadcast & recap builders', () => {
  it('generates Indonesian WhatsApp broadcast message with savings, remaining quota, DP 30%, Drop Point, and share URL', () => {
    const shareUrl = buildKloterShareUrl('https://labamax.example.com/', cupKloter);
    const msg = buildWhatsAppKloterMessage(cupKloter, shareUrl);

    expect(msg).toContain(cupKloter.namaBarang);
    expect(msg).toContain('Rp 2.500');
    expect(msg).toContain('Rp 1.450');
    expect(msg).toContain('250 pcs');
    expect(msg).toContain('30%');
    expect(msg).toContain(cupKloter.dropPointAddress);
    expect(msg).toContain(shareUrl);

    const waUrl = buildWhatsAppShareLink(msg);
    expect(waUrl.startsWith('https://wa.me/?text=')).toBe(true);
  });

  it('generates Indonesian WhatsApp billing recap with DP collected, participant breakdown, and Drop Point', () => {
    const fullBatch = joinKloter(cupKloter, 'Kedai Demo Semarang', 250).batch;
    const recap = generateKloterRecap(fullBatch);
    const msg = buildWhatsAppRecapMessage(fullBatch, recap);

    expect(msg).toContain('REKAP KLOTER');
    expect(msg).toContain(fullBatch.namaBarang);
    expect(msg).toContain('Kedai Demo Semarang');
    expect(msg).toContain(recap.dropPointAddress);
    expect(msg).toContain('Rp 435.000');
  });
});
