import { inspectingSelector } from '@app/store/selectors.js';
import type { DrawingStyle } from '@features/drawing/model/reducers/drawingSettingsReducer.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { lineDashArray } from '@features/map/maplibre/overlays/lineStyle.js';
import { PointsOverlay } from '@features/map/maplibre/overlays/PointsOverlay.js';
import { bandSlot } from '@features/map/maplibre/overlays/slots.js';
import { useTerrainRestyle } from '@features/map/maplibre/overlays/terrainRestyle.js';
import {
  useFeatureOpacity,
  useFeatureShown,
} from '@features/mapSettings/featureOpacity.js';
import { useOsmMapping } from '@osm/useOsmMapping.js';
import { splitColorAlpha } from '@shared/colorAlpha.js';
import { HALO_OPACITY, HALO_WIDTH, SELECTION_COLOR } from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useEffectiveChosenLanguage } from '@shared/hooks/useEffectiveChosenLanguage.js';
import { useLabelsZoomedIn } from '@shared/hooks/useLabelsZoomedIn.js';
import { labelTooltipMode } from '@shared/labelVisibility.js';
import {
  featureIdsEqual,
  stringifyFeatureId,
} from '@shared/types/featureId.js';
import { Layer } from '@vis.gl/react-maplibre';
import type { ExpressionSpecification } from 'maplibre-gl';
import { type ReactElement, useCallback, useMemo } from 'react';
import { FaMapPin } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { type SearchResult, searchSelectResult } from '../model/actions.js';
import { hasGeometry } from '../model/resultUtils.js';
import {
  SEARCH_SOURCE,
  type ShownResult,
  searchFeatures,
} from '../model/searchFeatures.js';

const PLACE_ICON = <FaMapPin />;

const isLine: ExpressionSpecification = [
  'in',
  ['geometry-type'],
  ['literal', ['LineString', 'MultiLineString']],
];

const isArea: ExpressionSpecification = [
  'in',
  ['geometry-type'],
  ['literal', ['Polygon', 'MultiPolygon']],
];

const isShape: ExpressionSpecification = ['any', isLine, isArea];

const isOver: ExpressionSpecification = ['to-boolean', ['get', 'over']];

export function SearchResults(): ReactElement | null {
  const selectedResults = useAppSelector(
    (state) => state.search.selectedResults,
  );

  const activeId = useAppSelector((state) =>
    state.main.selection?.type === 'search' ? state.main.selection.id : null,
  );

  const previewId = useAppSelector((state) => state.search.previewId);

  const hoverResult = useAppSelector((state) => state.search.hoverResult);

  const labelVisibility = useAppSelector(
    (state) => state.searchSettings.labelVisibility,
  );

  const labelsZoomedIn = useLabelsZoomedIn(
    useAppSelector((state) => state.searchSettings.labelMinZoom),
  );

  const style = useAppSelector((state) => state.searchSettings.resultStyle);

  const language = useEffectiveChosenLanguage();

  const osmMapping = useOsmMapping(language);

  const m = useMessages();

  const sources = m?.search.sources;

  const visible = useFeatureShown('search');

  // Hidden, the results leave the one pointed at in the list, which still shows.
  const shown = useMemo(
    () => (visible ? selectedResults.filter(hasGeometry) : []),
    [visible, selectedResults],
  );

  // A result already on the map is not drawn twice for being pointed at.
  const hovered =
    hoverResult &&
    hasGeometry(hoverResult) &&
    !shown.some((result) => featureIdsEqual(result.id, hoverResult.id))
      ? hoverResult
      : null;

  const options = useMemo(
    () => ({
      osmMapping,
      language,
      markerType: style.markerType,
      color: style.color,
      placeIcon: PLACE_ICON,
      sourceName: (source: SearchResult['source']) =>
        sources?.[source as keyof typeof sources],
    }),
    [osmMapping, language, style.markerType, style.color, sources],
  );

  const data = useMemo(
    () =>
      searchFeatures(
        shown.map((result): ShownResult => {
          const selected = Boolean(
            activeId && featureIdsEqual(result.id, activeId),
          );

          return {
            result,
            selected,
            // The previewed result is on the map only because it is being
            // looked at, so only a kept one wears the halo.
            active:
              selected && !(previewId && featureIdsEqual(result.id, previewId)),
            labelMode: labelTooltipMode(
              labelVisibility,
              selected,
              labelsZoomedIn,
            ),
          };
        }),
        options,
      ),
    [shown, activeId, previewId, labelVisibility, labelsZoomedIn, options],
  );

  const previewData = useMemo(
    () =>
      searchFeatures(
        hovered ? [{ result: hovered, selected: false, active: false }] : [],
        { ...options, idPrefix: 'hover:' },
      ),
    [hovered, options],
  );

  const dispatch = useDispatch();

  const inspecting = useAppSelector(inspectingSelector);

  // Clicking a result makes it the one being looked at, and changes nothing
  // else: the others stay on the map, and a kept one stays kept.
  const handleClick = useCallback(
    (id: string) => {
      const result = shown.find((r) => stringifyFeatureId(r.id) === id);

      if (result) {
        dispatch(searchSelectResult({ result, focus: false, tier: 'keep' }));
      }
    },
    [shown, dispatch],
  );

  if (!shown.length && !hovered) {
    return null;
  }

  return (
    <>
      <PointsOverlay
        id={SEARCH_SOURCE}
        band="search"
        data={data}
        interactive={inspecting}
        snapTarget
        onClick={handleClick}
        hitLayers={[`${SEARCH_SOURCE}/fill`, `${SEARCH_SOURCE}/hit`]}
      >
        <ShapeLayers id={SEARCH_SOURCE} style={style} hit />
      </PointsOverlay>

      {/* Pointed at in the list, it takes no clicks, and the row says what it is. */}
      <PointsOverlay band="search" id="fm-search-preview" data={previewData}>
        <ShapeLayers id="fm-search-preview" style={style} />
      </PointsOverlay>
    </>
  );
}

type ShapeLayersProps = {
  id: string;
  style: DrawingStyle;
  /** A wide invisible line taking a thin line's clicks. */
  hit?: boolean;
};

/** The halo, area and line layers of a source of results. */
function ShapeLayers({ id, style, hit }: ShapeLayersProps): ReactElement {
  const featuresOpacity = useFeatureOpacity('search');

  const stroke = splitColorAlpha(style.color);

  const fill = splitColorAlpha(style.fillColor);

  const dashArray = lineDashArray(style.dashArray, style.width, style.lineCap);

  const dashes = dashArray ? { 'line-dasharray': dashArray } : {};

  useTerrainRestyle(id, JSON.stringify([style, featuresOpacity]));

  const lines = {
    source: id,
    type: 'line',
    beforeId: bandSlot('search', 'lines'),
    layout: { 'line-cap': style.lineCap, 'line-join': style.lineJoin },
    paint: {
      'line-color': stroke.color,
      'line-width': style.width,
      'line-opacity': stroke.opacity * featuresOpacity,
      ...dashes,
    },
  } as const;

  return (
    <>
      <Layer
        id={`${id}/fill`}
        source={id}
        type="fill"
        beforeId={bandSlot('search', 'areas')}
        filter={isArea}
        paint={{
          'fill-color': fill.color,
          'fill-opacity': fill.opacity * featuresOpacity,
        }}
      />

      {/* The active one's halo over the results before it, under its own line
          and those after it. */}
      <Layer
        {...lines}
        id={`${id}/lines`}
        filter={['all', isShape, ['!', isOver]]}
      />

      <Layer
        id={`${id}/halo`}
        source={id}
        type="line"
        beforeId={bandSlot('search', 'lines')}
        filter={['all', isShape, ['to-boolean', ['get', 'active']]]}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{
          'line-color': SELECTION_COLOR,
          'line-width': style.width + HALO_WIDTH,
          'line-opacity': HALO_OPACITY * featuresOpacity,
        }}
      />

      <Layer
        {...lines}
        id={`${id}/lines-over`}
        filter={['all', isShape, isOver]}
      />

      {hit && (
        <Layer
          id={`${id}/hit`}
          source={id}
          type="line"
          beforeId={bandSlot('search', 'over')}
          filter={isLine}
          paint={{ 'line-width': 15, 'line-opacity': 0 }}
        />
      )}
    </>
  );
}
