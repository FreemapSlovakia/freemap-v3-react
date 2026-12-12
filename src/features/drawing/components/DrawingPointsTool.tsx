import { dataViewerAddFeatures } from '@features/dataViewer/model/actions.js';
import { useMapClick } from '@features/map/useMapClick.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { pointStyleToProperties } from '@shared/styleFromProperties.js';
import { useDispatch } from 'react-redux';
import { drawingMeasure } from '../model/actions/drawingPointActions.js';

export function DrawingPointsTool(): null {
  const color = useAppSelector((state) => state.drawingSettings.style.color);

  const markerType = useAppSelector(
    (state) => state.drawingSettings.style.markerType,
  );

  const dispatch = useDispatch();

  useMapClick(({ at }) => {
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

  return null;
}
