import type { ElevationTile } from '@shared/elevationTile.js';
import { lruSet } from '@shared/lru.js';
import type { Shading } from '../model/Shading.js';
import type { TileCoords } from './shadingRenderer.js';

/**
 * Each in-browser shading map's current shading, by its layer key: the map
 * shades with it, the tile protocol sizes the elevation border by it.
 */
const shadings = new Map<string, Shading>();

const waiting = new Map<string, PromiseWithResolvers<Shading>>();

/** Whether it replaced another shading, the tiles drawn then due a refresh. */
export function setBrowserShading(key: string, shading: Shading): boolean {
  const previous = shadings.get(key);

  if (previous === shading) {
    return false;
  }

  shadings.set(key, shading);

  waiting.get(key)?.resolve(shading);

  waiting.delete(key);

  return previous !== undefined;
}

export function currentBrowserShading(key: string): Shading | undefined {
  return shadings.get(key);
}

/**
 * A tile's elevation as loaded, and the border it was fetched with; `text`,
 * with its haze, is drawn over the shaded tile (`lockedMarks`).
 */
export type ElevationEntry = {
  tile: ElevationTile;
  border: number;
  text?: string | undefined;
};

/** A tile's elevation, or none for one answered otherwise (a failure). */
export type DrawnTile = ElevationEntry | { tile: null };

// The decoded elevation kept, by bytes, as a tile takes ~0.27 MB with the usual
// 2 px border and ~0.6 MB with the widest: some 350 tiles, beyond what a tilted
// view shows, while a tab's memory stays well clear of being killed.
const DRAWN_BYTES = 96 * 2 ** 20;

const drawn = new Map<string, DrawnTile>();

// Noted but not yet read by the map: never evicted, or a tile would show blank
// and load again.
const unread = new Set<string>();

let drawnBytes = 0;

const bytesOf = (entry: DrawnTile | undefined) =>
  entry?.tile?.heights.byteLength ?? 0;

const drawnKey = (key: string, z: number, x: number, y: number) =>
  `${key}/${z}/${x}/${y}`;

export function noteDrawnTile(
  key: string,
  { z, x, y }: TileCoords,
  entry: DrawnTile,
): void {
  const id = drawnKey(key, z, x, y);

  drawnBytes += bytesOf(entry) - bytesOf(drawn.get(id));

  lruSet(drawn, id, entry);

  unread.add(id);

  for (const [old, oldEntry] of drawn) {
    if (drawnBytes <= DRAWN_BYTES) {
      break;
    }

    if (unread.has(old)) {
      continue;
    }

    drawn.delete(old);

    drawnBytes -= bytesOf(oldEntry);
  }
}

/** A tile answered without elevation: nothing for the map to shade. */
export function noteBlankTile(key: string, coords: TileCoords): void {
  noteDrawnTile(key, coords, { tile: null });
}

/**
 * A tile's record, kept as most recently used: the map reads every tile in
 * view each frame, so the evicted are those out of it.
 */
export function drawnTile(
  key: string,
  { z, x, y }: TileCoords,
): DrawnTile | undefined {
  const id = drawnKey(key, z, x, y);

  const entry = drawn.get(id);

  if (entry) {
    lruSet(drawn, id, entry);

    unread.delete(id);
  }

  return entry;
}

/** A shading map gone from the map: its tiles' elevation freed. */
export function forgetBrowserShading(key: string): void {
  shadings.delete(key);

  for (const [id, entry] of drawn) {
    if (id.startsWith(`${key}/`)) {
      drawn.delete(id);

      unread.delete(id);

      drawnBytes -= bytesOf(entry);
    }
  }
}

/** A tile may be asked for before the map has set its layer's shading. */
export function browserShadingOf(key: string): Promise<Shading> {
  const shading = shadings.get(key);

  if (shading) {
    return Promise.resolve(shading);
  }

  let pending = waiting.get(key);

  if (!pending) {
    pending = Promise.withResolvers<Shading>();

    waiting.set(key, pending);
  }

  return pending.promise;
}
