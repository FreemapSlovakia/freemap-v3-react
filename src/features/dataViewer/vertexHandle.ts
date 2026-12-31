import type { MapFeature } from '@features/map/mapController.js';
import { positionsEqual } from '@shared/geoutils.js';
import type { Position } from 'geojson';

export const VERTEX_HANDLES_SOURCE = 'fm-vertex-handles';

/** How near a right click counts as on a vertex. */
export const VERTEX_REACH_PX = 10;

/** How near one counts as on a line of this width: anywhere its clicks land. */
export const lineReachPx = (width: number): number =>
  Math.max(VERTEX_REACH_PX, width / 2 + 4);

/** A vertex's handle (`v`), or the one on the segment after that vertex (`m`). */
export type Handle = {
  kind: 'v' | 'm';
  index: number;
  part: number;
  vertex: number;
};

export const handleId = ({ kind, index, part, vertex }: Handle): string =>
  `${kind}:${index}:${part}:${vertex}`;

export function parseHandleId(id: string): Handle {
  const [kind, index, part, vertex] = id.split(':');

  return {
    kind: kind as Handle['kind'],
    index: Number(index),
    part: Number(part),
    vertex: Number(vertex),
  };
}

/** The handle this map feature is, if it is one. */
export const handleOf = (
  feature: MapFeature | undefined,
): Handle | undefined =>
  feature?.source === VERTEX_HANDLES_SOURCE
    ? parseHandleId(feature.id)
    : undefined;

/** The vertex whose handle this map feature is, if it is one. */
export function vertexOfHandle(
  feature: MapFeature | undefined,
): Omit<Handle, 'kind'> | undefined {
  const handle = handleOf(feature);

  if (!handle) {
    return undefined;
  }

  const { kind, ...vertex } = handle;

  return kind === 'v' ? vertex : undefined;
}

/** Whether this vertex put there would meet the one before or after it. */
export function isBesideOwn(
  { ring, vertices }: { ring: boolean; vertices: Position[] },
  { kind, vertex }: Pick<Handle, 'kind' | 'vertex'>,
  at: Position,
): boolean {
  const n = vertices.length;

  return [kind === 'v' ? vertex - 1 : vertex, vertex + 1].some((i) => {
    // A line's end has only one neighbour.
    const beside = vertices[ring ? (i + n) % n : i];

    return beside !== undefined && positionsEqual(beside, at);
  });
}
