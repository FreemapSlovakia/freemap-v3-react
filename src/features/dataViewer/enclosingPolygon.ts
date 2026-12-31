import { nearLon } from '@shared/geoutils.js';
import { nearestOnSegments } from '@shared/nearestOnSegments.js';
import type { LatLon } from '@shared/types/common.js';
import { area } from '@turf/area';
import { booleanContains } from '@turf/boolean-contains';
import type { Feature, Geometry, Polygon, Position } from 'geojson';
import { multiPolygonRing } from './vertexEditing.js';

/**
 * The polygon a "make this a hole" would attach `inner` to: the smallest one
 * that fully contains it, so a ring inside nested polygons joins the one it
 * visually sits in.
 */
export function enclosingPolygon(
  features: readonly Feature[],
  index: number,
): number | undefined {
  const inner = features[index];

  if (inner?.geometry.type !== 'Polygon') {
    return undefined;
  }

  let best: number | undefined;

  let bestArea = Number.POSITIVE_INFINITY;

  for (const [i, other] of features.entries()) {
    if (i === index || other.geometry.type !== 'Polygon') {
      continue;
    }

    const outer: Polygon = {
      type: 'Polygon',
      coordinates: [other.geometry.coordinates[0] ?? []],
    };

    if (!booleanContains(outer, inner.geometry)) {
      continue;
    }

    const a = area(outer);

    if (a < bestArea) {
      bestArea = a;

      best = i;
    }
  }

  return best;
}

/** This place on the polygon's own world copy, if a hole can start there. */
export function holeStartAt(
  polygon: Polygon,
  { lat, lon }: LatLon,
): Position | undefined {
  const start = [nearLon(lon, polygon.coordinates[0]![0]![0]!), lat];

  return booleanContains(polygon, { type: 'Point', coordinates: start })
    ? start
    : undefined;
}

/** Nearer to the outline than this, a place counts as on it. */
const ON_OUTLINE_DEG = 1e-7;

/**
 * Whether this ring's point may snap to the place, by the ring's index: a
 * hole's only inside the outline, which a neighbour may share.
 */
export function canRingSnapTo(
  geometry: Geometry | undefined,
  ring: number,
  { lat, lon }: LatLon,
): boolean {
  const [polygon, own] =
    geometry?.type === 'MultiPolygon'
      ? (multiPolygonRing(geometry.coordinates, ring) ?? [0, 0])
      : [0, ring];

  const outline =
    geometry?.type === 'Polygon'
      ? geometry.coordinates[0]
      : geometry?.type === 'MultiPolygon'
        ? geometry.coordinates[polygon]?.[0]
        : undefined;

  if (!outline || own === 0) {
    return true;
  }

  const inside = holeStartAt(
    { type: 'Polygon', coordinates: [outline] },
    { lat, lon },
  );

  const side = nearestOnSegments([outline], { lat, lon })?.insert;

  return (
    inside !== undefined &&
    side !== undefined &&
    Math.hypot(side[0]! - inside[0]!, side[1]! - lat) > ON_OUTLINE_DEG
  );
}
