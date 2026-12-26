import { PickingModes } from '@app/components/PickingModes.js';
import { Tools } from '@app/components/Tools.js';
import { useMouseCursor } from '@app/hooks/useMouseCursor.js';
import {
  activeMapToolSelector,
  isToolOpen,
  pickingModeSelector,
} from '@app/store/selectors.js';
import ChangesetDiffResult from '@features/changesets/components/ChangesetDiffResult.js';
import { ChangesetsResult } from '@features/changesets/components/ChangesetsResult.js';
import DataViewerResult from '@features/dataViewer/components/DataViewerResult.js';
import { ElevationChartActivePoint } from '@features/elevationChart/components/ElevationChartActivePoint.js';
import type { ElevationChartTargetType } from '@features/elevationChart/model/target.js';
import { EventsLayer } from '@features/events/components/EventsLayer.js';
import { GalleryLayer } from '@features/gallery/components/GalleryLayer.js';
import { GalleryResult } from '@features/gallery/components/GalleryResult.js';
import GpsRecorderResult from '@features/gpsRecorder/components/GpsRecorderResult.js';
import { LocationResult } from '@features/location/components/LocationResult.js';
import { MapAreaSelectionResult } from '@features/mapArea/components/MapAreaSelectionResult.js';
import {
  featureOpacity,
  useFeatureShown,
} from '@features/mapSettings/featureOpacity.js';
import type { StackedFeatureId } from '@features/mapSettings/mapFeatureIds.js';
import { ObjectsResult } from '@features/objects/components/ObjectsResult.js';
import { TerrainOverlayResult } from '@features/objects/components/TerrainOverlayResult.js';
import { OsmNotesLayer } from '@features/osmNotes/components/OsmNotesLayer.js';
import PanoramaResult from '@features/panorama/components/PanoramaResult.js';
import { RoutePlannerResult } from '@features/routePlanner/components/RoutePlannerResult.js';
import { SearchResults } from '@features/search/components/SearchResults.js';
import { TrackingResult } from '@features/tracking/components/TrackingResult.js';
import { ViewshedLayer } from '@features/viewshed/components/ViewshedLayer.js';
import { WeatherResult } from '@features/weatherForecast/components/WeatherResult.js';
import { RADAR_LAYER } from '@features/weatherRadar/api.js';
import { RadarLayer } from '@features/weatherRadar/components/RadarLayer.js';
import { WikiLayer } from '@features/wiki/components/WikiLayer.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useMap } from '@vis.gl/react-maplibre';
import { type ReactElement, type ReactNode, useEffect } from 'react';
import { restoreLabelBox } from './labelBox.js';
import { restoreMarkerImage } from './markerImages.js';
import { restoreSvgImage } from './rasterizeSvg.js';

/** The feature an elevation chart is of. */
const CHARTED: Record<ElevationChartTargetType, StackedFeatureId> = {
  'route-planner': 'route',
  'track-viewer': 'data',
  'gps-recorder': 'gps-recorder',
  tracking: 'tracking',
};

/** Hidden, a feature isn't mounted, so it takes no clicks. */
function Shown({
  id,
  children,
}: {
  id: StackedFeatureId;
  children: ReactNode;
}): ReactNode {
  return useFeatureShown(id) ? children : null;
}

/** The features drawn over the maps. */
export function Overlays(): ReactElement {
  const map = useMap().current?.getMap();

  // Each tool's cursor, and the arrow with none.
  useMouseCursor(map?.getCanvasContainer());

  // What has no row in the Map layers panel hides only with all the features.
  const showResults = useAppSelector((state) => !state.map.featuresHidden);

  // The elevation chart's marks go with the line it shows.
  const chartOpacity = useAppSelector((state) => {
    const type = state.elevationChart.target?.type;

    return type ? featureOpacity(state, CHARTED[type]) : 0;
  });

  const hasObjects = useAppSelector(
    (state) => state.objects.objects.length > 0,
  );

  const hasChangesetDiff = useAppSelector((state) =>
    Boolean(state.changesetInspector.inspected?.diff),
  );

  // The densified copy where there is one.
  const trackGeojson = useAppSelector(
    (state) =>
      state.trackViewer.renderTrackGeojson ?? state.trackViewer.trackGeojson,
  );

  const hasRecording = useAppSelector(
    (state) =>
      state.gpsRecorder.points.length > 0 ||
      (state.gpsRecorder.status?.recording ?? false),
  );

  // A route, or its tool open (map clicks add points).
  const showRoutePlanner = useAppSelector(
    (state) =>
      state.routePlanner.points.length > 0 ||
      activeMapToolSelector(state) === 'route-planner',
  );

  const hasWeather = useAppSelector(
    (state) => state.main.selection?.type === 'weather',
  );

  // A layer of its own (`n`), drawn while on.
  const notesOn = useAppSelector((state) => state.map.layers.includes('n'));

  // Its rings and eye go with the layer, not with the features.
  const viewshedOn = useAppSelector((state) => state.map.layers.includes('v'));

  // Its frames are drawn among the maps; this keeps which.
  const radarOn = useAppSelector((state) =>
    state.map.layers.includes(RADAR_LAYER),
  );

  // The marks belong to the open panel.
  const hasPanorama = useAppSelector(
    (state) =>
      state.panorama.viewpoint !== null && isToolOpen(state, 'panorama'),
  );

  const selectingArea = useAppSelector(
    (state) => pickingModeSelector(state) === 'map-area',
  );

  const photosOn = useAppSelector((state) => state.map.layers.includes('I'));

  useEffect(() => {
    if (!map) {
      return;
    }

    // A style rebuilt whole drops the images added at runtime.
    const onMissing = ({ id }: { id: string }) => {
      restoreMarkerImage(map, id);

      restoreLabelBox(map, id);

      restoreSvgImage(map, id);
    };

    map.on('styleimagemissing', onMissing);

    return () => {
      map.off('styleimagemissing', onMissing);
    };
  }, [map]);

  return (
    <>
      <Shown id="objects">{hasObjects && <ObjectsResult />}</Shown>

      {chartOpacity > 0 && <ElevationChartActivePoint opacity={chartOpacity} />}

      {/* A search result's too, so not hidden with the objects. */}
      {showResults && <TerrainOverlayResult />}

      <Shown id="route">{showRoutePlanner && <RoutePlannerResult />}</Shown>

      <Shown id="tracking">
        <TrackingResult />
      </Shown>

      {selectingArea && <MapAreaSelectionResult />}

      {showResults && hasPanorama && <PanoramaResult />}

      <Shown id="gps-recorder">{hasRecording && <GpsRecorderResult />}</Shown>

      {showResults && hasWeather && <WeatherResult />}

      <Shown id="data">
        {trackGeojson && <DataViewerResult trackGeojson={trackGeojson} />}
      </Shown>

      {/* Hides its results itself, not the one pointed at in the list. */}
      {showResults && <SearchResults />}

      <Shown id="changesets">
        <ChangesetsResult />

        {hasChangesetDiff && <ChangesetDiffResult />}
      </Shown>

      <Shown id="I">{photosOn && <GalleryLayer />}</Shown>

      <Shown id="n">{notesOn && <OsmNotesLayer />}</Shown>

      <Shown id="w">
        <WikiLayer />
      </Shown>

      <Shown id="A">
        <EventsLayer />
      </Shown>

      {viewshedOn && <ViewshedLayer />}

      {radarOn && <RadarLayer />}

      <Tools />

      <PickingModes />

      {/* Outside the results: it hides itself with the features. */}
      <LocationResult />

      {/* Outside the results too. */}
      <GalleryResult />
    </>
  );
}
