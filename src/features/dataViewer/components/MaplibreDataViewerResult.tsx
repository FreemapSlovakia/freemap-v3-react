import { selectFeature } from '@app/store/actions.js';
import { selectingModeSelector } from '@app/store/selectors.js';
import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { ColorizedRunLayer } from '@features/map/maplibre/overlays/ColorizedRunLayer.js';
import { markerImageId } from '@features/map/maplibre/overlays/markerImages.js';
import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import {
  availableColorizer,
  NO_DATA_COLOR,
  NO_DATA_OPACITY,
} from '@shared/colorizers/colorize.js';
import { colorizedRuns } from '@shared/colorizers/colorizedRuns.js';
import { colorizers } from '@shared/colorizers/index.js';
import { useUnlockedColorizingMode } from '@shared/colorizers/premiumColorize.js';
import { useZoomColorize } from '@shared/colorizers/useZoomColorize.js';
import type { MarkerIconProps } from '@shared/components/MarkerIcon.js';
import { formatDistance } from '@shared/distanceFormatter.js';
import { iconContentProps, useFaIconsLoaded } from '@shared/drawingIcons.js';
import { featureLabel } from '@shared/featureProperties.js';
import {
  HALO_COLOR,
  HALO_OPACITY,
  HALO_WIDTH,
  SELECTION_COLOR,
} from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDateTimeFormat } from '@shared/hooks/useDateTimeFormat.js';
import { useLabelsZoomedIn } from '@shared/hooks/useLabelsZoomedIn.js';
import { labelTooltipMode } from '@shared/labelVisibility.js';
import {
  lineStyleFromProperties,
  pointStyleFromProperties,
} from '@shared/styleFromProperties.js';
import { Layer, Source } from '@vis.gl/react-maplibre';
import type { FeatureCollection } from 'geojson';
import type { ExpressionSpecification } from 'maplibre-gl';
import { type ReactElement, useCallback, useMemo } from 'react';
import { FaFlag, FaPlay, FaStop } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useEditedParts } from '../hooks/useEditedParts.js';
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
import { lineParts } from '../trackLineParts.js';
import { trackLineFeatures } from '../trackSelection.js';
import { MaplibreFeatureMover } from './MaplibreFeatureMover.js';
import { MaplibreVertexHandles } from './MaplibreVertexHandles.js';

const SOURCE = 'fm-data-viewer';

const COLORIZE_SOURCE = 'fm-data-viewer-colorize';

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

const isColorized: ExpressionSpecification = [
  'boolean',
  ['get', 'colorized'],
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

  const colorizeTrackBy = useUnlockedColorizingMode(
    useAppSelector((state) => state.trackViewer.colorizeTrackBy),
  );

  const zoom = useAppSelector((state) => state.map.zoom);

  // Memoized so the per-zoom colorize cache survives across renders; with the
  // feature each part is of.
  const [lineFeatures, lineFeatureIndices] = useMemo(() => {
    const parts = trackLineFeatures(trackGeojson).flatMap(
      ({ feature, index }) =>
        lineParts(feature).map((part) => ({ part, index })),
    );

    return [parts.map(({ part }) => part), parts.map(({ index }) => index)];
  }, [trackGeojson]);

  // A mode with nothing to say about these lines leaves the plain styled line,
  // as in Leaflet.
  const activeColorizer = availableColorizer(
    colorizeTrackBy ? colorizers[colorizeTrackBy] : null,
    lineFeatures,
  );

  const colorizedPositions = useZoomColorize(
    activeColorizer,
    lineFeatures,
    zoom,
  );

  // A feature counts as colorized by the runs drawn for it; one the mode has
  // nothing to say about keeps its own style, its no-data stretches undrawn.
  const [colorized, colorizedFeatures] = useMemo(() => {
    if (!activeColorizer) {
      return [null, new Set<number>()];
    }

    const { runs, noData } = colorizedRuns(
      colorizedPositions,
      activeColorizer.palette,
    );

    const features = new Set(
      runs.map(({ index }) => lineFeatureIndices[index]!),
    );

    return [
      {
        runs,
        noData: {
          ...noData,
          features: noData.features.filter(({ properties }) =>
            features.has(lineFeatureIndices[properties.index]!),
          ),
        },
      },
      features,
    ];
  }, [activeColorizer, colorizedPositions, lineFeatureIndices]);

  const editedParts = useEditedParts();

  const interactive = useAppSelector(selectingModeSelector);

  const selection = useAppSelector((state) => state.main.selection);

  const selectedIndex =
    selection?.type === 'feature' || selection?.type === 'vertex'
      ? selection.id
      : undefined;

  const transforming = useAppSelector(
    (state) => state.trackViewer.transforming,
  );

  // The stored feature, not the densified render copy, as it is transformed.
  const transformed = useAppSelector((state) =>
    transforming && selectedIndex !== undefined
      ? state.trackViewer.trackGeojson?.features[selectedIndex]
      : undefined,
  );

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
      colorized: colorizedFeatures,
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
    colorizedFeatures,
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

  useTerrainRestyle(`${COLORIZE_SOURCE}/no-data`, String(featuresOpacity));

  const layer = (suffix: string) => `${SOURCE}/${suffix}`;

  const strokeOpacity: ExpressionSpecification = [
    '*',
    featuresOpacity,
    ['coalesce', ['get', 'opacity'], 1],
  ];

  return (
    <>
      <PointsOverlay
        id={SOURCE}
        data={data}
        interactive={interactive && !transforming}
        onClick={handleClick}
        hitLayers={[layer('fill'), layer('hit')]}
      >
        <Layer
          id={layer('halo')}
          source={SOURCE}
          type="line"
          beforeId={SLOTS.halo}
          // A colorized line's colors are the mode's: unselected, it wears a
          // white casing to stay legible over the map.
          filter={[
            'any',
            ['all', kindIs('line', 'area'), ['any', isSelected, isColorized]],
            kindIs('halo'),
          ]}
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          paint={{
            'line-color': [
              'case',
              ['any', isSelected, kindIs('halo')],
              SELECTION_COLOR,
              HALO_COLOR,
            ],
            'line-width': ['+', ['get', 'width'], HALO_WIDTH],
            'line-opacity': HALO_OPACITY * featuresOpacity,
          }}
        />

        <Layer
          id={layer('fill')}
          source={SOURCE}
          type="fill"
          beforeId={SLOTS.lines}
          filter={['all', kindIs('area'), ['!', isColorized]]}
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
          filter={['all', kindIs('line', 'area'), ['!', isColorized]]}
          layout={{ 'line-cap': ['get', 'cap'], 'line-join': ['get', 'join'] }}
          paint={{
            'line-color': ['get', 'color'],
            'line-width': ['get', 'width'],
            'line-opacity': strokeOpacity,
            'line-dasharray': [
              'coalesce',
              ['get', 'dash'],
              ['literal', [1, 0]],
            ],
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

      <MaplibreVertexHandles parts={editedParts} />

      {transforming &&
        transformed &&
        selectedIndex !== undefined &&
        !window.fmEmbedded && (
          <MaplibreFeatureMover
            index={selectedIndex}
            feature={transformed}
            weight={
              lineStyleFromProperties(
                transformed.properties,
                transformed.geometry.type === 'Polygon' ||
                  transformed.geometry.type === 'MultiPolygon',
              ).width ?? defaultStyle.width
            }
            op={transforming}
          />
        )}

      {colorized && (
        <Source
          id={`${COLORIZE_SOURCE}/no-data`}
          type="geojson"
          data={colorized.noData}
        >
          <Layer
            id={`${COLORIZE_SOURCE}/no-data`}
            type="line"
            beforeId={SLOTS.lines}
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{
              'line-color': NO_DATA_COLOR,
              'line-width': 4,
              'line-opacity': NO_DATA_OPACITY * featuresOpacity,
            }}
          />
        </Source>
      )}

      {/* A layer per line, as a gradient is one per layer. TODO hundreds of
          colorized lines make hundreds of layers, each rebuilt per zoom. */}
      {colorized?.runs.map((run) => (
        <ColorizedRunLayer
          key={run.index}
          id={`${COLORIZE_SOURCE}/${run.index}`}
          run={run}
          // The hotline's weight.
          width={6}
          opacity={featuresOpacity}
        />
      ))}
    </>
  );
}
