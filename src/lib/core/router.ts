export type AppRoute = 'ringkasan' | 'studio' | 'simulasi' | 'kloter' | 'not-found';

export type StudioStep = 1 | 2 | 3 | 4 | 5;

export interface ParsedLocation {
  route: AppRoute;
  studioStep: StudioStep;
  /** The unrecognized route segment when `route === 'not-found'`, otherwise null. */
  unknownPath: string | null;
}

const STUDIO_STEP_RE = /^studio\/([1-5])$/;

function matchSegment(segment: string): ParsedLocation {
  if (segment === '' || segment === 'ringkasan') {
    return { route: 'ringkasan', studioStep: 1, unknownPath: null };
  }
  if (segment === 'studio') {
    return { route: 'studio', studioStep: 1, unknownPath: null };
  }
  const studioMatch = segment.match(STUDIO_STEP_RE);
  if (studioMatch) {
    return {
      route: 'studio',
      studioStep: Number(studioMatch[1]) as StudioStep,
      unknownPath: null,
    };
  }
  if (segment === 'simulasi') {
    return { route: 'simulasi', studioStep: 1, unknownPath: null };
  }
  if (segment === 'kloter') {
    return { route: 'kloter', studioStep: 1, unknownPath: null };
  }
  return {
    route: 'not-found',
    studioStep: 1,
    unknownPath: `/${segment}`,
  };
}

/**
 * Pure deterministic location parser (DFSM transition function for URL -> AppRoute).
 * Unknown hashes or pathnames transition explicitly to `'not-found'` rather than
 * silently falling back to `'ringkasan'`.
 */
export function parseLocation(hash: string, pathname: string): ParsedLocation {
  const trimmedHash = (hash ?? '').trim();
  if (trimmedHash.startsWith('#') && trimmedHash.length > 1) {
    const withoutHash = trimmedHash.slice(1).split('?')[0];
    const normalized = withoutHash.replace(/^\/+|\/+$/g, '');
    return matchSegment(normalized);
  }

  const normalizedPath = (pathname ?? '')
    .trim()
    .split('?')[0]
    .replace(/^\/+|\/+$/g, '');

  if (normalizedPath === '' || normalizedPath === 'index.html') {
    return { route: 'ringkasan', studioStep: 1, unknownPath: null };
  }

  return matchSegment(normalizedPath);
}

/** Builds the canonical hash string for a valid navigable route. */
export function buildHashForRoute(
  route: Exclude<AppRoute, 'not-found'>,
  step?: StudioStep
): string {
  if (route === 'ringkasan') return '#/';
  if (route === 'studio' && step) return `#/studio/${step}`;
  return `#/${route}`;
}
