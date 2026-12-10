import type { LeafletEventHandlerFnMap, TileEvent } from 'leaflet';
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

const codesByUrl = new Map<string, string[]>();

/** The tiles currently painted, by the element drawing them. */
const painted = new Map<
  Element,
  { url: string; type: string; container: Element | null }
>();

/**
 * MapLibre's: the codes its tiles reported, by `<type>/<z>/<x>/<y>` (it picks
 * the `{s}` host itself), and per layer type the keys of the tiles on screen.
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

/**
 * Whether a tile is on screen at all. Measured rather than computed from its
 * coordinates, which would have to mirror every `tileSize`/`zoomOffset` the
 * hi-DPI and feature-scale paths set.
 */
function onScreen(
  tile: Element,
  container: Element,
  rects: Map<Element, DOMRect>,
): boolean {
  let view = rects.get(container);

  if (!view) {
    view = container.getBoundingClientRect();

    rects.set(container, view);
  }

  const rect = tile.getBoundingClientRect();

  return (
    rect.right > view.left &&
    rect.left < view.right &&
    rect.bottom > view.top &&
    rect.top < view.bottom
  );
}

function compute(): TileAttribution {
  const byType = new Map<string, Set<string> | null>();

  const rects = new Map<Element, DOMRect>();

  for (const [tile, { url, type, container }] of painted) {
    // react-leaflet unbinds the handlers before it removes the layer, so a
    // layer switched off announces none of its removals. Leaflet takes a tile
    // out of the DOM before it says so, which outlives that.
    if (!tile.isConnected) {
      painted.delete(tile);

      continue;
    }

    // Leaflet keeps whole rings of tiles past the viewport after a pan
    // (`keepBuffer`). Skipped rather than dropped: a pan can bring one back
    // with no event of its own to put it there again.
    if (container && !onScreen(tile, container, rects)) {
      continue;
    }

    if (byType.get(type) === null) {
      continue;
    }

    const codes = codesByUrl.get(url);

    if (!codes) {
      byType.set(type, null);

      continue;
    }

    const set = byType.get(type) ?? new Set<string>();

    for (const code of codes) {
      set.add(code);
    }

    byType.set(type, set);
  }

  // MapLibre's, by the same rule: one tile not accounted for, the layer isn't.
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

  // A frame, not a microtask: a pan's worth of tile events collapses into one
  // pass, and the rects it reads are measured after layout has settled rather
  // than between Leaflet's own writes.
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

function remember(url: string, codes: string[]): void {
  codesByUrl.delete(url);

  codesByUrl.set(url, codes);

  if (codesByUrl.size > MAX_REMEMBERED) {
    const oldest = codesByUrl.keys().next();

    if (!oldest.done) {
      codesByUrl.delete(oldest.value);
    }
  }
}

/**
 * What a tile reported, off the response that delivered it. Reporting nothing
 * leaves the tile unknown, which widens its layer's credit. No recompute: this
 * runs before the tile is painted, and the `tileload` that follows schedules.
 */
export function noteTileCodes(url: string, headers: Headers): void {
  const codes = readTileCodes(headers);

  if (codes) {
    remember(url, codes);
  }
}

/** `noteTileCodes` for a MapLibre tile, by its `<type>/<z>/<x>/<y>`. */
export function noteTileKeyCodes(key: string, headers: Headers): void {
  const codes = readTileCodes(headers);

  if (codes) {
    rememberKey(key, codes);
  }
}

/** A MapLibre tile that failed: it draws nothing, so credits nothing. */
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

/**
 * Tiles whose image failed. Leaflet swaps in `errorTileUrl`, which then loads
 * like any other tile and announces itself as one — and that URL carries no
 * codes, so it would blank the whole layer's credit.
 */
const errored = new WeakSet<Element>();

const handlers = new Map<string, LeafletEventHandlerFnMap>();

/** Per layer type, the latest caller's: a custom map can change its kind. */
const licenseLoaders = new Map<string, () => unknown>();

/**
 * Leaflet handlers keeping a layer's painted tiles counted. Cached per layer
 * type because react-leaflet rebinds whenever the object's identity changes.
 * `loadLicenses` fetches the dictionary its codes are read by.
 */
export function tileAttributionHandlers(
  type: string,
  loadLicenses: () => unknown = loadTileLicenses,
): LeafletEventHandlerFnMap {
  licenseLoaders.set(type, loadLicenses);

  let cached = handlers.get(type);

  if (!cached) {
    cached = {
      tileload(event) {
        // Typed as an image, which a grid layer's tile needn't be.
        const tile: HTMLElement = (event as TileEvent).tile;

        // A premium placeholder is a `div`, and paints nothing to credit; a
        // shading layer drawn in the browser paints canvases.
        if (
          errored.has(tile) ||
          !(
            tile instanceof HTMLImageElement ||
            tile instanceof HTMLCanvasElement
          )
        ) {
          return;
        }

        // What it was fetched from: `src` may be an object URL, and Leaflet
        // blanks it before announcing the removal anyway.
        const url = tile.dataset['tileUrl'];

        if (url) {
          // wanted as soon as a tile is drawn, not when the credit is asked for
          void licenseLoaders.get(type)?.();

          painted.set(tile, {
            url,
            type,
            container: tile.closest('.leaflet-container'),
          });

          schedule();
        }
      },

      // Tiles that arrived after the view stopped moving, so after the last
      // `moveend` this layer was measured on.
      load() {
        schedule();
      },

      // Announced before the placeholder's own load, so the entry is gone and
      // the element marked by the time that arrives.
      tileerror(event) {
        const { tile } = event as TileEvent;

        // a grid layer may fail a tile without handing its element over
        if (!tile) {
          return;
        }

        errored.add(tile);

        if (painted.delete(tile)) {
          schedule();
        }
      },

      tileunload(event) {
        if (painted.delete((event as TileEvent).tile)) {
          schedule();
        }
      },
    };

    handlers.set(type, cached);
  }

  return cached;
}

/**
 * Recomputes which painted tiles are on screen, for the map to call as it
 * settles: panning back over tiles Leaflet kept loads nothing, so no tile event
 * marks the view that no longer shows them.
 */
export const scheduleTileAttribution = schedule;

function subscribe(listener: () => void): () => void {
  void loadTileLicenses();

  // A layer switched off announces no removals — react-leaflet unbinds the
  // handlers first — so its tiles are only pruned the next time this runs.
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
