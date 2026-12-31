import { selectFeature } from '@app/store/actions.js';
import {
  selectedFeatureIndexSelector,
  selectingModeSelector,
} from '@app/store/selectors.js';
import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { RANGE_LAYER } from '@features/elevationChart/rangeLayer.js';
import { ColorizedNoDataLayer } from '@features/map/maplibre/overlays/ColorizedNoDataLayer.js';
import { ColorizedRunLayer } from '@features/map/maplibre/overlays/ColorizedRunLayer.js';
import { useFeatureDrag } from '@features/map/maplibre/overlays/featureDrag.js';
import { useLayerOrder } from '@features/map/maplibre/overlays/layerOrder.js';
import { MapPin } from '@features/map/maplibre/overlays/MapPin.js';
import {
  markerIconOffset,
  markerImageId,
} from '@features/map/maplibre/overlays/markerImages.js';
import type { LatLng } from '@features/map/maplibre/overlays/overlayInteraction.js';
import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { bandSlot, SLOTS } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import { useFeatureOpacity } from '@features/mapSettings/featureOpacity.js';
import { availableColorizer } from '@shared/colorizers/colorize.js';
import { colorizedRuns } from '@shared/colorizers/colorizedRuns.js';
import { colorizers } from '@shared/colorizers/index.js';
import { useUnlockedColorizingMode } from '@shared/colorizers/premiumColorize.js';
import { useZoomColorize } from '@shared/colorizers/useZoomColorize.js';
import type { MarkerIconProps } from '@shared/components/MarkerIcon.js';
import { formatDistance } from '@shared/distanceFormatter.js';
import { iconContentProps, useFaIconsLoaded } from '@shared/drawingIcons.js';
import { featureLabel } from '@shared/featureProperties.js';
import { wrapLon } from '@shared/geoutils.js';
import {
  HALO_COLOR,
  HALO_OPACITY,
  HALO_WIDTH,
  SECOND_SELECTION_COLOR,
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
import type { LatLon } from '@shared/types/common.js';
import { Layer, Source } from '@vis.gl/react-maplibre';
import type { FeatureCollection, LineString, Position } from 'geojson';
import type {
  ExpressionSpecification,
  LineLayerSpecification,
} from 'maplibre-gl';
import {
  Fragment,
  type ReactElement,
  useCallback,
  useMemo,
  useState,
} from 'react';
import { FaFlag, FaPlay, FaStop } from 'react-icons/fa';
import { RiScissorsFill } from 'react-icons/ri';
import { useDispatch } from 'react-redux';
import { useEditedParts } from '../hooks/useEditedParts.js';
import { useStartFinishPoints } from '../hooks/useStartFinishPoints.js';
import { useTrackJoin } from '../hooks/useTrackJoin.js';
import { useTrackSplit } from '../hooks/useTrackSplit.js';
import { dataViewerMoveVertex } from '../model/actions.js';
import {
  DATA_VIEWER_SOURCE,
  dataViewerFeatures,
  featureId,
  ownShape,
  parseFeatureId,
  storedLinesOf,
} from '../model/dataViewerFeatures.js';
import {
  lineEntries,
  type PointEntry,
  polygonAndPointEntries,
} from '../model/renderEntries.js';
import { SHAPE_LEVELS, shapeLevels } from '../model/shapeLevels.js';
import { featureCategoryColors } from '../propertyColorize.js';
import { lineParts } from '../trackLineParts.js';
import { resolveActiveTrack, trackLineFeatures } from '../trackSelection.js';
import { FeatureMover } from './FeatureMover.js';
import { JoinEnds } from './JoinEnds.js';
import { VertexHandles } from './VertexHandles.js';

const SOURCE = DATA_VIEWER_SOURCE;

const COLORIZE_SOURCE = 'fm-data-viewer-colorize';

const LINES_SLOT = bandSlot('data', 'lines');

/** How wide a colorized line is drawn, whatever its own width. */
const COLORIZED_WIDTH = 6;

/** The layers of a colorized line, its casing first. */
const colorizedLayers = (featureIndex: number) => ({
  casing: `${COLORIZE_SOURCE}/casing-${featureIndex}`,
  noData: `${COLORIZE_SOURCE}/no-data-${featureIndex}`,
});

const runLayer = (index: number) => `${COLORIZE_SOURCE}/${index}`;

const MODE_HALO_SOURCE = 'fm-data-viewer-mode-halos';

const DRAG_SOURCE = 'fm-data-viewer-drag';

/** Ends a start or finish pin's id: it selects its track, but no mode takes it. */
const PIN = ':pin';

const START_COLOR = '#409a40';

const FINISH_COLOR = '#d9534f';

const START_ICON = <FaPlay color={START_COLOR} />;

const FINISH_ICON = <FaStop color={FINISH_COLOR} />;

const kindIs = (...kinds: string[]): ExpressionSpecification => [
  'in',
  ['get', 'kind'],
  ['literal', kinds],
];

const LEVELS = Array.from({ length: SHAPE_LEVELS }, (_, level) => level);

const isAtLevel = (level: number): ExpressionSpecification => [
  '==',
  ['get', 'level'],
  level,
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

export default function DataViewerResult({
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

  // A mode with nothing to say about these lines leaves the plain styled line.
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

    const byFeature = Map.groupBy(
      runs,
      ({ index }) => lineFeatureIndices[index]!,
    );

    const gaps = Map.groupBy(
      noData.features,
      ({ properties }) => lineFeatureIndices[properties.index]!,
    );

    return [
      [...byFeature].map(([featureIndex, runs]) => ({
        featureIndex,
        runs,
        noData: { ...noData, features: gaps.get(featureIndex) ?? [] },
      })),
      new Set(byFeature.keys()),
    ];
  }, [activeColorizer, colorizedPositions, lineFeatureIndices]);

  const editedParts = useEditedParts();

  const interactive = useAppSelector(selectingModeSelector);

  const selection = useAppSelector((state) => state.main.selection);

  const selectedIndex = useAppSelector(selectedFeatureIndexSelector);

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

  const levels = useMemo(
    () => shapeLevels(lines, polygons, selectedIndex, colorizedFeatures),
    [lines, polygons, selectedIndex, colorizedFeatures],
  );

  // A selected point being dragged leaves the data while the drag lasts, drawn
  // from a source of its own, so a move doesn't rebuild all of it; the store
  // hears the drop.
  const [dragged, setDragged] = useState<{
    featureIndex: number;
    icon: string;
    shape: string;
    at: LatLon;
  } | null>(null);

  const draggedIndex = dragged?.featureIndex;

  const shownPoints = useMemo(
    () =>
      draggedIndex === undefined
        ? points
        : points.filter(
            (point) => !point.movable || point.featureIndex !== draggedIndex,
          ),
    [points, draggedIndex],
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
    // Its own style, the track viewer's default for the rest; an imported one
    // with no icon wears the flag.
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
      points: shownPoints,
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
      levels,
      waypointLook,
    });

    const formatTime = (time: Date | undefined) =>
      time && timeFormat.format(time);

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
                id: `${featureId(p.featureIndex)}${PIN}`,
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
        // Under the waypoints.
        ...startPoints.flatMap((p) =>
          endpoint(p, START_COLOR, START_ICON, formatTime(p.startTime)),
        ),
        ...finishPoints.flatMap((p) =>
          endpoint(
            p,
            FINISH_COLOR,
            FINISH_ICON,
            [formatTime(p.finishTime), formatDistance(p.length, language)]
              .filter(Boolean)
              .join(', '),
          ),
        ),
        ...collection.features,
      ],
    };
  }, [
    lines,
    polygons,
    shownPoints,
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
    levels,
  ]);

  const dispatch = useDispatch();

  // Only the selected point drags, and not when embedded.
  useFeatureDrag({
    layers: [`${SOURCE}/markers`],
    enabled: !window.fmEmbedded,
    canDrag: (id) => {
      const { featureIndex } = parseFeatureId(id);

      return (
        featureIndex === selectedIndex &&
        points.some((p) => p.movable && p.featureIndex === featureIndex)
      );
    },
    skipSnap: (id, feature) =>
      ownShape(parseFeatureId(id).featureIndex)(feature),
    onStart: (id, from) => {
      const marker = data.features.find(
        ({ properties }) => properties.id === id && properties.icon,
      )?.properties;

      if (marker?.icon) {
        setDragged({
          featureIndex: parseFeatureId(id).featureIndex,
          icon: marker.icon,
          shape: marker.shape,
          at: from,
        });
      }
    },
    onMove: (_id, at) => setDragged((dragged) => dragged && { ...dragged, at }),
    onEnd: () => setDragged(null),
    onDrop: (id, at) => {
      const { lat, lon } = wrapLon(at);

      dispatch(
        dataViewerMoveVertex({
          index: parseFeatureId(id).featureIndex,
          part: 0,
          vertex: 0,
          position: [lon, lat],
        }),
      );

      dispatch(drawingMeasure({ elevation: true }));
    },
  });

  const dragData = useMemo(
    (): FeatureCollection | null =>
      dragged
        ? {
            type: 'FeatureCollection',
            features: [
              {
                type: 'Feature',
                geometry: {
                  type: 'Point',
                  coordinates: [dragged.at.lon, dragged.at.lat],
                },
                properties: { icon: dragged.icon, shape: dragged.shape },
              },
            ],
          }
        : null,
    [dragged],
  );

  const split = useTrackSplit(selectedIndex);

  const join = useTrackJoin();

  // Clicking a feature gives it its own toolbar; a line also becomes the one
  // the chart acts on (`dataViewerSelectProcessor`). With a split or a join
  // armed, the click is the edit where that mode takes it.
  const handleClick = (id: string, _event: MouseEvent, at: LatLng) => {
    const pin = id.endsWith(PIN);

    const { featureIndex, part } = parseFeatureId(
      pin ? id.slice(0, -PIN.length) : id,
    );

    if (
      !pin &&
      (join.handleClick(featureIndex) || split.handleClick(featureIndex, at))
    ) {
      return;
    }

    dispatch(selectFeature({ type: 'feature', id: featureIndex, part }));

    dispatch(drawingMeasure({}));
  };

  const handlePointerMove = (id: string | null, at: LatLng) => {
    if (!split.armed && !join.armed) {
      return;
    }

    const featureIndex =
      id === null || id.endsWith(PIN) ? null : parseFeatureId(id).featureIndex;

    split.handleMove(featureIndex, at);

    join.handleMove(featureIndex);
  };

  const haloWidth =
    lines.find(({ featureIndex }) => featureIndex === selectedIndex)?.style
      .width ?? defaultStyle.width;

  // With a cut aimed, the two halves it would give, each in its own colour,
  // in place of the selected halo; with a join armed, the candidate hovered.
  const modeHalos = useMemo((): FeatureCollection<
    LineString,
    { color: string; width: number }
  > => {
    const halo = (coordinates: Position[], color: string, width: number) => ({
      type: 'Feature' as const,
      geometry: { type: 'LineString' as const, coordinates },
      properties: { color, width },
    });

    return {
      type: 'FeatureCollection',
      features: split.preview
        ? [
            ...split.preview.head.map((part) =>
              halo(part, SELECTION_COLOR, haloWidth),
            ),
            ...split.preview.tail.map((part) =>
              halo(part, SECOND_SELECTION_COLOR, haloWidth),
            ),
          ]
        : lines
            .filter(({ featureIndex }) => featureIndex === join.hovered)
            .map(({ coords, style }) =>
              halo(coords, SECOND_SELECTION_COLOR, style.width),
            ),
    };
  }, [split.preview, join.hovered, lines, haloWidth]);

  const storedFeatures = useAppSelector(
    (state) => state.trackViewer.trackGeojson?.features,
  );

  const linesOf = useCallback(
    (id: string) => storedLinesOf(storedFeatures, id),
    [storedFeatures],
  );

  const featuresOpacity = useFeatureOpacity('data');

  useTerrainRestyle(SOURCE, String(featuresOpacity));

  const layer = (suffix: string) => `${SOURCE}/${suffix}`;

  const strokeOpacity: ExpressionSpecification = [
    '*',
    featuresOpacity,
    ['coalesce', ['get', 'opacity'], 1],
  ];

  const haloPaint = {
    'line-width': ['+', ['get', 'width'], HALO_WIDTH],
    'line-opacity': HALO_OPACITY * featuresOpacity,
  } satisfies LineLayerSpecification['paint'];

  const charting = useAppSelector(
    (state) => state.elevationChart.target?.type === 'track-viewer',
  );

  const activeTrackIndex = useAppSelector(
    (state) => state.trackViewer.activeTrackIndex,
  );

  const charted = useMemo(
    () =>
      charting
        ? resolveActiveTrack(trackGeojson, activeTrackIndex)?.index
        : undefined,
    [charting, trackGeojson, activeTrackIndex],
  );

  // What is drawn between a line's halo and the line.
  const marks = [
    {
      id: MODE_HALO_SOURCE,
      on: split.preview ? selectedIndex : (join.hovered ?? undefined),
    },
    { id: RANGE_LAYER, on: charted },
  ];

  const levelOf = (index: number) => levels.get(index) ?? 0;

  useLayerOrder(
    LEVELS.flatMap((level) => [
      layer(`fill-${level}`),
      layer(`halo-${level}`),
      ...marks
        .filter(
          ({ on }) =>
            on !== undefined &&
            !colorizedFeatures.has(on) &&
            levelOf(on) === level,
        )
        .map(({ id }) => id),
      layer(`lines-${level}`),
      ...(colorized ?? [])
        .filter(({ featureIndex }) => levelOf(featureIndex) === level)
        .flatMap(({ featureIndex, runs }) => {
          const { casing, noData } = colorizedLayers(featureIndex);

          return [
            casing,
            ...marks
              .filter(({ on }) => on === featureIndex)
              .map(({ id }) => id),
            noData,
            ...runs.map(({ index }) => runLayer(index)),
          ];
        }),
    ]),
    LINES_SLOT,
  );

  return (
    <>
      <PointsOverlay
        id={SOURCE}
        band="data"
        data={data}
        ordered
        interactive={interactive && !transforming}
        snapTarget
        linesOf={linesOf}
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        hitLayers={[
          ...LEVELS.map((level) => layer(`fill-${level}`)),
          layer('hit'),
        ]}
      >
        {/* Level by level, so an area covers what is under it with its fill
            and its stroke alike, and the selected one with its halo. */}
        {/* No fragments: `Source` sets a prop on each child. */}
        {LEVELS.flatMap((level) => [
          <Layer
            key={layer(`fill-${level}`)}
            id={layer(`fill-${level}`)}
            source={SOURCE}
            type="fill"
            beforeId={LINES_SLOT}
            filter={[
              'all',
              kindIs('area'),
              ['!', isColorized],
              isAtLevel(level),
            ]}
            paint={{
              'fill-color': ['get', 'fill'],
              'fill-opacity': ['*', featuresOpacity, ['get', 'fillOpacity']],
            }}
          />,

          <Layer
            key={layer(`halo-${level}`)}
            id={layer(`halo-${level}`)}
            source={SOURCE}
            type="line"
            beforeId={LINES_SLOT}
            filter={[
              'all',
              isAtLevel(level),
              [
                'any',
                [
                  'all',
                  kindIs('line', 'area'),
                  isSelected,
                  ['!', isColorized],
                  // An aimed cut's halves take its place.
                  !split.preview,
                ],
                kindIs('halo'),
              ],
            ]}
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ ...haloPaint, 'line-color': SELECTION_COLOR }}
          />,

          <Layer
            key={layer(`lines-${level}`)}
            id={layer(`lines-${level}`)}
            source={SOURCE}
            type="line"
            beforeId={LINES_SLOT}
            filter={[
              'all',
              kindIs('line', 'area'),
              ['!', isColorized],
              isAtLevel(level),
            ]}
            layout={{
              'line-cap': ['get', 'cap'],
              'line-join': ['get', 'join'],
            }}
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
          />,
        ])}

        {/* A thin line, or a hole's outline, takes a click within 4 px of it;
            so does a colorized area's, which has no fill to take it. */}
        <Layer
          id={layer('hit')}
          source={SOURCE}
          type="line"
          beforeId={bandSlot('data', 'over')}
          filter={[
            'any',
            [
              'all',
              ['==', ['geometry-type'], 'LineString'],
              kindIs('line', 'hole', 'halo'),
            ],
            ['all', kindIs('area'), isColorized],
          ]}
          paint={{
            'line-width': ['+', ['coalesce', ['get', 'width'], 4], 8],
            'line-opacity': 0,
          }}
        />
      </PointsOverlay>

      <Source id={MODE_HALO_SOURCE} type="geojson" data={modeHalos}>
        <Layer
          id={MODE_HALO_SOURCE}
          type="line"
          // Then put under the line it rings, by `useLayerOrder`.
          beforeId={bandSlot('data', 'over')}
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          paint={{ ...haloPaint, 'line-color': ['get', 'color'] }}
        />
      </Source>

      <VertexHandles parts={editedParts} />

      {dragData && (
        <Source id={DRAG_SOURCE} type="geojson" data={dragData}>
          <Layer
            id={DRAG_SOURCE}
            type="symbol"
            beforeId={SLOTS.points}
            layout={{
              'icon-image': ['get', 'icon'],
              'icon-anchor': 'top-left',
              'icon-offset': markerIconOffset,
              'icon-allow-overlap': true,
              'icon-ignore-placement': true,
            }}
            paint={{ 'icon-opacity': featuresOpacity }}
          />
        </Source>
      )}

      {split.cursor && (
        <MapPin
          lat={split.cursor.lat}
          lon={split.cursor.lon}
          icon={{
            color: split.cursor.frozen ? SELECTION_COLOR : 'grey',
            faIcon: (
              <RiScissorsFill
                color={split.cursor.frozen ? SELECTION_COLOR : 'grey'}
              />
            ),
          }}
          tooltip={
            <span>
              ← {formatDistance(split.cursor.distance, language)}
              <br />→ {formatDistance(split.cursor.remaining, language)}
            </span>
          }
          permanentTooltip
          // A frozen cut is dragged along the track to adjust it, the only
          // way to aim one with a finger; the pin then takes its props again.
          {...(split.cursor.frozen && {
            onDragEnd: ({ lat, lon }: LatLon) =>
              split.handleDragEnd({ lat, lng: lon }),
          })}
        />
      )}

      {join.ends.length > 0 && (
        <JoinEnds ends={join.ends} onEnd={join.handleEnd} />
      )}

      {transforming &&
        transformed &&
        selectedIndex !== undefined &&
        !window.fmEmbedded && (
          <FeatureMover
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

      {/* A layer per line, as a gradient is one per layer, each over its own
          casing. TODO hundreds of colorized lines make twice as many layers, the
          gradients rebuilt per zoom and each casing filtering all the data. */}
      {colorized?.map(({ featureIndex, runs, noData }) => (
        <Fragment key={featureIndex}>
          {/* The colors are the mode's: unselected, it wears a white casing to
              stay legible over the map. */}
          <Layer
            id={colorizedLayers(featureIndex).casing}
            source={SOURCE}
            type="line"
            beforeId={LINES_SLOT}
            filter={[
              'all',
              ['==', ['get', 'id'], featureId(featureIndex)],
              kindIs('line', 'area'),
              // An aimed cut's halves take its place.
              !(split.preview && featureIndex === selectedIndex),
            ]}
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{
              ...haloPaint,
              'line-color': ['case', isSelected, SELECTION_COLOR, HALO_COLOR],
            }}
          />

          {noData.features.length > 0 && (
            <ColorizedNoDataLayer
              id={colorizedLayers(featureIndex).noData}
              slot={LINES_SLOT}
              data={noData}
              width={4}
              opacity={featuresOpacity}
            />
          )}

          {runs.map((run) => (
            <ColorizedRunLayer
              key={run.index}
              id={runLayer(run.index)}
              slot={LINES_SLOT}
              run={run}
              width={COLORIZED_WIDTH}
              opacity={featuresOpacity}
            />
          ))}
        </Fragment>
      ))}
    </>
  );
}
