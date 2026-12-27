import type { Map as MaplibreMap } from 'maplibre-gl';

/** How far, as an angle on the sphere, a place may be off the face it projects onto. */
const FAR_SIDE_DEG = 5;

/**
 * Whether `[lon, lat]` is on the face of the globe turned to the camera, or
 * not drawn as a globe at all. A place behind the globe projects onto the
 * screen too, where the ground in front is far from it.
 */
export function onFrontOfGlobe(
  map: MaplibreMap,
  [lon, lat]: [number, number],
): boolean {
  // An expression over the zoom while the globe is on; see `buildMapStyle`.
  if ((map.getProjection()?.type ?? 'mercator') === 'mercator') {
    return true;
  }

  const front = map.unproject(map.project([lon, lat]));

  const rad = Math.PI / 180;

  // The angle between the two on the sphere, so the poles don't inflate it.
  const cos =
    Math.sin(lat * rad) * Math.sin(front.lat * rad) +
    Math.cos(lat * rad) *
      Math.cos(front.lat * rad) *
      Math.cos((front.lng - lon) * rad);

  return Math.acos(Math.min(1, Math.max(-1, cos))) / rad < FAR_SIDE_DEG;
}
