import type { Map as RawMap } from 'maplibre-gl';
import type { Bbox, Point } from '../mapController.js';

export type TileCoords = { z: number; x: number; y: number };

// Past this many, the view is too wide to name tile by tile; its credit is
// then unknown, as for a tile that hasn't reported.
const MAX_TILES = 1024;

/**
 * The `<type>/<z>/<x>/<y>` keys of the tiles a raster layer draws over
 * `bounds`, at the tile zoom MapLibre picks for its `tileSize` at `zoom`
 * (MapLibre's), or `null` past `MAX_TILES`. Rows count from the north.
 */
export function tileKeysInView(
  type: string,
  bounds: Bbox,
  zoom: number,
  tileSize: number,
  maxzoom: number,
  /** Whether a tile's bbox reaches the screen, where `bounds` take in more (turned, tilted). */
  reaches?: (tile: Bbox) => boolean,
): string[] | null {
  const z = Math.max(
    0,
    Math.min(maxzoom, Math.round(zoom + Math.log2(512 / tileSize))),
  );

  const n = 2 ** z;

  const column = (lon: number) => Math.floor(((lon + 180) / 360) * n);

  const row = (lat: number) => {
    const rad = (Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI) / 180;

    return Math.floor(
      ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n,
    );
  };

  const [west, south, east, north] = bounds;

  const x0 = column(west);

  // A view wider than the world takes every column once.
  const x1 = Math.min(column(east), x0 + n - 1);

  const y0 = Math.max(0, row(north));

  const y1 = Math.min(n - 1, row(south));

  if ((x1 - x0 + 1) * (y1 - y0 + 1) > MAX_TILES) {
    return null;
  }

  const lonOf = (col: number) => (col / n) * 360 - 180;

  const latOf = (r: number) =>
    (Math.atan(Math.sinh(Math.PI * (1 - (2 * r) / n))) * 180) / Math.PI;

  const keys: string[] = [];

  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      if (
        reaches &&
        !reaches([lonOf(x), latOf(y + 1), lonOf(x + 1), latOf(y)])
      ) {
        continue;
      }

      // Past the antimeridian, the column wraps.
      keys.push(`${type}/${z}/${((x % n) + n) % n}/${y}`);
    }
  }

  return keys;
}

/**
 * The tiles MapLibre draws of `sourceId` now, each at the zoom it picked for it
 * (a tilted view's far tiles coarser), all of them loaded, one in each copy of
 * the world; undefined where it draws none yet. Read off MapLibre internals
 * (`style.tileManagers`), typed by its own declarations.
 */
export function drawnTiles(
  map: RawMap,
  sourceId: string,
): TileCoords[] | undefined {
  const coords =
    map.style?.tileManagers[sourceId]?.getVisibleCoordinates() ?? [];

  return coords.length ? coords.map(({ canonical }) => canonical) : undefined;
}

/**
 * The `<type>/<z>/<x>/<y>` keys of `drawnTiles`.
 * TODO tiles still loading are left out, so until they load the credit names
 * the loaded part of the view only, rather than being unknown.
 */
export function drawnTileKeys(
  map: RawMap,
  sourceId: string,
  type: string,
): string[] | undefined {
  const tiles = drawnTiles(map, sourceId);

  return (
    tiles && [...new Set(tiles.map(({ z, x, y }) => `${type}/${z}/${x}/${y}`))]
  );
}

/** Whether two convex polygons overlap, by the separating axis theorem. */
export function polygonsOverlap(a: Point[], b: Point[]): boolean {
  for (const polygon of [a, b]) {
    for (let i = 0; i < polygon.length; i++) {
      const p = polygon[i]!;

      const q = polygon[(i + 1) % polygon.length]!;

      // The edge's normal, the axis both are projected onto.
      const nx = q.y - p.y;

      const ny = p.x - q.x;

      const span = (points: Point[]) => {
        const dots = points.map((pt) => pt.x * nx + pt.y * ny);

        return [Math.min(...dots), Math.max(...dots)] as const;
      };

      const [aMin, aMax] = span(a);

      const [bMin, bMax] = span(b);

      if (aMax < bMin || bMax < aMin) {
        return false;
      }
    }
  }

  return true;
}
