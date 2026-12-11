import { selectingModeSelector } from '@app/store/selectors.js';
import {
  type PointCollection,
  type PointProps,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import { HALO_OPACITY, HALO_WIDTH, SELECTION_COLOR } from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { Layer, Source } from '@vis.gl/react-maplibre';
import type { Feature, Geometry } from 'geojson';
import type { ExpressionSpecification } from 'maplibre-gl';
import { type ReactElement, useCallback, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import {
  currentVersion,
  DIFF_COLORS,
  type DiffElement,
  elementKey,
  hasMoved,
  isIndirect,
  isTagged,
  type LatLon,
} from '../model/changesetDiff.js';
import { changesetElementSelect } from '../model/inspection.js';
import { selectedDiffElementSelector } from '../model/selectors.js';

const OLD_COLOR = '#707070';

const SOURCE = 'fm-changeset-diff';

type DiffProps = PointProps & {
  /** Where a modified element was. */
  old?: boolean;
  deleted?: boolean;
  color?: string;
  width?: number;
  radius: number;
};

const toLonLat = ([lat, lon]: LatLon) => [lon, lat];

function geometryOf(
  element: DiffElement,
  coords: LatLon[] | undefined,
): Geometry | null {
  if (!coords?.length) {
    return null;
  }

  return element.type === 'way'
    ? { type: 'LineString', coordinates: coords.map(toLonLat) }
    : { type: 'Point', coordinates: toLonLat(coords[0]!) };
}

/**
 * The diff as `ChangesetDiffResult` draws it: where a modified element was
 * (`old`), under where it is now, coloured by the action; the untagged
 * vertices of a created way left out, as the way says them.
 */
export function changesetDiffFeatures(diff: DiffElement[]): PointCollection {
  const shown = diff.filter(
    (element) =>
      element.type === 'way' ||
      (element.type === 'node' &&
        (element.action !== 'create' || isTagged(element))),
  );

  const features: Feature<Geometry, DiffProps>[] = [];

  for (const element of shown.filter(hasMoved)) {
    const geometry = geometryOf(element, element.old?.coords);

    if (geometry) {
      features.push({
        type: 'Feature',
        geometry,
        properties: {
          id: elementKey(element),
          shape: 'none',
          old: true,
          radius: isTagged(element) ? 5 : 2,
        },
      });
    }
  }

  for (const element of shown) {
    const geometry = geometryOf(element, currentVersion(element)?.coords);

    if (geometry) {
      features.push({
        type: 'Feature',
        geometry,
        properties: {
          id: elementKey(element),
          shape: 'none',
          color: DIFF_COLORS[element.action],
          width: element.action === 'modify' && isIndirect(element) ? 3 : 4,
          radius: isTagged(element) ? 6 : 3,
          ...(element.action === 'delete' && { deleted: true }),
        },
      });
    }
  }

  return { type: 'FeatureCollection', features };
}

const isLine: ExpressionSpecification = ['==', ['geometry-type'], 'LineString'];

const isPoint: ExpressionSpecification = ['==', ['geometry-type'], 'Point'];

const isOld: ExpressionSpecification = ['boolean', ['get', 'old'], false];

const isDeleted: ExpressionSpecification = [
  'boolean',
  ['get', 'deleted'],
  false,
];

/** `ChangesetDiffResult` on the MapLibre map. */
export default function MaplibreChangesetDiffResult(): ReactElement | null {
  const diff = useAppSelector(
    (state) => state.changesetInspector.inspected?.diff,
  );

  // Not while a map-click tool takes the clicks.
  const interactive = useAppSelector(selectingModeSelector);

  const featuresOpacity = useAppSelector((state) => state.map.featuresOpacity);

  const dispatch = useDispatch();

  const data = useMemo(() => changesetDiffFeatures(diff ?? []), [diff]);

  useTerrainRestyle(SOURCE, String(featuresOpacity));

  const handleClick = useCallback(
    (id: string) => {
      const element = diff?.find((e) => elementKey(e) === id);

      if (element) {
        dispatch(changesetElementSelect(element));
      }
    },
    [diff, dispatch],
  );

  if (!diff) {
    return null;
  }

  const layer = (suffix: string) => `${SOURCE}/${suffix}`;

  return (
    <>
      <SelectedHalo />

      <PointsOverlay
        id={SOURCE}
        data={data}
        interactive={interactive}
        onClick={handleClick}
        hitLayers={[
          layer('old-ways'),
          layer('old-nodes'),
          layer('ways'),
          layer('deleted-ways'),
          layer('nodes'),
          layer('hit'),
        ]}
      >
        <Layer
          id={layer('old-ways')}
          source={SOURCE}
          type="line"
          beforeId={SLOTS.lines}
          filter={['all', isLine, isOld]}
          paint={{
            'line-color': OLD_COLOR,
            'line-width': 3,
            'line-opacity': featuresOpacity,
            // Leaflet's `4 6` in widths.
            'line-dasharray': [4 / 3, 6 / 3],
          }}
        />

        <Layer
          id={layer('old-nodes')}
          source={SOURCE}
          type="circle"
          beforeId={SLOTS.lines}
          filter={['all', isPoint, isOld]}
          paint={{
            'circle-radius': ['get', 'radius'],
            'circle-color': OLD_COLOR,
            'circle-opacity': 0.5 * featuresOpacity,
            'circle-stroke-color': OLD_COLOR,
            'circle-stroke-width': 1.5,
            'circle-stroke-opacity': featuresOpacity,
          }}
        />

        <Layer
          id={layer('ways')}
          source={SOURCE}
          type="line"
          beforeId={SLOTS.lines}
          filter={['all', isLine, ['!', isOld], ['!', isDeleted]]}
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          paint={{
            'line-color': ['get', 'color'],
            'line-width': ['get', 'width'],
            'line-opacity': featuresOpacity,
          }}
        />

        <Layer
          id={layer('deleted-ways')}
          source={SOURCE}
          type="line"
          beforeId={SLOTS.lines}
          filter={['all', isLine, isDeleted]}
          paint={{
            'line-color': ['get', 'color'],
            'line-width': ['get', 'width'],
            'line-opacity': featuresOpacity,
            // Leaflet's `6 6` in widths.
            'line-dasharray': [1.5, 1.5],
          }}
        />

        {/* As Leaflet's canvas takes a click 6 px off a line. */}
        <Layer
          id={layer('hit')}
          source={SOURCE}
          type="line"
          beforeId={SLOTS.lines}
          filter={isLine}
          paint={{ 'line-width': 16, 'line-opacity': 0 }}
        />

        <Layer
          id={layer('nodes')}
          source={SOURCE}
          type="circle"
          beforeId={SLOTS.lines}
          filter={['all', isPoint, ['!', isOld]]}
          paint={{
            'circle-radius': ['get', 'radius'],
            'circle-color': ['get', 'color'],
            'circle-opacity': featuresOpacity,
            'circle-stroke-color': '#fff',
            'circle-stroke-width': 1.5,
            'circle-stroke-opacity': featuresOpacity,
          }}
        />
      </PointsOverlay>
    </>
  );
}

/**
 * The selected element's ring, a source of its own: a selection redraws this,
 * not the thousands of elements a changeset may hold.
 */
function SelectedHalo(): ReactElement | null {
  const element = useAppSelector(selectedDiffElementSelector);

  const featuresOpacity = useAppSelector((state) => state.map.featuresOpacity);

  const geometry =
    element && geometryOf(element, currentVersion(element)?.coords);

  if (!geometry) {
    return null;
  }

  const opacity = HALO_OPACITY * featuresOpacity;

  return (
    <Source
      id={`${SOURCE}-halo`}
      type="geojson"
      data={{ type: 'Feature', properties: {}, geometry }}
    >
      {/* Both kept, each to its geometry: swapping them as the selection
          changes kind left the circles on the way's vertices. */}
      <Layer
        id={`${SOURCE}-halo/line`}
        type="line"
        beforeId={SLOTS.halo}
        filter={isLine}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{
          'line-color': SELECTION_COLOR,
          'line-width': 4 + HALO_WIDTH,
          'line-opacity': opacity,
        }}
      />

      <Layer
        id={`${SOURCE}-halo/point`}
        type="circle"
        beforeId={SLOTS.halo}
        filter={isPoint}
        paint={{
          'circle-radius': 6 + HALO_WIDTH / 2,
          'circle-color': SELECTION_COLOR,
          'circle-opacity': opacity,
        }}
      />
    </Source>
  );
}
