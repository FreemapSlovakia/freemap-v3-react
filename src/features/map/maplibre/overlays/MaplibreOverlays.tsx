import { selectFeature } from '@app/store/actions.js';
import { selectingModeSelector } from '@app/store/selectors.js';
import { MaplibreLocationResult } from '@features/location/components/MaplibreLocationResult.js';
import { MaplibreObjectsResult } from '@features/objects/components/MaplibreObjectsResult.js';
import { MaplibreSearchResults } from '@features/search/components/MaplibreSearchResults.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useMap } from '@vis.gl/react-maplibre';
import type { MapMouseEvent } from 'maplibre-gl';
import { type ReactElement, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { restoreLabelBoxes } from './labelBox.js';
import { restoreMarkerImages } from './markerImages.js';
import { hitsInteractiveOverlay } from './overlayInteraction.js';
import { restoreSvgImages } from './rasterizeSvg.js';

/** The features drawn over the maps, as Leaflet's `Results` and `SelectionTool`. */
export function MaplibreOverlays(): ReactElement {
  const map = useMap().current?.getMap();

  const dispatch = useDispatch();

  // Faded to nothing, not drawn.
  const showResults = useAppSelector((state) => state.map.featuresOpacity > 0);

  const hasObjects = useAppSelector(
    (state) => state.objects.objects.length > 0,
  );

  // As Leaflet mounts `SelectionTool`: not in a picking mode, a map-click tool
  // or embedded; and transforming a feature ends by its toolbar alone.
  const selectionActive = useAppSelector(
    (state) =>
      selectingModeSelector(state) &&
      Boolean(state.main.selection) &&
      !state.trackViewer.transforming,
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

  useEffect(() => {
    if (!map || !selectionActive) {
      return;
    }

    const onClick = (e: MapMouseEvent) => {
      if (!window.preventMapClick && !hitsInteractiveOverlay(map, e.point)) {
        dispatch(selectFeature(null));
      }
    };

    map.on('click', onClick);

    return () => {
      map.off('click', onClick);
    };
  }, [map, selectionActive, dispatch]);

  return (
    <>
      {showResults && hasObjects && <MaplibreObjectsResult />}

      {showResults && <MaplibreSearchResults />}

      {/* Outside the results, as in Leaflet: the features opacity fades it. */}
      <MaplibreLocationResult />
    </>
  );
}
