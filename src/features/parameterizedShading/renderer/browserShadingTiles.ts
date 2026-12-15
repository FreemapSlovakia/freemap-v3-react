import { abortable } from '@shared/abortable.js';
import type { ElevationTile } from '@shared/elevationTile.js';
import { TERRAIN_TILES_URL } from '@shared/mapDefinitions.js';
import { createWorkerPool, type WorkerPool } from '@shared/workerPool.js';
import { elevationBorder } from '../model/Shading.js';
import type { TileCoords } from './shadingRenderer.js';
import { browserShadingOf, noteDrawnTile } from './shadingStore.js';

let pool: WorkerPool | undefined;

function decode(bytes: Uint8Array) {
  pool ??= createWorkerPool(
    () => new Worker(new URL('./elevationWorker.js', import.meta.url)),
  );

  return pool.addJob<ElevationTile>(() => [bytes, [bytes.buffer]]);
}

// The texture the map shades into; MapLibre only reads it, so one serves all.
let blank: Promise<ImageBitmap> | undefined;

type Fetched = { data: ArrayBuffer; headers: Headers };

/**
 * Loads tile `coords` of elevation `url` for the shading under `key` and
 * answers a blank tile, which the map's `ShadingLayer` shades before it shows.
 * `fetchElevation` fetches as the tile protocol does, with the request's signal.
 */
export async function loadBrowserShadingTile(
  key: string,
  url: string,
  coords: TileCoords,
  signal: AbortSignal,
  fetchElevation: (url: string) => Promise<Fetched>,
): Promise<{ data: ImageBitmap; headers: Headers }> {
  // MapLibre frees a request's slot only once its promise settles, so this
  // wait, which never settles for a layer gone before its shading was set,
  // must end with the request.
  const shading = await abortable(browserShadingOf(key), signal);

  const border = elevationBorder(shading, coords.z, coords.y);

  // Only the terrain service widens its tiles.
  const target =
    border > 2 && url.startsWith(`${TERRAIN_TILES_URL}/`)
      ? `${url}${url.includes('?') ? '&' : '?'}buffer=${border}`
      : url;

  // TODO: a 404 draws nothing, not the background; the service answers the sea
  // and beyond its coverage with a no-data tile, so none comes now.
  const { data, headers } = await fetchElevation(target);

  const tile = await decode(new Uint8Array(data));

  // The worker decodes past an abort; a dropped tile must not be recorded
  // over a newer one.
  signal.throwIfAborted();

  noteDrawnTile(key, coords, { tile, border });

  blank ??= createImageBitmap(new ImageData(256, 256)).catch((err) => {
    // Tried again by the next tile.
    blank = undefined;

    throw err;
  });

  return { data: await blank, headers };
}
