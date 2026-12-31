import type { MapFeature, SnapLines } from '@features/map/mapController.js';
import { positionsEqual } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { lineStyleFromProperties } from '@shared/styleFromProperties.js';
import type { Position } from 'geojson';
import { editableParts, ownSnapLines } from '../vertexEditing.js';
import { vertexOfHandle } from '../vertexHandle.js';

type DrawnPart = {
  ring: boolean;
  /** How many vertices it takes to be a line or a ring. */
  needed: number;
  vertices: Position[];
  width: number;
  /** What of it the next point snaps to: all but the segment it goes on from. */
  own: SnapLines;
  /** Whether a vertex here would lengthen it: not on its end, nor closing a ring. */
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

  const defaultWidth = useAppSelector(
    (state) => state.drawingSettings.style.width,
  );

  const geometry = feature?.geometry;

  const vertices =
    drawing && geometry ? editableParts(geometry)?.[drawing.part] : undefined;

  if (!drawing || !geometry || !vertices) {
    return null;
  }

  const ring = geometry.type === 'Polygon' || geometry.type === 'MultiPolygon';

  const width =
    lineStyleFromProperties(feature.properties, false).width ?? defaultWidth;

  return {
    ring,
    needed: ring ? 3 : 2,
    vertices,
    width,
    own: {
      lines: ownSnapLines(
        geometry,
        drawing.part,
        vertices.length - 2,
        vertices.length,
      ),
      width,
    },
    extends: (position) =>
      !positionsEqual(position, vertices.at(-1)) &&
      !(ring && positionsEqual(position, vertices[0])),
  };
}

/** The position of the vertex whose handle this map feature is, if it is one. */
export function useVertexPosition(): (
  feature: MapFeature | undefined,
) => Position | undefined {
  const features = useAppSelector(
    (state) => state.trackViewer.trackGeojson?.features,
  );

  return (feature) => {
    const handle = vertexOfHandle(feature);

    const geometry = handle && features?.[handle.index]?.geometry;

    return (
      geometry && editableParts(geometry)?.[handle.part]?.[handle.vertex]
    )?.slice(0, 2);
  };
}
