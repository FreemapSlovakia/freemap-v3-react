import {
  activeModeSelector,
  pointerOwnedSelector,
  snappingSelector,
} from '@app/store/selectors.js';
import { canRingSnapTo } from '@features/dataViewer/enclosingPolygon.js';
import { useDrawnPart } from '@features/dataViewer/hooks/useDrawnPart.js';
import {
  dataViewerDrawAppend,
  dataViewerDrawStart,
} from '@features/dataViewer/model/actions.js';
import { ownShape } from '@features/dataViewer/model/dataViewerFeatures.js';
import { clickSnap, type SnapRules } from '@features/map/clickSnap.js';
import { isSnapping } from '@features/map/clickThrough.js';
import { SnapDot } from '@features/map/maplibre/overlays/SnapDot.js';
import { useSnappedCursor } from '@features/map/maplibre/overlays/useSnappedCursor.js';
import { useMapClick } from '@features/map/useMapClick.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { isEventOnMap } from '@shared/mapUtils.js';
import { lineStyleToProperties } from '@shared/styleFromProperties.js';
import type { ReactElement } from 'react';
import { useDispatch } from 'react-redux';
import { drawingMeasure } from '../model/actions/drawingPointActions.js';

export default function DrawingLinesTool(): ReactElement | null {
  const tool = useAppSelector(activeModeSelector);

  const drawing = useAppSelector((state) => state.trackViewer.drawing);

  const holeFor = useAppSelector((state) => state.trackViewer.holeFor);

  const count = useAppSelector(
    (state) => state.trackViewer.trackGeojson?.features.length ?? 0,
  );

  const style = useAppSelector((state) => state.drawingSettings.style);

  const pointerOwned = useAppSelector(pointerOwnedSelector);

  const snapping = useAppSelector(snappingSelector);

  const dispatch = useDispatch();

  const drawn = useDrawnPart();

  // While drawing, the shape's own handles show where a click snaps.
  const starts =
    !drawing &&
    (holeFor !== null || tool === 'draw-lines' || tool === 'draw-polygons');

  const polygon = useAppSelector((state) =>
    holeFor === null
      ? undefined
      : state.trackViewer.trackGeojson?.features[holeFor]?.geometry,
  );

  const snapRules: SnapRules = drawn?.snapRules ?? {
    skip: ownShape(holeFor),
    // A hole to be started counts as any but the outline.
    canSnapTo: (at) => canRingSnapTo(polygon, 1, at),
  };

  const { at, snapped } = useSnappedCursor(starts && !pointerOwned, snapRules);

  useMapClick(({ point, unwrapped, event }) => {
    if (!isEventOnMap(event)) {
      return;
    }

    const snap = isSnapping(snapping, event)
      ? clickSnap(point, snapRules)
      : undefined;

    const { lat, lon } = snap ?? unwrapped;

    const position = [lon, lat];

    if (drawn && !drawn.extends(position)) {
      return;
    }

    if (drawing) {
      // Appending needs no open tool: a "continue" never opened one.
      dispatch(dataViewerDrawAppend(position));
    } else if (holeFor !== null) {
      dispatch(dataViewerDrawStart({ ring: holeFor, position }));
    } else if (tool === 'draw-lines' || tool === 'draw-polygons') {
      const type = tool === 'draw-lines' ? 'line' : 'polygon';

      dispatch(
        dataViewerDrawStart({
          type,
          position,
          index: count,
          properties: lineStyleToProperties({}, { ...style, type }),
        }),
      );
    } else {
      return;
    }

    dispatch(drawingMeasure({}));
  });

  return at && snapped ? (
    <SnapDot id="fm-snap-start" at={at} color={style.color} />
  ) : null;
}
