import { fetchOrNetworkError } from '@app/httpRequest.js';
import { isAbortError } from '@shared/isAbortError.js';
import {
  noteTileKeyCodes,
  noteTileKeyNoCodes,
} from '@shared/tileAttribution.js';
import {
  coverageFailing,
  loadTileCoverage,
  unknownCoverage,
} from '@shared/tileCoverage.js';
import { tileBbox } from '@shared/tileUrl.js';
import { requestWms } from '@shared/wms.js';
import { addProtocol } from 'maplibre-gl';
import { premiumPlaceholder } from './premiumPlaceholder.js';
import { TILE_PROTOCOL } from './protocolTiles.js';
import { noteTileOutcome } from './tileOutcomes.js';

// A transparent 1×1 PNG, what a skipped tile is drawn as.
const EMPTY_TILE = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  ),
  (c) => c.charCodeAt(0),
).buffer;

// How often a coverage that failed is asked for again, as `CoveragePane` does;
// meanwhile tiles don't wait for it, and both layers are fetched.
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

type FetchOptions = {
  signal: AbortSignal;
  referrerPolicy?: ReferrerPolicy | undefined;
  authorization?: string | undefined;
};

async function fetchTile(
  url: string,
  { signal, referrerPolicy, authorization }: FetchOptions,
) {
  // A transport failure as `NetworkError`, which `requestWms` tells apart.
  const res = await fetchOrNetworkError(
    new Request(url, {
      signal,
      ...(referrerPolicy && { referrerPolicy }),
      ...(authorization && { headers: { Authorization: authorization } }),
    }),
  );

  if (!res.ok) {
    throw new Error(`tile ${res.status}`);
  }

  return { data: await res.arrayBuffer(), headers: res.headers };
}

// Answers `protocolTiles`' URLs: an empty tile where the coverage says to skip
// it, else the tile itself, its datasets noted for the credit.
addProtocol(TILE_PROTOCOL, async ({ url }, abortController) => {
  const parsed = new URL(url.replace(`${TILE_PROTOCOL}://`, 'http://x/'));

  const [z = '', x = '', y = ''] = parsed.pathname.slice(1).split('/');

  const params = parsed.searchParams;

  const fill = (template: string) =>
    template
      .replaceAll('{z}', z)
      .replaceAll('{x}', x)
      .replaceAll('{y}', y)
      .replaceAll('{-y}', () => String(2 ** Number(z) - 1 - Number(y)))
      .replaceAll('{bbox-epsg-3857}', () =>
        tileBbox({ x: Number(x), y: Number(y), z: Number(z) }),
      );

  const proxyType = params.get('p');

  const referrerPolicy = (params.get('r') ?? undefined) as
    | ReferrerPolicy
    | undefined;

  const tag = params.get('k');

  const premiumZoom = params.has('pz') && Number(z) >= Number(params.get('pz'));

  const placeholderText = params.get('pt');

  const fetchOptions: FetchOptions = {
    signal: abortController.signal,
    referrerPolicy,
    authorization:
      premiumZoom && params.has('pk') && premiumToken
        ? `Bearer ${premiumToken}`
        : undefined,
  };

  // A catalog WMS through the API where the page can't reach the service
  // itself, as `requestWms` decides it for the whole page.
  const fetchMaybeProxied = (target: string) =>
    requestWms(
      target,
      proxyType
        ? { type: proxyType, always: Boolean(params.get('pa')) }
        : undefined,
      // The token is the tile server's, not the proxy's.
      (url) =>
        fetchTile(
          url,
          url === target
            ? fetchOptions
            : { ...fetchOptions, authorization: undefined },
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

  // The server passes the web app this quarter without a token.
  if (
    premiumZoom &&
    placeholderText !== null &&
    (Number(x) + Number(y) * 2) % 4
  ) {
    return {
      data: await premiumPlaceholder(placeholderText, params.has('pd')),
    };
  }

  const attribution = params.get('a');

  const key = `${attribution}/${z}/${x}/${y}`;

  let tile: Awaited<ReturnType<typeof fetchTile>>;

  try {
    tile = await fetchMaybeProxied(fill(params.get('t') ?? ''));
  } catch (err) {
    // Drawn as nothing, so crediting nothing, as Leaflet leaves an errored
    // tile out; else the layer's credit would stay unknown while in view.
    if (attribution && !isAbortError(err)) {
      noteTileKeyNoCodes(key);
    }

    if (tag && !isAbortError(err)) {
      noteTileOutcome(tag, false);
    }

    const fallback = params.get('f');

    // The layer under it was skipped for this tile, so it has to come from
    // there, or a hole is left; as Leaflet's `fallbackUrl`.
    if (
      fallback &&
      cover === 'full' &&
      Number(z) <= Number(params.get('fz')) &&
      !isAbortError(err)
    ) {
      return {
        // The layer under's own host: the detail's token isn't its to send.
        // TODO a gated layer under a detail gets no token here.
        data: (
          await fetchTile(fill(fallback), {
            ...fetchOptions,
            authorization: undefined,
          })
        ).data,
      };
    }

    throw err;
  }

  if (attribution) {
    noteTileKeyCodes(key, tile.headers);
  }

  if (tag) {
    noteTileOutcome(tag, true);
  }

  return { data: tile.data };
});
