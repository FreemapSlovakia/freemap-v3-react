import type { SnapRules } from '@features/map/clickSnap.js';
import { positionsEqual } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { Position } from 'geojson';
import { canRingSnapTo } from '../enclosingPolygon.js';
import { ownShape } from '../model/dataViewerFeatures.js';
import {
  editableParts,
  isAreal,
  minVertices,
  ownSnapLines,
} from '../vertexEditing.js';
import { useStrokeWidth } from './useStrokeWidth.js';

type DrawnPart = {
  /** Of the feature and its part. */
  index: number;
  part: number;
  ring: boolean;
  /** How many vertices it takes to be a line or a ring. */
  needed: number;
  vertices: Position[];
  width: number;
  /** For its next point; of its own lines all but the segment it goes on from. */
  snapRules: SnapRules;
  /** Whether a vertex here would lengthen it: not on its end, nor a ring's any. */
  extends: (position: Position) => boolean;
};

/** What is being drawn, or null. */
export function useDrawnPart(): DrawnPart | null {
  const drawing = useAppSelector((state) => state.trackViewer.drawing);

  const feature = useAppSelector((state) =>
    drawing
      ? state.trackViewer.trackGeojson?.features[drawing.index]
      : undefined,
  );

  const strokeWidth = useStrokeWidth();

  const geometry = feature?.geometry;

  const vertices =
    drawing && geometry ? editableParts(geometry)?.[drawing.part] : undefined;

  if (!drawing || !geometry || !vertices) {
    return null;
  }

  const ring = isAreal(geometry);

  const width = strokeWidth(feature);

  return {
    index: drawing.index,
    part: drawing.part,
    ring,
    needed: minVertices(geometry),
    vertices,
    width,
    snapRules: {
      skip: ownShape(drawing.index),
      own: {
        lines: ownSnapLines(
          geometry,
          drawing.part,
          vertices.length - 2,
          vertices.length,
        ),
        width,
      },
      canSnapTo: (at) => canRingSnapTo(geometry, drawing.part, at),
    },
    extends: (position) =>
      !positionsEqual(position, vertices.at(-1)) &&
      !(ring && vertices.some((vertex) => positionsEqual(position, vertex))),
  };
}
