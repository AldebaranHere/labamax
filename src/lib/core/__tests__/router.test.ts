import { describe, expect, it } from 'vitest';
import { buildHashForRoute, parseLocation } from '../router';

describe('DFSM router — parseLocation', () => {
  it('routes root and index.html to ringkasan', () => {
    expect(parseLocation('', '/')).toEqual({
      route: 'ringkasan',
      studioStep: 1,
      unknownPath: null,
    });
    expect(parseLocation('', '/index.html')).toEqual({
      route: 'ringkasan',
      studioStep: 1,
      unknownPath: null,
    });
    expect(parseLocation('#/', '/')).toEqual({
      route: 'ringkasan',
      studioStep: 1,
      unknownPath: null,
    });
    expect(parseLocation('#/ringkasan', '/')).toEqual({
      route: 'ringkasan',
      studioStep: 1,
      unknownPath: null,
    });
  });

  it('routes valid workspace hashes and studio steps 1..5', () => {
    expect(parseLocation('#/studio', '/')).toEqual({
      route: 'studio',
      studioStep: 1,
      unknownPath: null,
    });
    for (const step of [1, 2, 3, 4, 5] as const) {
      expect(parseLocation(`#/studio/${step}`, '/')).toEqual({
        route: 'studio',
        studioStep: step,
        unknownPath: null,
      });
    }
    expect(parseLocation('#/simulasi', '/')).toEqual({
      route: 'simulasi',
      studioStep: 1,
      unknownPath: null,
    });
    expect(parseLocation('#/kloter', '/')).toEqual({
      route: 'kloter',
      studioStep: 1,
      unknownPath: null,
    });
  });

  it('strips query parameters from valid hash routes (e.g. kloter share links)', () => {
    expect(parseLocation('#/kloter?share=abc123', '/')).toEqual({
      route: 'kloter',
      studioStep: 1,
      unknownPath: null,
    });
    expect(parseLocation('#/studio/3?from=tour', '/')).toEqual({
      route: 'studio',
      studioStep: 3,
      unknownPath: null,
    });
  });

  it('routes valid pathname fallbacks when hash is empty', () => {
    expect(parseLocation('', '/studio')).toEqual({
      route: 'studio',
      studioStep: 1,
      unknownPath: null,
    });
    expect(parseLocation('', '/studio/4')).toEqual({
      route: 'studio',
      studioStep: 4,
      unknownPath: null,
    });
    expect(parseLocation('', '/simulasi')).toEqual({
      route: 'simulasi',
      studioStep: 1,
      unknownPath: null,
    });
    expect(parseLocation('', '/kloter')).toEqual({
      route: 'kloter',
      studioStep: 1,
      unknownPath: null,
    });
  });

  it('transitions unknown hashes and out-of-range studio steps explicitly to not-found', () => {
    expect(parseLocation('#/tidak-ada', '/')).toEqual({
      route: 'not-found',
      studioStep: 1,
      unknownPath: '/tidak-ada',
    });
    expect(parseLocation('#/studio/0', '/')).toEqual({
      route: 'not-found',
      studioStep: 1,
      unknownPath: '/studio/0',
    });
    expect(parseLocation('#/studio/6', '/')).toEqual({
      route: 'not-found',
      studioStep: 1,
      unknownPath: '/studio/6',
    });
    expect(parseLocation('#/studio/199', '/')).toEqual({
      route: 'not-found',
      studioStep: 1,
      unknownPath: '/studio/199',
    });
    expect(parseLocation('#/studio/abc', '/')).toEqual({
      route: 'not-found',
      studioStep: 1,
      unknownPath: '/studio/abc',
    });
  });

  it('transitions unknown pathnames explicitly to not-found when hash is empty', () => {
    expect(parseLocation('', '/halaman-palsu')).toEqual({
      route: 'not-found',
      studioStep: 1,
      unknownPath: '/halaman-palsu',
    });
    expect(parseLocation('', '/studio/99')).toEqual({
      route: 'not-found',
      studioStep: 1,
      unknownPath: '/studio/99',
    });
  });

  it('builds canonical hash strings for all navigable routes', () => {
    expect(buildHashForRoute('ringkasan')).toBe('#/');
    expect(buildHashForRoute('studio')).toBe('#/studio');
    expect(buildHashForRoute('studio', 5)).toBe('#/studio/5');
    expect(buildHashForRoute('simulasi')).toBe('#/simulasi');
    expect(buildHashForRoute('kloter')).toBe('#/kloter');
  });
});
