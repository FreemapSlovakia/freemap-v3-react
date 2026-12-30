import type { MapFeature } from '@features/map/mapController.js';

export const VERTEX_HANDLES_SOURCE = 'fm-vertex-handles';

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

/** The vertex whose handle this map feature is, if it is one. */
export function vertexOfHandle(
  feature: MapFeature | undefined,
): Omit<Handle, 'kind'> | undefined {
  if (feature?.source !== VERTEX_HANDLES_SOURCE) {
    return undefined;
  }

  const { kind, ...vertex } = parseHandleId(feature.id);

  return kind === 'v' ? vertex : undefined;
}
