import {
  clearMapFeatures,
  deleteFeature,
  selectFeature,
} from '@app/store/actions.js';
import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import type { RootState } from '@app/store/store.js';
import { dataViewerSetShowInfo } from '@features/dataViewer/model/actions.js';
import {
  infoNeedsElevationPrompt,
  TRACK_INFO_TOAST_ID,
  trackInfoToast,
} from '@features/dataViewer/model/trackInfoToast.js';
import { isTrackLine } from '@features/dataViewer/trackSelection.js';
import { isCompleteFeature } from '@features/dataViewer/vertexEditing.js';
import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import type { ElevationInfoBaseProps } from '@features/elevationChart/components/ElevationInfo.js';
import { loadMeasurementMessages } from '@features/measurement/translations/loadMeasurementMessages.js';
import { toastsAdd, toastsRemove } from '@features/toasts/model/actions.js';
import {
  creditedAttributions,
  fetchElevations,
  newElevationCredits,
} from '@shared/elevation.js';
import { isAbortError } from '@shared/isAbortError.js';
import { isDrawTool } from '@shared/toolDefinitions.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { LatLon } from '@shared/types/common.js';
import type { UnknownAction } from 'redux';
import { MEASUREMENT_TOAST_ID, POSITION_TOAST_ID } from './toastId.js';

// Every measurement readout pins a fixed geographic target (a drawn geometry or
// a picked point), so panning/zooming the map must not dismiss it — only a
// selection change (or clearing/deleting the feature) does.
export const cancelType = [
  clearMapFeatures.type,
  selectFeature.type,
  deleteFeature.type,
];

// The area readout stays while a drawing tool is open or its polygon is
// selected; selection changes are handled by cancelType.
export const measurementStale = (state: RootState) => {
  const { mapTool, selection } = state.main;

  return (
    !isDrawTool(mapTool) &&
    selection?.type !== 'feature' &&
    selection?.type !== 'vertex'
  );
};

// `drawingMeasure` re-fires on every vertex edit of the same geometry, so
// tracking each one floods Matomo. Only report when the measured target changes.
let lastMeasureKey: string | undefined;

export const measurementProcessor: Processor<typeof drawingMeasure> = {
  actionCreator: drawingMeasure,
  handle: async ({ getState, dispatch, action, toastError }) => {
    try {
      const {
        main: { selection },
      } = getState();

      // A feature's readout shows only while More info is on.
      if (
        !action.payload.position &&
        !getState().trackViewerSettings.showInfo
      ) {
        return;
      }

      const measureKey = action.payload.position
        ? 'position'
        : selection?.type === 'feature' || selection?.type === 'vertex'
          ? `feature:${selection.id}`
          : (selection?.type ?? 'none');

      if (measureKey !== lastMeasureKey) {
        lastMeasureKey = measureKey;

        trackMatomo(['trackEvent', 'Drawing', 'measure', selection?.type]);
      }

      // A point elevation readout is tied to its selection (or a free
      // context-menu position), not to any drawing tool, so it carries no
      // statePredicate — cancelType dismisses it when the selection changes.
      async function measurePoint(
        point: LatLon,
        { onClose, showTile }: { onClose?: UnknownAction; showTile?: boolean },
      ) {
        // A picked place's own id, so turning More info off leaves it be.
        const id = showTile ? POSITION_TOAST_ID : MEASUREMENT_TOAST_ID;

        let elevation: number | null | undefined;

        const credits = newElevationCredits();

        const toastParams: ElevationInfoBaseProps = {
          point,
          showTile,
          elevation: null,
          loading: false,
          sources: [],
          attributions: [],
        };

        let error: unknown;

        if (action.payload.elevation !== false) {
          dispatch(
            toastsAdd({
              style: 'info',
              messageKey: 'elevationInfo',
              messageLoader: loadMeasurementMessages,
              messageParams: { ...toastParams, loading: true },
              id,
              cancelType,
              onClose,
            }),
          );

          try {
            // Through the shared fetch, so a single point is read the same way a
            // profile is — and the readout's tooltip credits the model that
            // actually answered.
            [elevation] = await fetchElevations(
              [[point.lat, point.lon]],
              getState,
              [drawingMeasure, clearMapFeatures],
              credits,
            );
          } catch (err) {
            // The coordinates and the tile links stand without an elevation, so
            // the failure is answered in the readout's own line rather than
            // thrown at a danger toast beside a spinner that never stops.
            if (isAbortError(err)) {
              throw err;
            }

            error = err;
          }

          // A selection change takes this toast with it (`cancelType`) without
          // touching the read, which outlives it. Re-adding it then would put
          // the point just left — its coordinates, its tile links — beside
          // whatever is selected now, where nothing is about to replace it.
          if (!getState().toasts.toasts[id]) {
            return;
          }
        }

        dispatch(
          toastsAdd({
            id,
            style: 'info',
            messageKey: 'elevationInfo',
            messageLoader: loadMeasurementMessages,
            messageParams: {
              ...toastParams,
              elevation,
              error,
              sources: [...credits.sources],
              attributions: creditedAttributions(credits),
            },
            cancelType,
            onClose,
          }),
        );
      }

      if (action.payload.position) {
        await measurePoint(action.payload.position, { showTile: true });

        return;
      }

      if (selection?.type !== 'feature' && selection?.type !== 'vertex') {
        return;
      }

      const feature =
        getState().trackViewer.trackGeojson?.features[selection.id];

      const geometry = feature?.geometry;

      // A line's panel is the track info; one panel at a time.
      if (feature && isTrackLine(feature)) {
        const state = getState();

        const open = TRACK_INFO_TOAST_ID in state.toasts.toasts;

        // Not asked on a mere selection: the button asks.
        if (
          infoNeedsElevationPrompt(state.trackViewer.elevationDecision, feature)
        ) {
          if (open) {
            dispatch(toastsRemove(TRACK_INFO_TOAST_ID));
          }
        } else if (!open) {
          dispatch(trackInfoToast);
        }

        return;
      }

      if (TRACK_INFO_TOAST_ID in getState().toasts.toasts) {
        dispatch(toastsRemove(TRACK_INFO_TOAST_ID));
      }

      // Its × turns More info off.
      const onClose = dataViewerSetShowInfo(false);

      if (geometry?.type === 'Point') {
        const [lon, lat] = geometry.coordinates;

        await measurePoint({ lat: lat!, lon: lon! }, { onClose });
      } else if (geometry?.type === 'Polygon' && isCompleteFeature(feature!)) {
        // The panel measures the polygon itself, so it follows every edit.
        dispatch(
          toastsAdd({
            style: 'info',
            messageKey: 'areaInfo',
            messageLoader: loadMeasurementMessages,
            messageParams: { index: selection.id },
            id: MEASUREMENT_TOAST_ID,
            cancelType,
            statePredicate: measurementStale,
            onClose,
          }),
        );
      }
    } catch (err) {
      await toastError(err, loadMeasurementMessages, 'elevationFetchError');
    }
  },
};
