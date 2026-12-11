import { drawingStyleToPathOptions } from '@features/drawing/drawingStyleToPathOptions.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import {
  getGenericNameFromOsmElement,
  getNameFromOsmElement,
  resolveGenericName,
} from '@osm/osmNameResolver.js';
import { osmTagToIconMapping } from '@osm/osmTagToIconMapping.js';
import {
  MarkerIcon,
  markerIconKey,
  markerIconOptions,
} from '@shared/components/MarkerIcon.js';
import { MarkerLeafletIcon } from '@shared/components/RichMarker.js';
import { HALO_PANE, HALO_WIDTH, SELECTION_COLOR } from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useLabelsZoomedIn } from '@shared/hooks/useLabelsZoomedIn.js';
import {
  type LabelTooltipMode,
  labelTooltipMode,
} from '@shared/labelVisibility.js';
import { escapeHtml } from '@shared/stringUtils.js';
import {
  featureIdsEqual,
  stringifyFeatureId,
} from '@shared/types/featureId.js';
import type { Feature } from 'geojson';
import {
  circleMarker,
  DomEvent,
  type LatLng,
  type Layer,
  type LeafletEventHandlerFnMap,
  marker,
  Path,
  type PathOptions,
} from 'leaflet';
import { type ReactElement, useCallback } from 'react';
import { FaMapPin } from 'react-icons/fa';
import { GeoJSON } from 'react-leaflet';
import { useDispatch } from 'react-redux';
import {
  type SearchResult,
  searchSelectResult,
  sourceNamedSearchSources,
} from '../model/actions.js';
import { hasGeometry } from '../model/resultUtils.js';

/** `Multi` too: an OSM relation is one feature of many lines, not many features. */
function isLine(feature: Feature): boolean {
  return (
    feature.geometry?.type === 'LineString' ||
    feature.geometry?.type === 'MultiLineString'
  );
}

export function SearchResults(): ReactElement | null {
  const selectedResults = useAppSelector(
    (state) => state.search.selectedResults,
  );

  const language = useAppSelector((state) => state.l10n.language);

  // The user-overridable result style. `window.fmHeadless.searchResultStyle`
  // (set by the headless renderer) still wins over it.
  const resultStyle = useAppSelector(
    (state) => state.searchSettings.resultStyle,
  );

  const markerColor =
    window.fmHeadless?.searchResultStyle?.color ?? resultStyle.color;

  // Derived from the RGBA style, unless the headless renderer supplies its own.
  const pathStyle: PathOptions =
    window.fmHeadless?.searchResultStyle ??
    drawingStyleToPathOptions(resultStyle);

  const activeId = useAppSelector((state) =>
    state.main.selection?.type === 'search' ? state.main.selection.id : null,
  );

  // The previewed result is on the map only because it is being looked at, so a
  // halo saying so tells nobody anything; only a kept one wears it.
  const previewId = useAppSelector((state) => state.search.previewId);

  const shown = selectedResults.filter(hasGeometry);

  // A result already on the map is not drawn twice for being pointed at.
  const hoverResult = useAppSelector((state) => state.search.hoverResult);

  const hovered =
    hoverResult &&
    hasGeometry(hoverResult) &&
    !shown.some((result) => featureIdsEqual(result.id, hoverResult.id))
      ? hoverResult
      : null;

  // The selected result is marked whether or not others are shown beside it:
  // the map holds drawings, route points and POIs too, so whether the result is
  // the selected feature is a question even when it is the only one. The
  // headless renderer asks for a style outright, and gets it whatever happens.
  const marksActive = !window.fmHeadless?.searchResultStyle;

  const labelVisibility = useAppSelector(
    (state) => state.searchSettings.labelVisibility,
  );

  const labelsZoomedIn = useLabelsZoomedIn(
    useAppSelector((state) => state.searchSettings.labelMinZoom),
  );

  return (
    <>
      {shown.map((result) => {
        const selected = Boolean(
          activeId && featureIdsEqual(result.id, activeId),
        );

        const active = Boolean(
          marksActive &&
            selected &&
            !(previewId && featureIdsEqual(result.id, previewId)),
        );

        const labelMode = labelTooltipMode(
          labelVisibility,
          selected,
          labelsZoomedIn,
        );

        return (
          <ResultGeometry
            key={
              resultKey(result) +
              language +
              markerColor +
              resultStyle.markerType +
              JSON.stringify(pathStyle) +
              active +
              labelMode
            }
            result={result}
            markerColor={markerColor}
            pathStyle={pathStyle}
            // Selection is the halo around the result, so the result itself
            // stays in the style it was given.
            active={active}
            labelMode={labelMode}
          />
        );
      })}

      {hovered && (
        <ResultGeometry
          key={`hover:${resultKey(hovered)}${language}${markerColor}${resultStyle.markerType}`}
          result={hovered}
          markerColor={markerColor}
          pathStyle={pathStyle}
          preview
        />
      )}
    </>
  );
}

/**
 * What a result's layers are built from. React-leaflet hands its data to
 * Leaflet once, so geometry arriving later — an incomplete result upgraded to
 * the element itself — reaches the map only through a remount, and the key has
 * to say when that happens.
 *
 * It says nothing about the other results, so picking one doesn't rebuild the
 * layers of every result on the map: a screenful of markers redrawing at once
 * is visible as a flash.
 */
function resultKey(result: SearchResult): string {
  const { geojson } = result;

  return [
    stringifyFeatureId(result.id),
    result.incomplete ? 'incomplete' : 'complete',
    geojson.type === 'Feature'
      ? (geojson.geometry?.type ?? 'none')
      : `collection:${geojson.features.length}`,
  ].join('|');
}

type Props = {
  result: SearchResult;
  markerColor: string;
  pathStyle: PathOptions;
  /** Whether this is the result being looked at, which wears the halo. */
  active?: boolean;
  labelMode?: LabelTooltipMode;
  /**
   * The result is only being pointed at in the list, so it takes neither clicks
   * nor tooltips: the pointer is over the list, and the row under it already
   * says what this is.
   */
  preview?: boolean;
};

function ResultGeometry({
  result,
  markerColor,
  pathStyle,
  active,
  labelMode,
  preview,
}: Props): ReactElement {
  const isOsm = result.id.type === 'osm';

  const isPlace = result.source === 'place';

  const language = useAppSelector((state) => state.l10n.language);

  const markerType = useAppSelector(
    (state) => state.searchSettings.resultStyle.markerType,
  );

  const pointToLayer = useCallback(
    (feature: Feature, latLng: LatLng) => {
      const img = isOsm
        ? resolveGenericName(osmTagToIconMapping, feature.properties ?? {})
        : [];

      // Ring/square markers are centered glyphs, so they anchor at their middle
      // rather than the pin's tip (matches RichMarker).
      const compact = markerType === 'ring' || markerType === 'square';

      const iconProps = {
        color: markerColor,
        halo: active ? SELECTION_COLOR : undefined,
        markerType,
        poiOpacity: window.fmHeadless?.searchResultStyle?.opacity ?? 1,
        poi: img[0],
        // The pin that marks a place wherever it is offered.
        faIcon: isPlace ? <FaMapPin /> : undefined,
      };

      return marker(latLng, {
        interactive: !preview,
        icon: new MarkerLeafletIcon({
          ...markerIconOptions,
          iconAnchor: compact ? [12, 12] : markerIconOptions.iconAnchor,
          icon: <MarkerIcon {...iconProps} />,
          iconKey: markerIconKey(iconProps),
        }),
      });
    },
    [isOsm, isPlace, markerColor, markerType, active, preview],
  );

  const annotateFeature = useCallback(
    async (feature: Feature, layer: Layer) => {
      if (!labelMode) {
        return;
      }

      const genericName: string =
        feature.properties?.['__fm_genericName'] ||
        (isOsm
          ? await getGenericNameFromOsmElement(
              feature.properties ?? {},
              feature.geometry.type === 'Point'
                ? 'node'
                : feature.geometry.type === 'LineString'
                  ? 'way'
                  : 'relation',
              language,
            )
          : '') ||
        '';

      const displayName: string =
        feature.properties?.['__fm_displayName'] ||
        (isOsm
          ? getNameFromOsmElement(feature.properties ?? {}, language)
          : '') ||
        '';

      const isPoi = !(layer instanceof Path);

      if (displayName || genericName) {
        layer.bindTooltip(
          // Named first, kind of thing second — as the search list reads.
          (displayName ? `<b>${escapeHtml(displayName)}</b> ` : '') +
            escapeHtml(genericName),
          {
            direction: 'top',
            permanent: labelMode === 'permanent',
            ...(isPoi
              ? // Clear of the pin, whose tip is the position.
                { offset: [0, -36] }
              : // A hovered line or area labels itself at the pointer. Anchored
                // at the shape's centre instead, the tooltip covers a shape
                // smaller than the label, and one whose centre is off-screen
                // is drawn where nobody can see it.
                { sticky: labelMode === 'hover' }),
          },
        );
      }
    },
    [isOsm, language, labelMode],
  );

  const dispatch = useDispatch();

  const m = useMessages();

  // Clicking a result makes it the one being looked at, and changes nothing
  // else: the others stay on the map, and a kept one stays kept.
  const eventHandlers: LeafletEventHandlerFnMap = {
    click(e) {
      DomEvent.stopPropagation(e);

      dispatch(
        searchSelectResult({
          result,
          focus: false,
          tier: 'keep',
        }),
      );
    },
  };

  const geojson =
    result.geojson.type === 'Feature'
      ? {
          ...result.geojson,
          properties: deleteNonstringValues({
            ...result.geojson.properties,
            __fm_genericName: sourceNamedSearchSources.has(result.source)
              ? m?.search.sources[result.source]
              : result.genericName,
            __fm_displayName: result.displayName,
          }),
        }
      : result.geojson;

  return (
    <>
      {/* Points wear their ring on the marker itself, so the halo layer is for
          the shapes: an unfilled outline wider than the line or the area's
          own stroke. */}
      {active && (
        <GeoJSON
          pane={HALO_PANE}
          interactive={false}
          data={geojson}
          style={{
            color: SELECTION_COLOR,
            opacity: 1,
            weight: (pathStyle.weight ?? 3) + HALO_WIDTH,
            fill: false,
          }}
          filter={(feature) => !feature.geometry?.type.includes('Point')}
          // A GeometryCollection gets past the filter and takes its points with
          // it; without this Leaflet would build a default pin for each.
          pointToLayer={(_, latLng) =>
            circleMarker(latLng, {
              radius: 0,
              stroke: false,
              fill: false,
              interactive: false,
            })
          }
        />
      )}

      <GeoJSON
        interactive={false}
        data={geojson}
        style={pathStyle}
        filter={isLine}
      />

      {/* The fat transparent line is what makes a thin one clickable, so a
          preview — which takes no clicks — does without it. */}
      {!preview && (
        <GeoJSON
          interactive
          data={geojson}
          style={{ weight: 15, opacity: 0, color: '#fff' }}
          onEachFeature={annotateFeature}
          filter={isLine}
          eventHandlers={eventHandlers}
        />
      )}

      <GeoJSON
        interactive={!preview}
        data={geojson}
        style={pathStyle}
        pointToLayer={pointToLayer}
        onEachFeature={preview ? undefined : annotateFeature}
        filter={(feature) => !isLine(feature)}
        eventHandlers={preview ? undefined : eventHandlers}
      />
    </>
  );
}

function deleteNonstringValues(props: Record<string, unknown>) {
  for (const key in props) {
    if (typeof props[key] !== 'string') {
      delete props[key];
    }
  }

  return props;
}
