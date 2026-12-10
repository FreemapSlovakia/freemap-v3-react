import { isAbortError } from '@shared/isAbortError.js';
import {
  coverageFailing,
  loadTileCoverage,
  unknownCoverage,
} from '@shared/tileCoverage.js';
import { addProtocol } from 'maplibre-gl';
import { COVERAGE_PROTOCOL } from './coverageTiles.js';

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

async function fetchTile(url: string, signal: AbortSignal) {
  const res = await fetch(url, { signal });

  if (!res.ok) {
    throw new Error(`tile ${res.status}`);
  }

  return res.arrayBuffer();
}

// Answers `coverageTiles`' URLs: an empty tile where the coverage says to skip
// it, else the tile itself.
addProtocol(COVERAGE_PROTOCOL, async ({ url }, abortController) => {
  const parsed = new URL(url.replace(`${COVERAGE_PROTOCOL}://`, 'http://x/'));

  const [skip, z = '', x = '', y = ''] = parsed.pathname.slice(1).split('/');

  const params = parsed.searchParams;

  const fill = (template: string) =>
    template.replaceAll('{z}', z).replaceAll('{x}', x).replaceAll('{y}', y);

  const cover = (await coverageOf(params.get('c') ?? ''))(
    Number(z),
    Number(x),
    Number(y),
  );

  if (cover === skip) {
    return { data: EMPTY_TILE.slice(0) };
  }

  try {
    return {
      data: await fetchTile(
        fill(params.get('t') ?? ''),
        abortController.signal,
      ),
    };
  } catch (err) {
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
        data: await fetchTile(fill(fallback), abortController.signal),
      };
    }

    throw err;
  }
});
