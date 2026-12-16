import {
  activeMapToolSelector,
  drawingLinePolys,
  mapModeSelector,
  pointerOwnedSelector,
  showGalleryPickerSelector,
} from '@app/store/selectors.js';
import { useBecomePremium } from '@features/premium/hooks/useBecomePremium.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { type TileCoverage, useTileCoverages } from '@shared/tileCoverage.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { LatLon } from '@shared/types/common.js';
import type { MapMouseEvent, Map as RawMap } from 'maplibre-gl';
import { useEffect, useMemo, useRef } from 'react';
import { useMapClick } from '../useMapClick.js';
import type { DrawnLayer } from './drawnLayers.js';
import { isTeaserTile } from './lockedTile.js';
import { isMapDragging } from './overlays/dragState.js';
import { hitsInteractiveOverlay } from './overlays/overlayInteraction.js';
import { drawnTileKeys } from './viewTiles.js';

const DOUBLE_CLICK_MS = 300;

/** Whether the tile holds the point, its rows counted from the north. */
function holds(z: number, x: number, y: number, { lat, lon }: LatLon) {
  const n = 2 ** z;

  const column = Math.floor(((lon + 180) / 360) * n);

  const rad = (lat * Math.PI) / 180;

  const row = Math.floor(((1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2) * n);

  return y === row && x === ((column % n) + n) % n;
}

/**
 * Whether a tile marked as premium's is drawn here, by each layer's drawn tiles
 * (`drawnTileKeys`), whose zooms differ on a tilted map.
 */
export function isPremiumTileAt(
  layers: DrawnLayer[],
  drawnKeys: (layerId: string) => string[] | undefined,
  coverages: ReadonlyMap<string, TileCoverage>,
  at: LatLon,
): boolean {
  return layers.some((layer) => {
    if (layer.kind !== 'raster' || !layer.locked || !layer.opacity) {
      return false;
    }

    const { fromZoom, coverageUrl } = layer.locked;

    const coverage = coverageUrl ? coverages.get(coverageUrl) : undefined;

    return drawnKeys(layer.id)?.some((key) => {
      const [z, x, y] = key.split('/').slice(-3).map(Number) as [
        number,
        number,
        number,
      ];

      return (
        z >= fromZoom &&
        !isTeaserTile(x, y) &&
        holds(z, x, y, at) &&
        coverage?.(z, x, y) !== 'none'
      );
    });
  });
}

/**
 * Loads the marked layers' premium tiles anew, as the map's tilt changes how
 * they are drawn; those out of view are dropped. It reaches MapLibre internals
 * (`style.tileManagers`), typed by its own declarations.
 */
export function refreshPremiumTiles(map: RawMap, layers: DrawnLayer[]): void {
  for (const layer of layers) {
    const manager = map.style?.tileManagers[layer.id];

    if (layer.kind !== 'raster' || !layer.locked || !manager) {
      continue;
    }

    const { fromZoom } = layer.locked;

    manager._outOfViewCache.reset();

    map.refreshTiles(
      layer.id,
      manager._inViewTiles
        .getAllTiles()
        .map((tile) => tile.tileID.canonical)
        .filter(({ z }) => z >= fromZoom),
    );
  }
}

/**
 * A click on a tile marked as premium's opens the purchase, the pointer saying
 * so; not on a tilted map, which has no marks, nor while a tool takes the map's clicks, nor a selection, which one ends.
 */
export function usePremiumTileClick(
  map: RawMap | undefined,
  layers: DrawnLayer[],
  flat: boolean,
): void {
  const becomePremium = useBecomePremium();

  const taken = useAppSelector(
    (state) =>
      activeMapToolSelector(state) !== null ||
      pointerOwnedSelector(state) ||
      mapModeSelector(state) ||
      drawingLinePolys(state) ||
      Boolean(state.main.selection) ||
      showGalleryPickerSelector(state),
  );

  const locked = useMemo(
    () => layers.filter((layer) => layer.kind === 'raster' && layer.locked),
    [layers],
  );

  const coverages = useTileCoverages(
    locked.flatMap((layer) =>
      layer.kind === 'raster' && layer.locked?.coverageUrl
        ? [layer.locked.coverageUrl]
        : [],
    ),
  );

  const enabled =
    flat &&
    map !== undefined &&
    becomePremium !== undefined &&
    !taken &&
    locked.length > 0;

  const isLockedAt = (at: LatLon) =>
    map !== undefined &&
    isPremiumTileAt(locked, (id) => drawnTileKeys(map, id, ''), coverages, at);

  const isLockedAtRef = useRef(isLockedAt);

  useEffect(() => {
    isLockedAtRef.current = isLockedAt;
  });

  const timer = useRef<number>(undefined);

  // The first click of a double one zooms, so the purchase waits for a second.
  useMapClick(({ at }) => {
    const second = timer.current !== undefined;

    window.clearTimeout(timer.current);

    timer.current = undefined;

    if (second || !isLockedAt(at)) {
      return;
    }

    timer.current = window.setTimeout(() => {
      timer.current = undefined;

      // A double tap may come as one click and a zoom.
      if (!map?.isMoving()) {
        trackMatomo(['trackEvent', 'Premium', 'open', 'tile']);

        becomePremium?.();
      }
    }, DOUBLE_CLICK_MS);
  }, enabled);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);

      timer.current = undefined;
    },
    [],
  );

  useEffect(() => {
    if (!enabled || !map) {
      return;
    }

    let over = false;

    const onMove = (e: MapMouseEvent) => {
      const now =
        !isMapDragging() &&
        isLockedAtRef.current({ lat: e.lngLat.lat, lon: e.lngLat.lng });

      // A feature over the tile sets the cursor itself.
      if ((now || over) && !hitsInteractiveOverlay(map, e.point)) {
        map.getCanvas().style.cursor = now ? 'pointer' : '';
      }

      over = now;
    };

    map.on('mousemove', onMove);

    return () => {
      map.off('mousemove', onMove);

      if (over) {
        map.getCanvas().style.cursor = '';
      }
    };
  }, [enabled, map]);
}
