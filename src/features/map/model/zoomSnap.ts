import { isNamedMapDef } from '@shared/mapDefinitions.js';
import { mapIndexById } from '@shared/mapLibrary/mapIndex.js';
import { mapEngine } from '../mapEngine.js';
import { presetIdOf } from './mapPreset.js';
import type { MapState } from './reducer.js';

// Drawn crisp at any zoom; everything else is pixels, scaled between steps.
const VECTOR_TECHNOLOGIES = new Set([
  'maplibre',
  'color',
  'events',
  'wikipedia',
  'osmNotes',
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

/**
 * The zoom step in force: the preference while a raster map is drawn, which
 * looks right only at its steps; none in MapLibre over vector maps alone,
 * which draw crisp at any zoom, nor in 3D or with the globe on, where a raster
 * is resampled anyway (the globe at every zoom: a step that changed where it
 * turns flat would flip mid-gesture). Leaflet always steps, its vector maps
 * being MapLibre maps inside it.
 */
export function effectiveZoomSnap(
  map: DrawnState & Pick<MapState, 'zoomSnap' | 'terrain3d' | 'globe'>,
): number {
  return mapEngine === 'maplibre' &&
    (map.terrain3d || map.globe || !drawsRaster(map))
    ? 0
    : map.zoomSnap;
}
