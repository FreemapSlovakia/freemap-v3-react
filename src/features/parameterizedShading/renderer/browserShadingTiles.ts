import { abortable } from '@shared/abortable.js';
import type { ElevationTile } from '@shared/elevationTile.js';
import { TERRAIN_TILES_URL } from '@shared/mapDefinitions.js';
import { createWorkerPool, type WorkerPool } from '@shared/workerPool.js';
import { elevationBorder } from '../model/Shading.js';
import { renderShadingTile, type TileCoords } from './shadingRenderer.js';
import {
  browserShadingOf,
  currentBrowserShading,
  noteDrawnTile,
} from './shadingStore.js';

let pool: WorkerPool | undefined;

function decode(bytes: Uint8Array) {
  pool ??= createWorkerPool(
    () => new Worker(new URL('./elevationWorker.js', import.meta.url)),
  );

  return pool.addJob<ElevationTile>(() => [bytes, [bytes.buffer]]);
}

type Fetched = { data: ArrayBuffer; headers: Headers };

async function load(
  url: string,
  fetchElevation: (url: string) => Promise<Fetched>,
): Promise<{ tile: ElevationTile; headers: Headers }> {
  // TODO: a 404 draws nothing, not the background; the service answers the sea
  // and beyond its coverage with a no-data tile, so none comes now.
  const { data, headers } = await fetchElevation(url);

  return { tile: await decode(new Uint8Array(data)), headers };
}

/**
 * Tile `coords` of elevation `url` shaded by the shading under `key`, and the
 * headers it came with. `fetchElevation` fetches as the tile protocol does,
 * with the request's own signal.
 */
export async function renderBrowserShadingTile(
  key: string,
  url: string,
  coords: TileCoords,
  signal: AbortSignal,
  fetchElevation: (url: string) => Promise<Fetched>,
): Promise<{ data: ImageBitmap; headers: Headers }> {
  // MapLibre frees a request's slot only once its promise settles, so this
  // wait, which never settles for a layer gone before its shading was set,
  // must end with the request.
  let shading = await abortable(browserShadingOf(key), signal);

  for (;;) {
    const border = elevationBorder(shading, coords.z, coords.y);

    // Only the terrain service widens its tiles.
    const target =
      border > 2 && url.startsWith(`${TERRAIN_TILES_URL}/`)
        ? `${url}${url.includes('?') ? '&' : '?'}buffer=${border}`
        : url;

    const { tile, headers } = await load(target, fetchElevation);

    // The worker decodes past an abort; a dropped tile must not be recorded
    // over a newer one.
    signal.throwIfAborted();

    // As edited meanwhile, unless that reads past the border fetched.
    const edited = currentBrowserShading(key) ?? shading;

    if (elevationBorder(edited, coords.z, coords.y) > border) {
      shading = edited;

      continue;
    }

    const data = renderShadingTile(tile, coords, edited, 256);

    // For the map to shade it again in place as edited.
    noteDrawnTile(key, coords, { tile, shading: edited });

    return { data, headers };
  }
}
