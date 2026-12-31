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
import { isClickThrough } from '@features/map/clickThrough.js';
import { getMapController } from '@features/map/mapController.js';
import { SnapDot } from '@features/map/maplibre/overlays/SnapDot.js';
import { useSnappedCursor } from '@features/map/maplibre/overlays/useSnappedCursor.js';
import { useMapClick } from '@features/map/useMapClick.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { isEventOnMap } from '@shared/mapUtils.js';
import { lineStyleToProperties } from '@shared/styleFromProperties.js';
import type { LatLon } from '@shared/types/common.js';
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

  const skip = ownShape(drawing?.index ?? holeFor);

  const polygon = useAppSelector((state) => {
    const index = drawing?.index ?? holeFor;

    return index === null
      ? undefined
      : state.trackViewer.trackGeojson?.features[index]?.geometry;
  });

  // A hole to be started counts as any but the outline.
  const canSnapTo = (at: LatLon) =>
    canRingSnapTo(polygon, drawing?.part ?? (holeFor === null ? 0 : 1), at);

  const { at, snapped } = useSnappedCursor(
    starts && !pointerOwned,
    skip,
    canSnapTo,
  );

  useMapClick(({ point, unwrapped, event }) => {
    if (!isEventOnMap(event)) {
      return;
    }

    const snap =
      snapping && !isClickThrough(event)
        ? getMapController()?.snapAt(point, skip, drawn?.own)
        : undefined;

    const { lat, lon } = snap && canSnapTo(snap) ? snap : unwrapped;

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
