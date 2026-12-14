import { useSyncExternalStore } from 'react';
import {
  type AttributionDef,
  FM_ATTR,
  OSM_DATA_ATTR,
  RENDERER_COUNTRIES,
} from './mapDefinitions.js';
import { type LicenseDict, loadTileLicenses } from './tileLicenses.js';

/** Tiles whose codes are remembered; a dropped one reads back as unknown. */
const MAX_REMEMBERED = 2048;

/**
 * The codes the tiles reported, by `<type>/<z>/<x>/<y>` (MapLibre picks the
 * `{s}` host itself), and per layer type the keys of the tiles on screen.
 */
const codesByKey = new Map<string, string[]>();

const viewTiles = new Map<string, string[] | null>();

const listeners = new Set<() => void>();

/**
 * Per layer type, the codes of every tile it currently paints — or `null` while
 * any of them is unaccounted for, which is every layer the renderer doesn't
 * serve.
 */
export type TileAttribution = Record<string, string[] | null>;

const EMPTY: TileAttribution = {};

let snapshot: TileAttribution = EMPTY;

function compute(): TileAttribution {
  const byType = new Map<string, Set<string> | null>();

  // One tile not accounted for, and the layer isn't.
  for (const [type, keys] of viewTiles) {
    const reported = keys?.map((key) => codesByKey.get(key));

    byType.set(
      type,
      reported?.every((codes) => codes !== undefined)
        ? new Set(reported.flat())
        : null,
    );
  }

  const next: TileAttribution = {};

  for (const [type, set] of byType) {
    next[type] = set && [...set].sort();
  }

  return next;
}

function same(a: TileAttribution, b: TileAttribution): boolean {
  const keys = Object.keys(a);

  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => {
      const x = a[key];

      const y = b[key];

      return x == null || y == null
        ? x === y
        : x.length === y.length && x.every((code, i) => code === y[i]);
    })
  );
}

let scheduled = false;

function schedule(): void {
  if (scheduled) {
    return;
  }

  scheduled = true;

  // A frame, not a microtask: a pan's worth of tile reports collapses into one
  // pass.
  requestAnimationFrame(() => {
    scheduled = false;

    const next = compute();

    if (!same(snapshot, next)) {
      snapshot = next;

      for (const listener of listeners) {
        listener();
      }
    }
  });
}

/**
 * What a tile reported, off the response that delivered it, by its
 * `<type>/<z>/<x>/<y>`. Reporting nothing leaves the tile unknown, which widens
 * its layer's credit.
 */
export function noteTileKeyCodes(key: string, headers: Headers): void {
  const codes = readTileCodes(headers);

  if (codes) {
    rememberKey(key, codes);
  }
}

/** A tile that failed: it draws nothing, so credits nothing. */
export function noteTileKeyNoCodes(key: string): void {
  rememberKey(key, []);
}

function rememberKey(key: string, codes: string[]): void {
  codesByKey.delete(key);

  codesByKey.set(key, codes);

  if (codesByKey.size > MAX_REMEMBERED) {
    const oldest = codesByKey.keys().next();

    if (!oldest.done) {
      codesByKey.delete(oldest.value);
    }
  }

  schedule();
}

/**
 * The tiles a MapLibre layer has on screen, by `<type>/<z>/<x>/<y>`; `null`
 * when they can't be named (unknown, as a tile that hasn't reported), and
 * `undefined` once the layer is gone.
 */
export function setViewTiles(
  type: string,
  keys: string[] | null | undefined,
): void {
  if (keys === undefined) {
    viewTiles.delete(type);
  } else {
    viewTiles.set(type, keys);
  }

  schedule();
}

function subscribe(listener: () => void): () => void {
  void loadTileLicenses();

  schedule();

  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function useTileAttribution(): TileAttribution {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => EMPTY,
  );
}

/** The header a tile names its datasets in, for a reader holding the response. */
export const ATTRIBUTION_HEADER = 'X-Attribution';

/**
 * The codes a tile response reports, or `null` if it reports none — present and
 * empty being a tile that credits nothing, which is an answer. Cross-origin the
 * header must be named in `Access-Control-Expose-Headers` to be readable at
 * all, and missing it looks exactly like a tile reporting nothing.
 */
export function readTileCodes(headers: Headers): string[] | null {
  const header = headers.get(ATTRIBUTION_HEADER);

  return header === null ? null : splitAttributionHeader(header);
}

/** Commas, as the header spells the list wherever it appears — a tile's and an export's alike. */
export function splitAttributionHeader(header: string): string[] {
  return header.split(',').filter(Boolean);
}

/** The namespace each one-character code prefix is short for. */
const NAMESPACES: Record<string, string> = {
  s: 'shading',
  c: 'contours',
};

/** The code as `/licenses` keys it, or `null` if it isn't one at all. */
export function expandCode(code: string): string | null {
  if (code === 'o') {
    return 'osm';
  }

  const namespace = NAMESPACES[code[0] ?? ''];

  const key = code.slice(1);

  return namespace && key ? `${namespace}:${key}` : null;
}

/**
 * Codes the app renders in its own words. Only for the ones it says something
 * the renderer's string can't — a translated label, a link into the app — since
 * anywhere else a local copy would just be the dictionary going stale.
 */
const PRESENTED_LOCALLY: Record<string, AttributionDef> = {
  osm: OSM_DATA_ATTR,
};

/** Dataset keys the renderer names by a territory the coverage lists differently. */
const COUNTRY_ALIASES: Record<string, string> = { en: 'gb', wls: 'gb' };

/**
 * The country a dataset key belongs to, for narrowing the catalogue by what is
 * in view. A key can name a region (`de_by`), so only the part before the
 * underscore is read; a global source is left uncountried and therefore always
 * credited, which is the direction to fail in.
 */
function countryOf(code: string): string | undefined {
  const name = code.split(':')[1]?.split('_')[0];

  const key = name && (COUNTRY_ALIASES[name] ?? name);

  return key && RENDERER_COUNTRIES.has(key) ? key : undefined;
}

/**
 * Every dataset the renderer knows, for crediting a layer whose tiles didn't say
 * which of them they drew.
 */
export function licenseAttributions(licenses: LicenseDict): AttributionDef[] {
  return Object.entries(licenses)
    .filter(([code]) => !PRESENTED_LOCALLY[code])
    .flatMap(([code, entries]) =>
      entries.map(({ title, url }) => ({
        type: 'data' as const,
        name: title,
        url,
        country: countryOf(code),
        dataset: code,
      })),
    );
}

/**
 * The sources a tile's codes stand for, or `null` if any of them is unresolved:
 * the credit then has to widen back to the layer's whole list rather than
 * silently drop a source. The server is what says which sources those are —
 * `licenses` is its dictionary, and without it nothing resolves. `floor` is
 * credited whatever the codes say.
 */
export function resolveTileCodes(
  codes: string[] | null | undefined,
  licenses: LicenseDict | null | undefined,
  // The renderer's default. Neither has a code of its own: the renderer is ours
  // to credit whatever a tile drew, and the map is an OSM-derived work even
  // where a tile — open sea, an empty quarter — put none of it on screen.
  floor: AttributionDef[] = [FM_ATTR, OSM_DATA_ATTR],
): AttributionDef[] | null {
  if (!codes || !licenses) {
    return null;
  }

  const resolved: AttributionDef[] = [...floor];

  for (const code of codes) {
    const expanded = expandCode(code);

    if (!expanded) {
      return null;
    }

    const local = PRESENTED_LOCALLY[expanded];

    if (local) {
      // `osm` is seeded above, so its code adds nothing
      if (!resolved.includes(local)) {
        resolved.push(local);
      }

      continue;
    }

    const entries = licenses[expanded];

    if (!entries) {
      return null;
    }

    for (const { title, url } of entries) {
      resolved.push({
        type: 'data',
        name: title,
        url,
        country: countryOf(expanded),
        dataset: expanded,
      });
    }
  }

  return resolved;
}
