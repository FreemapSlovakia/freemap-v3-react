import { fetchOrNetworkError } from '@app/httpRequest.js';
import { noteBlankTile } from '@features/parameterizedShading/renderer/shadingStore.js';
import { abortable } from '@shared/abortable.js';
import { isAbortError } from '@shared/isAbortError.js';
import { lruSet, lruTrim } from '@shared/lru.js';
import {
  noteTileKeyCodes,
  noteTileKeyNoCodes,
} from '@shared/tileAttribution.js';
import {
  coverageFailing,
  loadTileCoverage,
  unknownCoverage,
} from '@shared/tileCoverage.js';
import {
  buildTileUrl,
  markDrawnTile,
  TILE_REFERRER_POLICY,
  upgradeToHttps,
} from '@shared/tileUrl.js';
import { requestWms } from '@shared/wms.js';
import { addProtocol, setMaxParallelImageRequests } from 'maplibre-gl';
import { isTeaserTile, lockedTile } from './lockedTile.js';
import { TILE_PROTOCOL } from './protocolTiles.js';
import { noteTileOutcome } from './tileOutcomes.js';

// A transparent 1×1 PNG, what a skipped tile is drawn as.
const EMPTY_TILE = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  ),
  (c) => c.charCodeAt(0),
).buffer;

// How often a coverage that failed is asked for again; meanwhile tiles don't wait for it, and both layers are fetched.
const RETRY_MS = 60_000;

const lastTry = new Map<string, number>();

function coverageOf(url: string) {
  if (coverageFailing(url) && Date.now() - (lastTry.get(url) ?? 0) < RETRY_MS) {
    return unknownCoverage;
  }

  lastTry.set(url, Date.now());

  return loadTileCoverage(url);
}

let premiumToken: string | null = null;

/** The premium account's token, sent where `protocolTiles` asks for it. */
export function setPremiumTileToken(token: string | null): void {
  premiumToken = token;
}

let tilted = false;

/**
 * Whether the map is tilted, where a marked tile's text is unreadable over the
 * relief: it is drawn unmarked then, the teaser quarter like the rest.
 */
export function setTilesTilted(on: boolean): void {
  tilted = on;
}

type FetchOptions = {
  signal: AbortSignal;
  authorization?: string | undefined;
  /** Marked for the service worker's browse cache, which takes tile maps only. */
  browsed?: boolean | undefined;
};

async function fetchTile(
  url: string,
  { signal, authorization, browsed }: FetchOptions,
) {
  const upgraded = upgradeToHttps(url);

  // A transport failure as `NetworkError`, which `requestWms` tells apart.
  // TODO: the marker breaks a custom map whose server signs its whole query.
  const res = await fetchOrNetworkError(
    new Request(browsed ? markDrawnTile(upgraded) : upgraded, {
      signal,
      referrerPolicy: TILE_REFERRER_POLICY,
      ...(authorization && { headers: { Authorization: authorization } }),
    }),
  );

  if (!res.ok) {
    // With `status`, which keeps MapLibre from reporting a 404 as a map error.
    // A refused tile (a premium zoom with a stale token) is reported as one
    // too: a map error each would flood the console while panning.
    const refused = res.status === 401 || res.status === 403;

    // An unread body holds its stream open until garbage collection; panning
    // past refused premium tiles piles up enough of them to kill the tab.
    res.body?.cancel().catch(() => {});

    throw Object.assign(new Error(`tile ${res.status}`), {
      status: refused ? 404 : res.status,
    });
  }

  return { data: await res.arrayBuffer(), headers: res.headers };
}

// Ancestors fetched once for the tiles under them: unaborted, as other tiles
// may wait on them. A failure, which the browser doesn't cache, is kept a
// minute, as a 404 and an outage look alike (no CORS on Esri's 404).
const ancestors = new Map<
  string,
  Promise<{ data: ArrayBuffer; headers: Headers }>
>();

function fetchAncestor(url: string, options: FetchOptions) {
  let pending = ancestors.get(url);

  if (!pending) {
    const fetched = fetchTile(url, {
      ...options,
      signal: new AbortController().signal,
    });

    fetched.catch(() =>
      setTimeout(() => {
        if (ancestors.get(url) === fetched) {
          ancestors.delete(url);
        }
      }, 60_000),
    );

    pending = fetched;
  }

  lruSet(ancestors, url, pending);

  lruTrim(ancestors, 64);

  return pending;
}

/**
 * Tile `coords` as the matching part of its nearest ancestor up to `levels`
 * zooms up, enlarged, or `failure` rethrown if none answers either. Any failure
 * counts: Esri's 404 carries no CORS header, so it reads as a network error.
 */
async function enlargedAncestor(
  template: string,
  { z, x, y }: { z: number; x: number; y: number },
  levels: number,
  options: FetchOptions,
  failure: unknown,
): Promise<{ data: ImageBitmap; headers: Headers }> {
  for (let up = 1; up <= Math.min(levels, z); up++) {
    const ancestor = await fetchAncestor(
      buildTileUrl(template, x >> up, y >> up, z - up),
      options,
    ).catch(() => undefined);

    options.signal.throwIfAborted();

    if (!ancestor) {
      continue;
    }

    const image = await createImageBitmap(new Blob([ancestor.data]));

    const side = image.width / 2 ** up;

    const mask = 2 ** up - 1;

    try {
      const data = await createImageBitmap(
        image,
        (x & mask) * side,
        (y & mask) * side,
        side,
        side,
        {
          resizeWidth: image.width,
          resizeHeight: image.height,
          resizeQuality: 'high',
        },
      );

      // MapLibre copies it into the tile's texture at once, and never closes it.
      setTimeout(() => data.close(), 1000);

      return { data, headers: ancestor.headers };
    } finally {
      image.close();
    }
  }

  throw failure;
}

/**
 * Premium tile `coords` as its part of the free tile at `freeZoom`; for a map
 * shaded in the browser, of its elevation. A dropped tile stops waiting at once,
 * giving its request slot back; the free tile, shared, loads on.
 */
async function loadLockedTile(
  template: string,
  coords: { z: number; x: number; y: number },
  freeZoom: number,
  text: string | undefined,
  masked: boolean,
  shadingKey: string | null,
  options: FetchOptions,
): Promise<{ data: ImageBitmap; headers: Headers }> {
  const up = coords.z - freeZoom;

  const url = buildTileUrl(template, coords.x >> up, coords.y >> up, freeZoom);

  if (shadingKey) {
    const { loadBrowserShadingTile } = await import(
      '@features/parameterizedShading/renderer/browserShadingTiles.js'
    );

    return loadBrowserShadingTile(
      shadingKey,
      url,
      coords,
      options.signal,
      async (url) => {
        const { data, headers } = await abortable(
          fetchAncestor(url, options),
          options.signal,
        );

        // A copy, as decoding takes the buffer away.
        return { data: data.slice(0), headers };
      },
      { up, text: () => (tilted ? undefined : text) },
    );
  }

  const { data, headers } = await abortable(
    fetchAncestor(url, options),
    options.signal,
  );

  const image = await createImageBitmap(new Blob([data]));

  try {
    const parts = 2 ** up;

    const tile = lockedTile(
      image,
      { x: coords.x % parts, y: coords.y % parts, parts },
      tilted ? undefined : text,
      masked,
    );

    // As `enlargedAncestor`'s.
    setTimeout(() => tile.close(), 1000);

    return { data: tile, headers };
  } finally {
    image.close();
  }
}

addProtocol(TILE_PROTOCOL, answerTile);

// A tile holds one of these through its fetch and its decode, even from the
// cache: at the default 16, a dense screen's tiles come in waves.
setMaxParallelImageRequests(64);

// Answers `protocolTiles`' URLs: an empty tile where the coverage says to skip
// it, else the tile itself, its datasets noted for the credit.
async function answerTile(
  { url }: { url: string },
  abortController: AbortController,
) {
  const parsed = new URL(url.replace(`${TILE_PROTOCOL}://`, 'http://x/'));

  const [z = '', x = '', y = ''] = parsed.pathname.slice(1).split('/');

  const params = parsed.searchParams;

  const fill = (template: string) =>
    buildTileUrl(template, Number(x), Number(y), Number(z));

  const proxyType = params.get('p');

  const tag = params.get('k');

  const premiumZoom = params.has('pz') && Number(z) >= Number(params.get('pz'));

  const fetchOptions: FetchOptions = {
    signal: abortController.signal,
    authorization:
      premiumZoom && params.has('pk') && premiumToken
        ? `Bearer ${premiumToken}`
        : undefined,
    browsed: params.has('d'),
  };

  // A catalog WMS through the API where the page can't reach the service
  // itself, as `requestWms` decides it for the whole page.
  const fetchMaybeProxied = (target: string) =>
    requestWms(
      target,
      proxyType
        ? { type: proxyType, always: Boolean(params.get('pa')) }
        : undefined,
      // The token and the marker are the tile server's, not the proxy's.
      (url) =>
        fetchTile(
          url,
          url === target
            ? fetchOptions
            : { ...fetchOptions, authorization: undefined, browsed: false },
        ),
      params.has('pr')
        ? (type) =>
            `${process.env['API_URL']}/tile-proxy/${type}/${z}/${x}/${y}${
              params.has('ps') ? `?scale=${params.get('ps')}` : ''
            }`
        : undefined,
    );

  const coverageUrl = params.get('c');

  const cover = coverageUrl
    ? (await coverageOf(coverageUrl))(Number(z), Number(x), Number(y))
    : undefined;

  if (cover !== undefined && cover === params.get('s')) {
    return { data: EMPTY_TILE.slice(0) };
  }

  const shadingKey = params.get('sh');

  const coords = { z: Number(z), x: Number(x), y: Number(y) };

  const attribution = params.get('a');

  const key = `${attribution}/${z}/${x}/${y}`;

  let tile: { data: ArrayBuffer | ImageBitmap; headers: Headers };

  const locked =
    premiumZoom &&
    params.has('pl') &&
    (!isTeaserTile(coords.x, coords.y) || (tilted && params.has('pt')));

  const freeZoom = Number(params.get('pz')) - 1;

  try {
    if (locked) {
      tile = await loadLockedTile(
        params.get('t') ?? '',
        coords,
        freeZoom,
        params.get('pt') ?? undefined,
        params.has('pm'),
        shadingKey,
        fetchOptions,
      );
    } else {
      tile = shadingKey
        ? await (
            await import(
              '@features/parameterizedShading/renderer/browserShadingTiles.js'
            )
          ).loadBrowserShadingTile(
            shadingKey,
            fill(params.get('t') ?? ''),
            coords,
            abortController.signal,
            (url) => fetchTile(url, fetchOptions),
          )
        : await fetchMaybeProxied(fill(params.get('t') ?? '')).catch((err) =>
            params.has('o') && !isAbortError(err)
              ? enlargedAncestor(
                  params.get('t') ?? '',
                  coords,
                  Number(params.get('o')),
                  fetchOptions,
                  err,
                )
              : Promise.reject(err),
          );
    }
  } catch (err) {
    // Drawn as nothing, so crediting nothing; else the layer's credit would
    // stay unknown while in view.
    if (attribution && !isAbortError(err)) {
      noteTileKeyNoCodes(key);
    }

    if (tag && !isAbortError(err)) {
      noteTileOutcome(tag, false);
    }

    // Drawn as nothing: an edit must not shade an earlier load's elevation in.
    if (shadingKey && !isAbortError(err)) {
      noteBlankTile(shadingKey, coords);
    }

    const fallback = params.get('f');

    // The layer under it was skipped for this tile, so it has to come from
    // there, or a hole is left.
    if (fallback && cover === 'full' && !isAbortError(err)) {
      const deepest = Number(params.get('fz'));

      // The layer under's own host: the detail's token isn't its to send.
      // TODO a gated layer under a detail gets no token here.
      const options = { ...fetchOptions, authorization: undefined };

      if (locked) {
        const { data } = await loadLockedTile(
          fallback,
          coords,
          Math.min(freeZoom, deepest),
          params.get('pt') ?? undefined,
          false,
          null,
          options,
        );

        return { data };
      }

      if (coords.z <= deepest) {
        return { data: (await fetchTile(fill(fallback), options)).data };
      }
    }

    throw err;
  }

  if (attribution) {
    noteTileKeyCodes(key, tile.headers);
  }

  if (tag) {
    // A WMS may report its failure as XML or a page with a 200.
    noteTileOutcome(
      tag,
      !/^text\/|xml|json/i.test(tile.headers.get('Content-Type') ?? ''),
    );
  }

  return { data: tile.data };
}
