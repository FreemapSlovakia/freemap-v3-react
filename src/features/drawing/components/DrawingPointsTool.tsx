import { snappingSelector } from '@app/store/selectors.js';
import { dataViewerAddFeatures } from '@features/dataViewer/model/actions.js';
import { isSnapping } from '@features/map/clickThrough.js';
import { getMapController } from '@features/map/mapController.js';
import { SnapDot } from '@features/map/maplibre/overlays/SnapDot.js';
import { useSnappedCursor } from '@features/map/maplibre/overlays/useSnappedCursor.js';
import { useMapClick } from '@features/map/useMapClick.js';
import { wrapLon } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { pointStyleToProperties } from '@shared/styleFromProperties.js';
import type { ReactElement } from 'react';
import { useDispatch } from 'react-redux';
import { drawingMeasure } from '../model/actions/drawingPointActions.js';

const skipNone = () => false;

export function DrawingPointsTool(): ReactElement | null {
  const color = useAppSelector((state) => state.drawingSettings.style.color);

  const markerType = useAppSelector(
    (state) => state.drawingSettings.style.markerType,
  );

  const dispatch = useDispatch();

  const snapping = useAppSelector(snappingSelector);

  const cursor = useSnappedCursor(true, skipNone);

  useMapClick(({ point, at: clicked, event }) => {
    const snap = isSnapping(snapping, event)
      ? getMapController()?.snapAt(point, skipNone)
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
