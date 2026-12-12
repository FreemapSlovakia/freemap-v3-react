import type {
  LineCap,
  LineJoin,
} from '@features/drawing/model/actions/drawingLineActions.js';
import { splitColorAlpha } from '@shared/colorAlpha.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { lineStyleFromProperties } from '@shared/styleFromProperties.js';
import type { Position } from 'geojson';
import { useMemo } from 'react';
import { isPoint } from '../featureEditing.js';
import { isTrackLine } from '../trackSelection.js';
import { editableParts } from '../vertexEditing.js';

/** One part of a feature whose vertices are being edited or drawn. */
export type EditedPart = {
  index: number;
  part: number;
  /** The part's vertices, a ring's listed open. */
  vertices: Position[];
  ring: boolean;
  /** The line's own stroke, for the handles and the drawing preview. */
  color: string;
  opacity: number;
  width: number;
  dashArray: number[] | undefined;
  lineCap: LineCap;
  lineJoin: LineJoin;
  selectedVertex: number | undefined;
  /** Whether map clicks append to this part. */
  drawing: boolean;
};

/**
 * The parts with vertex handles: the selected feature's, and those of whatever
 * is being drawn. Not while a split, a join or a move is armed: the pointer is
 * theirs. The vertices as stored, not the densified render copy the lines are
 * drawn from, as a handle addresses a vertex by index.
 */
export function useEditedParts(): EditedPart[] {
  const stored = useAppSelector((state) => state.trackViewer.trackGeojson);

  const selection = useAppSelector((state) => state.main.selection);

  const drawing = useAppSelector((state) => state.trackViewer.drawing);

  const defaultStyle = useAppSelector(
    (state) => state.trackViewerSettings.style,
  );

  const transforming = useAppSelector(
    (state) => state.trackViewer.transforming,
  );

  const splitting = useAppSelector((state) => state.trackViewer.splitting);

  const joining = useAppSelector(
    (state) => state.trackViewer.joinWith !== null,
  );

  const selectedIndex =
    selection?.type === 'feature' || selection?.type === 'vertex'
      ? selection.id
      : undefined;

  return useMemo(() => {
    const out: EditedPart[] = [];

    const selected =
      selectedIndex === undefined ? undefined : stored?.features[selectedIndex];

    const splitArmed = splitting && selected && isTrackLine(selected);

    if (window.fmEmbedded || splitArmed || joining || transforming || !stored) {
      return out;
    }

    for (const index of new Set([selectedIndex, drawing?.index])) {
      const feature = index === undefined ? undefined : stored.features[index];

      const parts = feature && editableParts(feature.geometry);

      if (
        index === undefined ||
        !feature ||
        !parts ||
        isPoint(feature.geometry)
      ) {
        continue;
      }

      const ring =
        feature.geometry.type === 'Polygon' ||
        feature.geometry.type === 'MultiPolygon';

      const style = lineStyleFromProperties(feature.properties, ring);

      const stroke = splitColorAlpha(style.color ?? defaultStyle.color);

      for (const [part, vertices] of parts.entries()) {
        out.push({
          index,
          part,
          vertices,
          ring,
          color: stroke.color,
          opacity: stroke.opacity,
          width: style.width ?? defaultStyle.width,
          dashArray: style.dashArray ?? defaultStyle.dashArray,
          lineCap: style.lineCap ?? 'round',
          lineJoin: style.lineJoin ?? 'round',
          selectedVertex:
            selection?.type === 'vertex' &&
            selection.id === index &&
            selection.part === part
              ? selection.vertex
              : undefined,
          drawing: drawing?.index === index && drawing.part === part,
        });
      }
    }

    return out;
  }, [
    stored,
    selectedIndex,
    selection,
    drawing,
    defaultStyle,
    splitting,
    joining,
    transforming,
  ]);
}
