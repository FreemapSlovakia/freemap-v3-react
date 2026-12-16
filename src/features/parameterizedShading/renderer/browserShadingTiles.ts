import { abortable } from '@shared/abortable.js';
import type { ElevationTile } from '@shared/elevationTile.js';
import { TERRAIN_TILES_URL } from '@shared/mapDefinitions.js';
import { createWorkerPool, type WorkerPool } from '@shared/workerPool.js';
import { elevationBorder, roundBorder } from '../model/Shading.js';
import type { ElevationJob } from './elevationWorker.js';
import type { TileCoords } from './shadingRenderer.js';
import { browserShadingOf, noteDrawnTile } from './shadingStore.js';

let pool: WorkerPool | undefined;

function decode(job: ElevationJob) {
  pool ??= createWorkerPool(
    () => new Worker(new URL('./elevationWorker.js', import.meta.url)),
  );

  return pool.addJob<ElevationTile>(() => [job, [job.bytes.buffer]]);
}

// The texture the map shades into; MapLibre only reads it, so one serves all.
let blank: Promise<ImageBitmap> | undefined;

type Fetched = { data: ArrayBuffer; headers: Headers };

/**
 * Loads tile `coords` of elevation `url` for the shading under `key` and
 * answers a blank tile, which the map's `ShadingLayer` shades before it shows.
 * `fetchElevation` fetches as the tile protocol does, with the request's signal.
 * With `enlarge`, `url` is the tile `up` zooms over `coords`, whose part is
 * enlarged and, shaded, marked with `text` (`lockedMarks`).
 */
export async function loadBrowserShadingTile(
  key: string,
  url: string,
  coords: TileCoords,
  signal: AbortSignal,
  fetchElevation: (url: string) => Promise<Fetched>,
  enlarge?: { up: number; text: () => string | undefined },
): Promise<{ data: ImageBitmap; headers: Headers }> {
  // MapLibre frees a request's slot only once its promise settles, so this
  // wait, which never settles for a layer gone before its shading was set,
  // must end with the request.
  const shading = await abortable(browserShadingOf(key), signal);

  const border = elevationBorder(shading, coords.z, coords.y);

  const parts = 2 ** (enlarge?.up ?? 0);

  // Two cells more than the part's border covers, which enlarging blends.
  const buffer = enlarge ? roundBorder(border / parts + 2) : border;

  // Only the terrain service widens its tiles.
  const target =
    buffer > 2 && url.startsWith(`${TERRAIN_TILES_URL}/`)
      ? `${url}${url.includes('?') ? '&' : '?'}buffer=${buffer}`
      : url;

  // TODO: a 404 draws nothing, not the background; the service answers the sea
  // and beyond its coverage with a no-data tile, so none comes now.
  const { data, headers } = await fetchElevation(target);

  const tile = await decode({
    bytes: new Uint8Array(data),
    ...(enlarge && {
      part: { x: coords.x % parts, y: coords.y % parts, parts, border },
    }),
  });

  // The worker decodes past an abort; a dropped tile must not be recorded
  // over a newer one.
  signal.throwIfAborted();

  noteDrawnTile(key, coords, { tile, border, text: enlarge?.text() });

  blank ??= createImageBitmap(new ImageData(256, 256)).catch((err) => {
    // Tried again by the next tile.
    blank = undefined;

    throw err;
  });

  return { data: await blank, headers };
}
