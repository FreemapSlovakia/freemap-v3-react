import {
  inPickingModeSelector,
  selectingModeSelector,
} from '@app/store/selectors.js';
import { ownFeatureOpacity } from '@features/mapSettings/featureOpacity.js';
import type { StackedFeatureId } from '@features/mapSettings/mapFeatureIds.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useBsTheme } from '@shared/hooks/useBsTheme.js';
import type { LabelTooltipMode } from '@shared/labelVisibility.js';
import { Layer, Source, useMap } from '@vis.gl/react-maplibre';
import type { FeatureCollection, Geometry, Position } from 'geojson';
import type {
  ExpressionSpecification,
  SymbolLayerSpecification,
} from 'maplibre-gl';
import {
  type ReactElement,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ensureLabelBox,
  LABEL_FONT,
  LABEL_FONT_BOLD,
  LABEL_ICON_PADDING,
  LABEL_SIZE,
  labelColors,
  labelTextOffset,
} from './labelBox.js';
import {
  ensureMarkerImages,
  type MarkerShapeName,
  markerIconOffset,
} from './markerImages.js';
import { type LatLng, useOverlayInteraction } from './overlayInteraction.js';
import { bandPointsSlot, SLOTS } from './slots.js';

export type PointProps = {
  /**
   * Hover state and clicks go by it; the features of one thing (a line and its
   * label) share it, and so their hover.
   */
  id: string;
  /** `markerImageId`; unset for a label alone or a line or an area. */
  icon?: string;
  shape: MarkerShapeName;
  /** Its label is placed first where they collide; the marker keeps its place. */
  selected?: boolean;
  /** Higher drawn over lower, where the overlay is `ordered`. */
  order?: number;
  /** The marker's and its label's, under the feature's own. */
  opacity?: number;
  /** Unset for no label. */
  labelMode?: LabelTooltipMode;
  /** Higher placed first where labels collide; the selected one goes before all. */
  labelPriority?: number;
  /** The label's bold start. */
  labelName?: string;
  /** The rest, `\n` breaking lines. */
  labelText?: string;
};

/** Points with markers or labels; lines and areas for the `children` to draw. */
export type PointCollection = FeatureCollection<Geometry, PointProps>;

/**
 * By a sort key each marker is a draw call in every frame; past so many they are
 * drawn in the data's order, which is kept within a tile only.
 */
const MAX_KEYED = 300;

/** Where markers overlap, MapLibre hits the one later in the data. */
const inOrder = (data: PointCollection): PointCollection => ({
  ...data,
  features: data.features.toSorted(
    (a, b) => (a.properties.order ?? 0) - (b.properties.order ?? 0),
  ),
});

const EMPTY: PointCollection = { type: 'FeatureCollection', features: [] };

type Props = {
  /** The source's id, and its layers' prefix. */
  id: string;
  data: PointCollection;
  /** Without it clicks pass through; hover labels show regardless. */
  onClick?: (id: string, event: MouseEvent, at: LatLng) => void;
  /** Whether clicks are taken now; by default while no tool takes them. */
  interactive?: boolean;
  /** More layers of this source, as the lines and areas'. */
  children?: ReactNode;
  /** Points being drawn or dragged snap to its features. */
  snapTarget?: boolean;
  /** A feature's lines as stored, where `data` has points added to them. */
  linesOf?: (id: string) => Position[][] | undefined;
  /** Those of them hovered and clicked as the markers are. */
  hitLayers?: string[];
  onHover?: (id: string | null) => void;
  onPointerMove?: (id: string | null, at: LatLng) => void;
  /** Markers stacked by their `order`, not with the lower one in front. */
  ordered?: boolean;
  /** The feature whose place among the others the markers take. */
  band?: StackedFeatureId;
};

const isPoint: ExpressionSpecification = ['==', ['geometry-type'], 'Point'];

const isMarker: ExpressionSpecification = [
  'all',
  isPoint,
  ['to-boolean', ['get', 'icon']],
];

const isSelected: ExpressionSpecification = [
  'boolean',
  ['get', 'selected'],
  false,
];

/** A label boxed as a tooltip above its marker. */
const labelLayout = (labelBox: string): SymbolLayerSpecification['layout'] => ({
  'text-field': [
    'format',
    ['coalesce', ['get', 'labelName'], ''],
    { 'text-font': ['literal', LABEL_FONT_BOLD] },
    ['coalesce', ['get', 'labelText'], ''],
    {},
  ],
  'text-font': LABEL_FONT,
  'text-size': LABEL_SIZE,
  'text-anchor': 'bottom',
  'text-offset': labelTextOffset,
  // Broken only where the label says.
  'text-max-width': 1000,
  'icon-image': labelBox,
  'icon-text-fit': 'both',
  // Any `icon-offset` keeps a layer's size from shrinking with distance when
  // tilted (`u_is_offset`), as the markers', which set one, keep theirs: the
  // label then stays on its marker.
  'icon-offset': [0, 0],
});

/**
 * Markers with their labels: the marker under the points slot, its label boxed,
 * shown always (under every marker) or while hovered (over them) as `labelMode`
 * says.
 */
export function PointsOverlay({
  id,
  data,
  interactive,
  snapTarget,
  linesOf,
  onClick,
  children,
  hitLayers = [],
  onHover,
  onPointerMove,
  ordered,
  band,
}: Props): ReactElement {
  const map = useMap().current?.getMap();

  const bandOpacity = useAppSelector((state) =>
    band ? ownFeatureOpacity(state, band) : 1,
  );

  const theme = useBsTheme();

  // biome-ignore lint/correctness/useExhaustiveDependencies: the colors are read from the page per theme
  const colors = useMemo(() => labelColors(), [theme]);

  const [shown, setShown] = useState(EMPTY);

  const [labelBox, setLabelBox] = useState<string>();

  // The data waits for its images, so no symbol is drawn blank.
  useEffect(() => {
    if (!map) {
      return;
    }

    let current = true;

    setLabelBox(ensureLabelBox(map, colors));

    void ensureMarkerImages(
      map,
      data.features.flatMap((feature) => feature.properties.icon ?? []),
    ).then(() => {
      if (current) {
        setShown(ordered ? inOrder(data) : data);
      }
    });

    return () => {
      current = false;
    };
  }, [map, data, colors, ordered]);

  const markersId = `${id}/markers`;

  // Labels on hover with a map-click tool open too, whose click it stays.
  const hoverable = useAppSelector((state) => !inPickingModeSelector(state));

  const selecting = useAppSelector(selectingModeSelector);

  useOverlayInteraction({
    layers: [markersId, ...hitLayers],
    source: id,
    hoverable,
    clickable: Boolean(onClick) && (interactive ?? selecting),
    snapTarget,
    linesOf,
    onClick,
    onHover,
    onPointerMove,
  });

  const pointsSlot = band ? bandPointsSlot(band) : SLOTS.points;

  const keyed =
    shown.features.filter(({ properties }) => properties.icon).length <=
    MAX_KEYED;

  const markerLayout: SymbolLayerSpecification['layout'] = {
    'icon-image': ['get', 'icon'],
    'icon-anchor': 'top-left',
    'icon-offset': markerIconOffset,
    // Every marker shows, overlapping or not.
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
    ...(ordered &&
      (keyed
        ? { 'symbol-sort-key': ['coalesce', ['get', 'order'], 0] }
        : { 'symbol-z-order': 'source' })),
  };

  const opacity: ExpressionSpecification = [
    '*',
    bandOpacity,
    ['coalesce', ['get', 'opacity'], 1],
  ];

  const hovered: ExpressionSpecification = [
    'boolean',
    ['feature-state', 'hover'],
    false,
  ];

  const hoverOpacity: ExpressionSpecification = ['case', hovered, opacity, 0];

  // Shown by the hover layer then, or two boxes would darken the shadow.
  const permanentOpacity: ExpressionSpecification = [
    'case',
    hovered,
    0,
    opacity,
  ];

  return (
    <Source id={id} type="geojson" data={shown} promoteId="id">
      <Layer
        id={markersId}
        type="symbol"
        beforeId={pointsSlot}
        filter={isMarker}
        layout={markerLayout}
        paint={{ 'icon-opacity': opacity }}
      />

      {/* A layer draws all its boxes before all its texts, so overlapping
          labels would mix; the permanent ones collide instead, and the
          hovered one shows on top whatever hid it. */}
      {labelBox && (
        <Layer
          id={`${id}/labels`}
          type="symbol"
          beforeId={SLOTS.permanentLabels}
          filter={['all', isPoint, ['==', ['get', 'labelMode'], 'permanent']]}
          layout={{
            ...labelLayout(labelBox),
            'icon-padding': LABEL_ICON_PADDING,
            'text-padding': 0,
            // Placed first where they collide: the selected, then by priority.
            'symbol-sort-key': [
              'case',
              isSelected,
              -Number.MAX_SAFE_INTEGER,
              ['-', ['coalesce', ['get', 'labelPriority'], 0]],
            ],
          }}
          paint={{
            'text-color': colors.text,
            'text-opacity': permanentOpacity,
            'icon-opacity': permanentOpacity,
          }}
        />
      )}

      {labelBox && (
        <Layer
          id={`${id}/hover-labels`}
          type="symbol"
          beforeId={SLOTS.labels}
          filter={['all', isPoint, ['to-boolean', ['get', 'labelMode']]]}
          layout={{
            ...labelLayout(labelBox),
            'text-allow-overlap': true,
            'text-ignore-placement': true,
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
          }}
          paint={{
            'text-color': colors.text,
            'text-opacity': hoverOpacity,
            'icon-opacity': hoverOpacity,
          }}
        />
      )}

      {children}
    </Source>
  );
}
