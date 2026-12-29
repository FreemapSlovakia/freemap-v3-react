import type { RootState } from '@app/store/store.js';
import { setViewTiles } from '@shared/tileAttribution.js';
import type { MapSourceDataEvent, Map as RawMap } from 'maplibre-gl';
import { useCallback, useEffect, useRef } from 'react';
import { useStore } from 'react-redux';
import type { Bbox } from '../mapController.js';
import type { DrawnLayer, RasterLayerSpec } from './drawnLayers.js';
import { viewBounds } from './maplibreController.js';
import { drawnTileKeys, polygonsOverlap, tileKeysInView } from './viewTiles.js';
import { offsetNow, toStoreZoom } from './zoom.js';

/**
 * Names the tiles on screen of each layer that credits by its tiles, for the
 * credit to read their datasets off (`tileAttribution.ts`). Returns the update
 * to run as a move ends.
 */
export function useTileCredits(
  loadedMap: RawMap | undefined,
  layers: DrawnLayer[],
): (map: RawMap) => void {
  const store = useStore<RootState>();

  // The layers whose tiles name their datasets, and the types credited last.
  const creditedLayersRef = useRef<RasterLayerSpec[]>([]);

  const creditedTypesRef = useRef(new Set<string>());

  const updateCredits = useCallback(
    (map: RawMap) => {
      const bounds = viewBounds(map);

      // The map's own: the store's may be ahead of it.
      const storeZoom = toStoreZoom(map.getZoom(), offsetNow(store));

      // Turned or tilted, the bounds take in tiles off screen, which MapLibre
      // never loads and which would leave the credit unknown.
      const container = map.getContainer();

      const screen = [
        { x: 0, y: 0 },
        { x: container.clientWidth, y: 0 },
        { x: container.clientWidth, y: container.clientHeight },
        { x: 0, y: container.clientHeight },
      ];

      // So is the globe's face, which no mercator rectangle is. Corners behind
      // it project onto the screen too, which may credit a hidden tile but
      // never misses a drawn one.
      const reaches =
        map.getBearing() || map.getPitch() || store.getState().map.globe
          ? ([west, south, east, north]: Bbox) =>
              polygonsOverlap(
                screen,
                [
                  [west, north],
                  [east, north],
                  [east, south],
                  [west, south],
                ].map(([lon, lat]) => map.project([lon!, lat!])),
              )
          : undefined;

      const types = new Set<string>();

      for (const layer of creditedLayersRef.current) {
        const type = layer.attribution;

        if (!type) {
          continue;
        }

        const drawn = drawnTileKeys(map, layer.id, type);

        // Below its min zoom, drawn only just under it on the globe.
        if (
          !drawn &&
          layer.minZoom !== undefined &&
          storeZoom < layer.minZoom
        ) {
          continue;
        }

        types.add(type);

        // The tiles drawn, as MapLibre picked them; computed at one zoom only
        // before it draws any, which a tilted view's coarser far tiles miss.
        setViewTiles(
          type,
          drawn ??
            tileKeysInView(
              type,
              bounds,
              map.getZoom(),
              layer.tileSize,
              layer.maxzoom,
              reaches,
            ),
        );
      }

      for (const type of creditedTypesRef.current) {
        if (!types.has(type)) {
          setViewTiles(type, undefined);
        }
      }

      creditedTypesRef.current = types;
    },
    [store],
  );

  useEffect(() => {
    creditedLayersRef.current = layers.filter(
      (layer): layer is RasterLayerSpec =>
        layer.kind === 'raster' && layer.attribution !== undefined,
    );

    if (loadedMap) {
      updateCredits(loadedMap);
    }
  }, [layers, loadedMap, updateCredits]);

  // The drawn tiles change as a credited layer's tiles load, not only at
  // `moveend`; and `idle` never comes while something animates (the radar).
  useEffect(() => {
    if (!loadedMap) {
      return;
    }

    let frame: number | undefined;

    const update = () => {
      // Not `??=`, which the React Compiler skips the whole hook for.
      if (frame === undefined) {
        frame = requestAnimationFrame(() => {
          frame = undefined;

          updateCredits(loadedMap);
        });
      }
    };

    const handleSourceData = (e: MapSourceDataEvent) => {
      if (
        e.tile &&
        creditedLayersRef.current.some((layer) => layer.id === e.sourceId)
      ) {
        update();
      }
    };

    loadedMap.on('sourcedata', handleSourceData);

    loadedMap.on('idle', update);

    return () => {
      loadedMap.off('sourcedata', handleSourceData);

      loadedMap.off('idle', update);

      if (frame !== undefined) {
        cancelAnimationFrame(frame);
      }
    };
  }, [loadedMap, updateCredits]);

  // Gone with the map.
  useEffect(
    () => () => {
      for (const type of creditedTypesRef.current) {
        setViewTiles(type, undefined);
      }

      creditedTypesRef.current = new Set();
    },
    [],
  );

  return updateCredits;
}
