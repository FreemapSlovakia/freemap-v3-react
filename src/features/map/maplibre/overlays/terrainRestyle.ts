import { useMap } from '@vis.gl/react-maplibre';
import type { Map as RawMap, StyleSpecification } from 'maplibre-gl';
import { useEffect } from 'react';

const RESTYLE_ID = '__fm_restyle';

// MapLibre's default paint transition, and a frame to spare.
const EASED = 350;

/** Runs `redraw` now and once the paint has eased; returns the undo. */
function nowAndEased(redraw: () => void): () => void {
  redraw();

  const timer = window.setTimeout(redraw, EASED);

  return () => {
    window.clearTimeout(timer);
  };
}

let restyles = 0;

/**
 * Redraws a source's lines and areas draped over terrain when their style
 * changes: MapLibre redraws those textures on a change of the source's data or
 * feature state alone, not of a layer's paint, so a dummy feature state is
 * touched — again once the paint has eased to its new value, the first redraw
 * catching its start. `styleKey` is anything that changes with the style.
 *
 * TODO: drop once https://github.com/maplibre/maplibre-gl-js/issues/3001 is fixed.
 */
export function useTerrainRestyle(source: string, styleKey: string): void {
  const map = useMap().current?.getMap();

  useEffect(() => {
    if (!map) {
      return;
    }

    const restyle = () => {
      if (map.getTerrain() && map.getSource(source)) {
        map.setFeatureState(
          { source, id: RESTYLE_ID },
          { restyle: ++restyles },
        );
      }
    };

    return nowAndEased(restyle);
  }, [map, source, styleKey]);
}

/**
 * The same for the map layers: raster sources take no feature state, so the
 * draped textures are dropped instead.
 */
export function useTerrainRedrape(
  map: RawMap | undefined,
  style: StyleSpecification,
): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs as the style changes
  useEffect(() => {
    if (!map) {
      return;
    }

    const redrape = () => {
      if (map.terrain) {
        map.terrain.tileManager.releaseAllRTT();

        map.triggerRepaint();
      }
    };

    return nowAndEased(redrape);
  }, [map, style]);
}
