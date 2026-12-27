import { isNamedMapDef } from '@shared/mapDefinitions.js';
import { mapIndexById } from '@shared/mapLibrary/mapIndex.js';
import { FEATURE_TECHNOLOGIES } from './layerKind.js';
import { presetIdOf } from './mapPreset.js';
import type { MapState } from './reducer.js';

// Drawn crisp at any zoom; everything else is pixels, scaled between steps.
const VECTOR_TECHNOLOGIES = new Set([
  'maplibre',
  'color',
  ...FEATURE_TECHNOLOGIES,
]);

type DrawnState = Pick<
  MapState,
  'layers' | 'presets' | 'linkPresets' | 'customLayers' | 'cachedMaps'
>;

function technologyOf(map: DrawnState, type: string, depth = 0): string {
  const custom = map.customLayers.find((def) => def.type === type);

  if (custom) {
    // A named map draws its source; the depth guards a loop of them.
    return isNamedMapDef(custom)
      ? depth < 5
        ? technologyOf(map, custom.source, depth + 1)
        : 'tile'
      : custom.technology;
  }

  // An offline map, or one not known here, is taken for tiles.
  return mapIndexById[type]?.technology ?? 'tile';
}

/** Whether any map drawn, on its own or in a preset, is raster. */
export function drawsRaster(map: DrawnState): boolean {
  const presets = [...map.presets, ...map.linkPresets];

  return map.layers.some((item) => {
    const id = presetIdOf(item);

    const types =
      id === undefined
        ? [item]
        : (presets.find((p) => p.id === id)?.layers.map((l) => l.type) ?? []);

    return types.some(
      (type) => !VECTOR_TECHNOLOGIES.has(technologyOf(map, type)),
    );
  });
}

/** From this zoom on the globe is drawn flat, fading to it over one level. */
export const GLOBE_FLAT_ZOOM = 11;

/**
 * The step a zoom gesture settles on: the preference while a raster map is
 * drawn, unless resampled anyway, as tilted.
 */
export function gestureZoomSnap(
  map: DrawnState & Pick<MapState, 'zoomSnap' | 'pitch'>,
): number {
  return map.pitch > 0 || !drawsRaster(map) ? 0 : map.zoomSnap;
}

/**
 * The step any zoom must be on at `zoom`: a gesture's, but none on the globe,
 * where a pan to another latitude changes the zoom too. Where a zoom crosses
 * `GLOBE_FLAT_ZOOM`, ask with the zoom it ends at; just short of it counts, as
 * a zoom around a point ends a bit off.
 */
export function effectiveZoomSnap(
  map: DrawnState & Pick<MapState, 'zoomSnap' | 'pitch' | 'globe' | 'zoom'>,
): number {
  return map.globe && map.zoom < GLOBE_FLAT_ZOOM - 0.05
    ? 0
    : gestureZoomSnap(map);
}
