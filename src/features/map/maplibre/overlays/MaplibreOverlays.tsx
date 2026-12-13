import { PickingModes } from '@app/components/PickingModes.js';
import { Tools } from '@app/components/Tools.js';
import { useMouseCursor } from '@app/hooks/useMouseCursor.js';
import {
  activeMapToolSelector,
  isToolOpen,
  pickingModeSelector,
} from '@app/store/selectors.js';
import MaplibreChangesetDiffResult from '@features/changesets/components/MaplibreChangesetDiffResult.js';
import { MaplibreChangesetsResult } from '@features/changesets/components/MaplibreChangesetsResult.js';
import MaplibreDataViewerResult from '@features/dataViewer/components/MaplibreDataViewerResult.js';
import { MaplibreElevationChartActivePoint } from '@features/elevationChart/components/MaplibreElevationChartActivePoint.js';
import { MaplibreEventsLayer } from '@features/events/components/MaplibreEventsLayer.js';
import { MaplibreGalleryLayer } from '@features/gallery/components/MaplibreGalleryLayer.js';
import { MaplibreGalleryResult } from '@features/gallery/components/MaplibreGalleryResult.js';
import MaplibreGpsRecorderResult from '@features/gpsRecorder/components/MaplibreGpsRecorderResult.js';
import { MaplibreLocationResult } from '@features/location/components/MaplibreLocationResult.js';
import { MaplibreMapAreaSelectionResult } from '@features/mapArea/components/MaplibreMapAreaSelectionResult.js';
import { MaplibreObjectsResult } from '@features/objects/components/MaplibreObjectsResult.js';
import { MaplibreTerrainOverlayResult } from '@features/objects/components/MaplibreTerrainOverlayResult.js';
import { MaplibreOsmNotesLayer } from '@features/osmNotes/components/MaplibreOsmNotesLayer.js';
import MaplibrePanoramaResult from '@features/panorama/components/MaplibrePanoramaResult.js';
import { MaplibreRoutePlannerResult } from '@features/routePlanner/components/MaplibreRoutePlannerResult.js';
import { MaplibreSearchResults } from '@features/search/components/MaplibreSearchResults.js';
import { MaplibreTrackingResult } from '@features/tracking/components/MaplibreTrackingResult.js';
import { MaplibreViewshedLayer } from '@features/viewshed/components/MaplibreViewshedLayer.js';
import { MaplibreWeatherResult } from '@features/weatherForecast/components/MaplibreWeatherResult.js';
import { RADAR_LAYER } from '@features/weatherRadar/api.js';
import { MaplibreRadarLayer } from '@features/weatherRadar/components/MaplibreRadarLayer.js';
import { MaplibreWikiLayer } from '@features/wiki/components/MaplibreWikiLayer.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useMap } from '@vis.gl/react-maplibre';
import { type ReactElement, useEffect } from 'react';
import { restoreLabelBoxes } from './labelBox.js';
import { restoreMarkerImages } from './markerImages.js';
import { restoreSvgImages } from './rasterizeSvg.js';

/** The features drawn over the maps, as Leaflet's `Results` and `SelectionTool`. */
export function MaplibreOverlays(): ReactElement {
  const map = useMap().current?.getMap();

  // Each tool's, and the arrow with none, as Leaflet's.
  useMouseCursor(map?.getCanvasContainer());

  // Faded to nothing, not drawn.
  const showResults = useAppSelector((state) => state.map.featuresOpacity > 0);

  const hasObjects = useAppSelector(
    (state) => state.objects.objects.length > 0,
  );

  const hasChangesetDiff = useAppSelector((state) =>
    Boolean(state.changesetInspector.inspected?.diff),
  );

  // The densified copy, as Leaflet's `Results` draws it.
  const trackGeojson = useAppSelector(
    (state) =>
      state.trackViewer.renderTrackGeojson ?? state.trackViewer.trackGeojson,
  );

  // As Leaflet's `Results` mounts these.
  const hasRecording = useAppSelector(
    (state) =>
      state.gpsRecorder.points.length > 0 ||
      (state.gpsRecorder.status?.recording ?? false),
  );

  // As `Results`: a route, or its tool open (map clicks add points).
  const showRoutePlanner = useAppSelector(
    (state) =>
      state.routePlanner.points.length > 0 ||
      activeMapToolSelector(state) === 'route-planner',
  );

  const hasWeather = useAppSelector(
    (state) => state.main.selection?.type === 'weather',
  );

  // A layer of its own (`n`), drawn while on, as Leaflet's `Layers` mounts it.
  const notesOn = useAppSelector((state) => state.map.layers.includes('n'));

  // Its rings and eye go with the layer, not with the features' opacity.
  const viewshedOn = useAppSelector((state) => state.map.layers.includes('v'));

  // Its frames are drawn among the maps; this keeps which.
  const radarOn = useAppSelector((state) =>
    state.map.layers.includes(RADAR_LAYER),
  );

  // As `Results`: the marks belong to the open panel.
  const hasPanorama = useAppSelector(
    (state) =>
      state.panorama.viewpoint !== null && isToolOpen(state, 'panorama'),
  );

  const selectingArea = useAppSelector(
    (state) => pickingModeSelector(state) === 'map-area',
  );

  // The photos layer, faded as its setup says.
  const galleryOpacity = useAppSelector((state) =>
    state.map.layers.includes('I')
      ? (state.map.layerSetups['I']?.opacity ?? 1)
      : null,
  );

  useEffect(() => {
    if (!map) {
      return;
    }

    const offMarkers = restoreMarkerImages(map);

    const offLabels = restoreLabelBoxes(map);

    const offSvgs = restoreSvgImages(map);

    return () => {
      offMarkers();

      offLabels();

      offSvgs();
    };
  }, [map]);

  return (
    <>
      {showResults && hasObjects && <MaplibreObjectsResult />}

      {showResults && <MaplibreElevationChartActivePoint />}

      {showResults && <MaplibreTerrainOverlayResult />}

      {showResults && showRoutePlanner && <MaplibreRoutePlannerResult />}

      {showResults && <MaplibreTrackingResult />}

      {selectingArea && <MaplibreMapAreaSelectionResult />}

      {showResults && hasPanorama && <MaplibrePanoramaResult />}

      {showResults && hasRecording && <MaplibreGpsRecorderResult />}

      {showResults && hasWeather && <MaplibreWeatherResult />}

      {showResults && trackGeojson && (
        <MaplibreDataViewerResult trackGeojson={trackGeojson} />
      )}

      {showResults && <MaplibreSearchResults />}

      {showResults && <MaplibreChangesetsResult />}

      {showResults && hasChangesetDiff && <MaplibreChangesetDiffResult />}

      {galleryOpacity !== null && (
        <MaplibreGalleryLayer opacity={galleryOpacity} />
      )}

      {showResults && notesOn && <MaplibreOsmNotesLayer />}

      {showResults && <MaplibreWikiLayer />}

      {showResults && <MaplibreEventsLayer />}

      {viewshedOn && <MaplibreViewshedLayer />}

      {radarOn && <MaplibreRadarLayer />}

      <Tools />

      <PickingModes />

      {/* Outside the results, as in Leaflet: the features opacity fades it. */}
      <MaplibreLocationResult />

      {/* Outside the results too, as in Leaflet. */}
      <MaplibreGalleryResult />
    </>
  );
}
