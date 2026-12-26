import { openTool, type Selection, selectFeature } from '@app/store/actions.js';
import {
  changesetsInspect,
  changesetsSetParams,
} from '@features/changesets/model/actions.js';
import {
  dataViewerAddFeatures,
  dataViewerCutHole,
  dataViewerDrawAppend,
  dataViewerDrawContinue,
  dataViewerDrawStart,
  dataViewerSetData,
  dataViewerSetJoining,
  dataViewerSetSplitting,
  dataViewerSetTransforming,
} from '@features/dataViewer/model/actions.js';
import { gallerySetFilter } from '@features/gallery/model/actions.js';
import { gpsRecorderStart } from '@features/gpsRecorder/model/actions.js';
import { mapToggleLayer } from '@features/map/model/actions.js';
import { objectsSetFilter } from '@features/objects/model/actions.js';
import {
  routePlannerAddPoint,
  routePlannerChangeTransport,
  routePlannerOptimizeOrder,
  routePlannerSetFinish,
  routePlannerSetFromCurrentPosition,
  routePlannerSetIsochroneParams,
  routePlannerSetMode,
  routePlannerSetPickMode,
  routePlannerSetPoints,
  routePlannerSetRoundtripParams,
  routePlannerSetStart,
  routePlannerSetTransportType,
  routePlannerSwapEnds,
} from '@features/routePlanner/model/actions.js';
import {
  searchKeepResults,
  searchSelectResult,
} from '@features/search/model/actions.js';
import { trackingActions } from '@features/tracking/model/actions.js';
import { isAnyOf, type UnknownAction } from '@reduxjs/toolkit';
import { isStackedFeature, type StackedFeatureId } from './mapFeatureIds.js';

const fillsData = isAnyOf(
  dataViewerSetData,
  dataViewerAddFeatures,
  dataViewerDrawStart,
  dataViewerDrawAppend,
  dataViewerDrawContinue,
);

const armsData = isAnyOf(
  dataViewerSetSplitting,
  dataViewerSetJoining,
  dataViewerSetTransforming,
);

// Not `routePlannerSetParams`, set by going back and forward too.
const changesRoute = isAnyOf(
  routePlannerSetPoints,
  routePlannerSetStart,
  routePlannerSetFinish,
  routePlannerSetFromCurrentPosition,
  routePlannerAddPoint,
  routePlannerSwapEnds,
  routePlannerOptimizeOrder,
  routePlannerSetTransportType,
  routePlannerChangeTransport,
  routePlannerSetMode,
  routePlannerSetRoundtripParams,
  routePlannerSetIsochroneParams,
);

const fillsTracking = isAnyOf(
  trackingActions.setTrackedDevices,
  trackingActions.saveTrackedDevice,
);

const SELECTED: Record<Selection['type'], StackedFeatureId | null> = {
  feature: 'data',
  vertex: 'data',
  'route-point': 'route',
  'route-leg': 'route',
  search: 'search',
  objects: 'objects',
  tracking: 'tracking',
  'changeset-element': 'changesets',
  event: 'A',
  wiki: 'w',
  'osm-note': 'n',
  weather: null,
};

/**
 * The feature the user starts working with by an action, so one hidden on its
 * own has to show. Not what loads by itself.
 */
export function featureShownBy(action: UnknownAction): StackedFeatureId | null {
  // A mode set on the map needs its feature drawn: its component takes the
  // clicks. Ending one shows nothing.
  if (
    fillsData(action) ||
    (armsData(action) && action.payload) ||
    // An index, so 0 cuts too.
    (dataViewerCutHole.match(action) && action.payload !== null)
  ) {
    return 'data';
  }

  if (
    changesRoute(action) ||
    (routePlannerSetPickMode.match(action) && action.payload) ||
    (openTool.match(action) && action.payload === 'route-planner')
  ) {
    return 'route';
  }

  if (fillsTracking(action)) {
    return 'tracking';
  }

  if (
    changesetsSetParams.match(action) ||
    (changesetsInspect.match(action) && action.payload !== null)
  ) {
    return 'changesets';
  }

  if (objectsSetFilter.match(action)) {
    return 'objects';
  }

  if (gallerySetFilter.match(action)) {
    return 'I';
  }

  // Asked for by name (the finder), though it may be on already.
  if (mapToggleLayer.match(action)) {
    const { type, enable } = action.payload;

    return enable && isStackedFeature(type) ? type : null;
  }

  // One from a fetch comes unselected.
  if (searchSelectResult.match(action)) {
    return action.payload && action.payload.select !== false ? 'search' : null;
  }

  if (searchKeepResults.match(action)) {
    return 'search';
  }

  if (gpsRecorderStart.match(action)) {
    return 'gps-recorder';
  }

  return selectFeature.match(action) && action.payload
    ? SELECTED[action.payload.type]
    : null;
}
