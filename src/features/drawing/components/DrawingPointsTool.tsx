import { snappingSelector } from '@app/store/selectors.js';
import { dataViewerAddFeatures } from '@features/dataViewer/model/actions.js';
import { clickSnap, type SnapRules } from '@features/map/clickSnap.js';
import { isSnapping } from '@features/map/clickThrough.js';
import { SnapDot } from '@features/map/maplibre/overlays/SnapDot.js';
import { useSnappedCursor } from '@features/map/maplibre/overlays/useSnappedCursor.js';
import { useMapClick } from '@features/map/useMapClick.js';
import { wrapLon } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { pointStyleToProperties } from '@shared/styleFromProperties.js';
import type { ReactElement } from 'react';
import { useDispatch } from 'react-redux';
import { drawingMeasure } from '../model/actions/drawingPointActions.js';

const SNAP_RULES: SnapRules = { skip: () => false };

export function DrawingPointsTool(): ReactElement | null {
  const color = useAppSelector((state) => state.drawingSettings.style.color);

  const markerType = useAppSelector(
    (state) => state.drawingSettings.style.markerType,
  );

  const dispatch = useDispatch();

  const snapping = useAppSelector(snappingSelector);

  const cursor = useSnappedCursor(true, SNAP_RULES);

  useMapClick(({ point, at: clicked, event }) => {
    const snap = isSnapping(snapping, event)
      ? clickSnap(point, SNAP_RULES)
      : undefined;

    const at = snap ? wrapLon(snap) : clicked;

    dispatch(
      dataViewerAddFeatures({
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [at.lon, at.lat],
            },
            properties: pointStyleToProperties(
              {},
              { color, markerType, icon: undefined },
            ),
          },
        ],
        select: true,
      }),
    );

    dispatch(drawingMeasure({}));
  });

  return cursor.at && cursor.snapped ? (
    <SnapDot id="fm-snap-point" at={cursor.at} color={color} />
  ) : null;
}
