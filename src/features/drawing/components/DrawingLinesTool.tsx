import { activeModeSelector } from '@app/store/selectors.js';
import {
  useDrawnPart,
  useVertexPosition,
} from '@features/dataViewer/hooks/useDrawnPart.js';
import {
  dataViewerDrawAppend,
  dataViewerDrawStart,
} from '@features/dataViewer/model/actions.js';
import { useClickThrough } from '@features/map/clickThrough.js';
import { useMapClick } from '@features/map/useMapClick.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { isEventOnMap } from '@shared/mapUtils.js';
import { lineStyleToProperties } from '@shared/styleFromProperties.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { useDispatch } from 'react-redux';
import { drawingMeasure } from '../model/actions/drawingPointActions.js';

export default function DrawingLinesTool(): null {
  const tool = useAppSelector(activeModeSelector);

  const drawing = useAppSelector((state) => state.trackViewer.drawing);

  const holeFor = useAppSelector((state) => state.trackViewer.holeFor);

  const count = useAppSelector(
    (state) => state.trackViewer.trackGeojson?.features.length ?? 0,
  );

  const style = useAppSelector((state) => state.drawingSettings.style);

  const dispatch = useDispatch();

  const drawn = useDrawnPart();

  const vertexPosition = useVertexPosition();

  // Mounted only while a click draws.
  useClickThrough(true);

  useMapClick(({ unwrapped, event, feature }) => {
    if (!isEventOnMap(event)) {
      return;
    }

    const vertex = vertexPosition(feature);

    const position = vertex ?? [unwrapped.lon, unwrapped.lat];

    if (vertex) {
      if (drawn && !drawn.extends(vertex)) {
        return;
      }

      trackMatomo(['trackEvent', 'Drawing', 'addOverPoint']);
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

  return null;
}
