import { selectFeature } from '@app/store/actions.js';
import { selectingModeSelector } from '@app/store/selectors.js';
import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { markerImageId } from '@features/map/maplibre/overlays/markerImages.js';
import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import type { MarkerIconProps } from '@shared/components/MarkerIcon.js';
import { formatDistance } from '@shared/distanceFormatter.js';
import { iconContentProps, useFaIconsLoaded } from '@shared/drawingIcons.js';
import { featureLabel } from '@shared/featureProperties.js';
import { HALO_OPACITY, HALO_WIDTH, SELECTION_COLOR } from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDateTimeFormat } from '@shared/hooks/useDateTimeFormat.js';
import { useLabelsZoomedIn } from '@shared/hooks/useLabelsZoomedIn.js';
import { labelTooltipMode } from '@shared/labelVisibility.js';
import { pointStyleFromProperties } from '@shared/styleFromProperties.js';
import { Layer } from '@vis.gl/react-maplibre';
import type { FeatureCollection } from 'geojson';
import type { ExpressionSpecification } from 'maplibre-gl';
import { type ReactElement, useCallback, useMemo } from 'react';
import { FaFlag, FaPlay, FaStop } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useStartFinishPoints } from '../hooks/useStartFinishPoints.js';
import {
  dataViewerFeatures,
  featureId,
  parseFeatureId,
} from '../model/dataViewerFeatures.js';
import {
  lineEntries,
  type PointEntry,
  polygonAndPointEntries,
} from '../model/renderEntries.js';
import { featureCategoryColors } from '../propertyColorize.js';

const SOURCE = 'fm-data-viewer';

const START_COLOR = '#409a40';

const FINISH_COLOR = '#d9534f';

const START_ICON = <FaPlay color={START_COLOR} />;

const FINISH_ICON = <FaStop color={FINISH_COLOR} />;

const kindIs = (...kinds: string[]): ExpressionSpecification => [
  'in',
  ['get', 'kind'],
  ['literal', kinds],
];

const isSelected: ExpressionSpecification = [
  'boolean',
  ['get', 'selected'],
  false,
];

/** `DataViewerResult` on the MapLibre map: drawing and selecting; editing is step 7. */
export default function MaplibreDataViewerResult({
  trackGeojson,
}: {
  trackGeojson: FeatureCollection;
}): ReactElement {
  const language = useAppSelector((state) => state.l10n.language);

  const defaultStyle = useAppSelector(
    (state) => state.trackViewerSettings.style,
  );

  const colorizeByProperty = useAppSelector(
    (state) => state.trackViewer.colorizeByProperty,
  );

  const featureColors = useMemo(
    () =>
      colorizeByProperty &&
      featureCategoryColors(trackGeojson.features, colorizeByProperty),
    [trackGeojson, colorizeByProperty],
  );

  const interactive = useAppSelector(selectingModeSelector);

  const selection = useAppSelector((state) => state.main.selection);

  const selectedIndex =
    selection?.type === 'feature' || selection?.type === 'vertex'
      ? selection.id
      : undefined;

  const selectedHole =
    selection?.type === 'feature' && selection.part
      ? selection.part
      : undefined;

  const labelVisibility = useAppSelector(
    (state) => state.trackViewerSettings.labelVisibility,
  );

  const labelsZoomedIn = useLabelsZoomedIn(
    useAppSelector((state) => state.trackViewerSettings.labelMinZoom),
  );

  const labels = useMemo(
    () =>
      trackGeojson.features.map((feature) =>
        featureLabel(feature, { locale: language }),
      ),
    [trackGeojson, language],
  );

  const lines = useMemo(
    () => lineEntries(trackGeojson, defaultStyle, featureColors),
    [trackGeojson, defaultStyle, featureColors],
  );

  const [polygons, points] = useMemo(
    () => polygonAndPointEntries(trackGeojson, defaultStyle, featureColors),
    [trackGeojson, defaultStyle, featureColors],
  );

  // Font Awesome icons resolve once their set has loaded.
  const iconsLoaded = useFaIconsLoaded(
    points.some(({ properties }) =>
      String(pointStyleFromProperties(properties).icon ?? '').startsWith('fa:'),
    ),
  );

  const [startPoints, finishPoints] = useStartFinishPoints();

  const timeFormat = useDateTimeFormat({ hour: 'numeric', minute: '2-digit' });

  const data = useMemo((): PointCollection => {
    // As `WaypointMarker`: its own style, the track viewer's default for the
    // rest; an imported one with no icon wears the flag.
    const waypointLook = ({
      properties,
      featureIndex,
    }: PointEntry): MarkerIconProps => {
      const style = pointStyleFromProperties(properties);

      const content = iconContentProps(style.icon, iconsLoaded);

      const color =
        featureColors?.[featureIndex] ?? style.color ?? defaultStyle.color;

      const flag =
        !(content.poi ?? content.iconSvg ?? content.label) &&
        properties?.['fm:kind'] !== undefined;

      return {
        color,
        markerType: style.markerType ?? defaultStyle.markerType,
        ...(flag ? { faIcon: <FaFlag color={color} /> } : content),
      };
    };

    const collection = dataViewerFeatures({
      lines,
      polygons,
      points,
      labels,
      labelModeOf: (featureIndex) =>
        labelTooltipMode(
          labelVisibility,
          featureIndex === selectedIndex,
          labelsZoomedIn,
        ),
      selectedIndex,
      selectedHole,
      waypointLook,
    });

    const validTime = (time: Date | undefined) =>
      time && !Number.isNaN(new Date(time).getTime())
        ? timeFormat.format(new Date(time))
        : undefined;

    const endpoint = (
      p: (typeof startPoints)[number],
      color: string,
      faIcon: ReactElement,
      text: string | undefined,
    ) => {
      const icon = markerImageId({ color, faIcon });

      return icon
        ? [
            {
              type: 'Feature' as const,
              geometry: { type: 'Point' as const, coordinates: [p.lon, p.lat] },
              properties: {
                id: featureId(p.featureIndex),
                icon,
                shape: 'pin' as const,
                ...(text && {
                  labelMode: 'permanent' as const,
                  labelText: text,
                }),
              },
            },
          ]
        : [];
    };

    return {
      type: 'FeatureCollection',
      features: [
        ...collection.features,
        ...startPoints.flatMap((p) =>
          endpoint(p, START_COLOR, START_ICON, validTime(p.startTime)),
        ),
        ...finishPoints.flatMap((p) =>
          endpoint(
            p,
            FINISH_COLOR,
            FINISH_ICON,
            [validTime(p.finishTime), formatDistance(p.length, language)]
              .filter(Boolean)
              .join(', '),
          ),
        ),
      ],
    };
  }, [
    lines,
    polygons,
    points,
    labels,
    labelVisibility,
    labelsZoomedIn,
    selectedIndex,
    selectedHole,
    featureColors,
    defaultStyle,
    startPoints,
    finishPoints,
    timeFormat,
    language,
    iconsLoaded,
  ]);

  const dispatch = useDispatch();

  // Clicking a feature gives it its own toolbar; a line also becomes the one
  // the chart acts on (`dataViewerSelectProcessor`).
  const handleClick = useCallback(
    (id: string) => {
      const { featureIndex, part } = parseFeatureId(id);

      dispatch(selectFeature({ type: 'feature', id: featureIndex, part }));

      dispatch(drawingMeasure({}));
    },
    [dispatch],
  );

  const featuresOpacity = useAppSelector((state) => state.map.featuresOpacity);

  useTerrainRestyle(SOURCE, String(featuresOpacity));

  const layer = (suffix: string) => `${SOURCE}/${suffix}`;

  const strokeOpacity: ExpressionSpecification = [
    '*',
    featuresOpacity,
    ['coalesce', ['get', 'opacity'], 1],
  ];

  return (
    <PointsOverlay
      id={SOURCE}
      data={data}
      interactive={interactive}
      onClick={handleClick}
      hitLayers={[layer('fill'), layer('hit')]}
    >
      <Layer
        id={layer('halo')}
        source={SOURCE}
        type="line"
        beforeId={SLOTS.halo}
        filter={[
          'any',
          ['all', kindIs('line', 'area'), isSelected],
          kindIs('halo'),
        ]}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{
          'line-color': SELECTION_COLOR,
          'line-width': ['+', ['get', 'width'], HALO_WIDTH],
          'line-opacity': HALO_OPACITY * featuresOpacity,
        }}
      />

      <Layer
        id={layer('fill')}
        source={SOURCE}
        type="fill"
        beforeId={SLOTS.lines}
        filter={kindIs('area')}
        paint={{
          'fill-color': ['get', 'fill'],
          'fill-opacity': ['*', featuresOpacity, ['get', 'fillOpacity']],
        }}
      />

      <Layer
        id={layer('lines')}
        source={SOURCE}
        type="line"
        beforeId={SLOTS.lines}
        filter={kindIs('line', 'area')}
        layout={{ 'line-cap': ['get', 'cap'], 'line-join': ['get', 'join'] }}
        paint={{
          'line-color': ['get', 'color'],
          'line-width': ['get', 'width'],
          'line-opacity': strokeOpacity,
          'line-dasharray': ['coalesce', ['get', 'dash'], ['literal', [1, 0]]],
        }}
      />

      {/* A thin line, or a hole's outline, takes a click within 4 px of it. */}
      <Layer
        id={layer('hit')}
        source={SOURCE}
        type="line"
        beforeId={SLOTS.lines}
        filter={[
          'all',
          ['==', ['geometry-type'], 'LineString'],
          kindIs('line', 'hole', 'halo'),
        ]}
        paint={{
          'line-width': ['+', ['coalesce', ['get', 'width'], 4], 8],
          'line-opacity': 0,
        }}
      />
    </PointsOverlay>
  );
}
