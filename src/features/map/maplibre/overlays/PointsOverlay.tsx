import { inPickingModeSelector } from '@app/store/selectors.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useBsTheme } from '@shared/hooks/useBsTheme.js';
import type { LabelTooltipMode } from '@shared/labelVisibility.js';
import { Layer, Source, useMap } from '@vis.gl/react-maplibre';
import type { FeatureCollection, Geometry } from 'geojson';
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
import { useOverlayInteraction } from './overlayInteraction.js';
import { SLOTS } from './slots.js';

export type PointProps = {
  /**
   * Hover state and clicks go by it; the features of one thing (a line and its
   * label) share it, and so their hover.
   */
  id: string;
  /** `markerImageId`; unset for a label alone or a line or an area. */
  icon?: string;
  shape: MarkerShapeName;
  /** Its label placed before the others where they collide. */
  selected?: boolean;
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

const EMPTY: PointCollection = { type: 'FeatureCollection', features: [] };

type Props = {
  /** The source's id, and its layers' prefix. */
  id: string;
  data: PointCollection;
  /** Clicks taken (`selectingModeSelector`); hover labels show regardless. */
  interactive: boolean;
  onClick: (id: string) => void;
  /** More layers of this source, as the lines and areas'. */
  children?: ReactNode;
  /** Those of them hovered and clicked as the markers are. */
  hitLayers?: string[];
};

const isPoint: ExpressionSpecification = ['==', ['geometry-type'], 'Point'];

/** A label boxed like Leaflet's tooltip above its marker. */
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
  // Broken only where the label says, as Leaflet's `nowrap`.
  'text-max-width': 1000,
  'icon-image': labelBox,
  'icon-text-fit': 'both',
  // Any `icon-offset` keeps a layer's size from shrinking with distance when
  // tilted (`u_is_offset`), as the markers', which set one, keep theirs: the
  // label then stays on its marker.
  'icon-offset': [0, 0],
});

/**
 * Markers with their labels, as `RichMarker` and its tooltip draw them: the
 * marker under the points slot, its label boxed under the labels slot, shown
 * always or while hovered as `labelMode` says.
 */
export function PointsOverlay({
  id,
  data,
  interactive,
  onClick,
  children,
  hitLayers = [],
}: Props): ReactElement {
  const map = useMap().current?.getMap();

  const featuresOpacity = useAppSelector((state) => state.map.featuresOpacity);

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
        setShown(data);
      }
    });

    return () => {
      current = false;
    };
  }, [map, data, colors]);

  const markersId = `${id}/markers`;

  // Labels on hover with a map-click tool open too, whose click it stays.
  const hoverable = useAppSelector(
    (state) => !window.fmEmbedded && !inPickingModeSelector(state),
  );

  useOverlayInteraction({
    layers: [markersId, ...hitLayers],
    source: id,
    hoverable,
    clickable: interactive,
    onClick,
  });

  const hoverOpacity: ExpressionSpecification = [
    'case',
    ['boolean', ['feature-state', 'hover'], false],
    featuresOpacity,
    0,
  ];

  return (
    <Source id={id} type="geojson" data={shown} promoteId="id">
      <Layer
        id={markersId}
        type="symbol"
        beforeId={SLOTS.points}
        filter={['all', isPoint, ['to-boolean', ['get', 'icon']]]}
        layout={{
          'icon-image': ['get', 'icon'],
          'icon-anchor': 'top-left',
          'icon-offset': markerIconOffset,
          // Every marker shows, as in Leaflet.
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        }}
        paint={{ 'icon-opacity': featuresOpacity }}
      />

      {/* A layer draws all its boxes before all its texts, so overlapping
          labels would mix; the permanent ones collide instead, and the
          hovered one shows on top whatever hid it. */}
      {labelBox && (
        <Layer
          id={`${id}/labels`}
          type="symbol"
          beforeId={SLOTS.labels}
          filter={['all', isPoint, ['==', ['get', 'labelMode'], 'permanent']]}
          layout={{
            ...labelLayout(labelBox),
            'icon-padding': LABEL_ICON_PADDING,
            'text-padding': 0,
            // Placed first where they collide: the selected, then by priority.
            'symbol-sort-key': [
              'case',
              ['boolean', ['get', 'selected'], false],
              -Number.MAX_SAFE_INTEGER,
              ['-', ['coalesce', ['get', 'labelPriority'], 0]],
            ],
          }}
          paint={{
            'text-color': colors.text,
            'text-opacity': featuresOpacity,
            'icon-opacity': featuresOpacity,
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
