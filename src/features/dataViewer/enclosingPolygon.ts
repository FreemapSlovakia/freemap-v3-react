import { area } from '@turf/area';
import { booleanContains } from '@turf/boolean-contains';
import type { Feature, Polygon } from 'geojson';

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
