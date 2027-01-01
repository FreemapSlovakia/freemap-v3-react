import {
  type ChangesetParams,
  changesetsInspect,
  changesetsSet,
  changesetsSetParams,
  changesetsShowHistory,
} from '@features/changesets/model/actions.js';
import {
  VERBATIM_KEYS,
  type Verbatim,
  type WireItem,
  type WireVertex,
} from '@features/dataViewer/drawingWire.js';
import {
  type DataColorize,
  dataViewerSetColorizeLegend,
  dataViewerSetStyle,
} from '@features/dataViewer/model/actions.js';
import { parsePropertyColorize } from '@features/dataViewer/propertyColorize.js';
import type {
  LineCap,
  LineJoin,
} from '@features/drawing/model/actions/drawingLineActions.js';
import {
  type DrawingProps,
  normalizeProps,
} from '@features/drawing/model/actions/drawingPointActions.js';
import {
  elevationChartClose,
  elevationChartOpen,
  elevationChartSetRange,
} from '@features/elevationChart/model/actions.js';
import type { ChartRange } from '@features/elevationChart/model/reducer.js';
import type { ElevationChartTarget } from '@features/elevationChart/model/target.js';
import { targetsEqual } from '@features/elevationChart/model/target.js';
import {
  EVENTS_LAYER,
  eventsColorizeBy,
  eventsSetFilter,
} from '@features/events/model/actions.js';
import { EventsColorizeBySchema } from '@features/events/model/colorize.js';
import {
  filterFromQuery,
  isFilterEmpty,
  sameFilter,
} from '@features/events/model/filter.js';
import {
  eventsLayerOnSelector,
  selectedEventId,
} from '@features/events/model/selectors.js';
import {
  GALLERY_LAYER,
  GalleryColorizeBySchema,
  galleryClear,
  galleryColorizeBy,
  galleryRequestImage,
  gallerySetFilter,
} from '@features/gallery/model/actions.js';
import { l10nSetChosenLanguage } from '@features/l10n/model/actions.js';
import {
  mapRefocus,
  mapSetCustomLayers,
  mapToggleLayer,
} from '@features/map/model/actions.js';
import {
  type LayerSetup,
  withLoadedConfig,
} from '@features/map/model/layerSetup.js';
import {
  parsePresetParams,
  parseSetup,
  presetUrlParts,
  SETUP_PARAM_PREFIX,
  sameInLink,
  serializeSetup,
} from '@features/map/model/layerSetupUrl.js';
import {
  adoptPresets,
  type MapPreset,
  presetIdOf,
  presetItem,
} from '@features/map/model/mapPreset.js';
import {
  type MapRestore,
  mapsRestore,
} from '@features/myMaps/model/actions.js';
import {
  objectsAwaitSelection,
  objectsSetFilter,
  objectsSetStyle,
} from '@features/objects/model/actions.js';
import { osmLoad } from '@features/osm/model/osmActions.js';
import { selectedOsmNoteId } from '@features/osmNotes/model/selectors.js';
import {
  panoramaClear,
  panoramaPick,
  panoramaSetAzimuth,
  panoramaSetRenderAz,
  panoramaSetSettings,
  panoramaSetSkyDate,
} from '@features/panorama/model/actions.js';
import {
  FOV_FULL,
  isFullTurn,
} from '@features/panorama/model/settingsReducer.js';
import {
  DEFAULT_PANORAMA_SKY,
  parsePanoramaDate,
  parsePanoramaFov,
  parsePanoramaSky,
  parsePanoramaTilt,
  parsePanoramaViewpoint,
  serializePanoramaTilt,
  serializePanoramaViewpoint,
} from '@features/panorama/panoramaUrl.js';
import { localToday } from '@features/panorama/sky/track.js';
import { parseShading } from '@features/parameterizedShading/model/Shading.js';
import { isPremium } from '@features/premium/premium.js';
import {
  type RoutePoint,
  routePlannerColorizeBy,
  routePlannerSetColorizeLegend,
  routePlannerSetDeparture,
  routePlannerSetParams,
} from '@features/routePlanner/model/actions.js';
import {
  decodePointMark,
  encodePointMark,
  parseDeparture,
} from '@features/routePlanner/model/schedule.js';
import {
  searchKeepResult,
  searchSelectResult,
  searchSetQuery,
  searchSetResultStyle,
  searchUnselectResult,
} from '@features/search/model/actions.js';
import {
  fitToLinkedElements,
  requestLinkFit,
} from '@features/search/model/fitToResults.js';
import { loadingResult } from '@features/search/model/resultUtils.js';
import { toposcopeSet } from '@features/toposcope/model/actions.js';
import {
  parseToposcope,
  serializeToposcope,
} from '@features/toposcope/toposcopeUrl.js';
import { trackingActions } from '@features/tracking/model/actions.js';
import type { TrackedDevice } from '@features/tracking/model/types.js';
import { VIEWSHED_LAYER } from '@features/viewshed/api.js';
import {
  viewshedClear,
  viewshedPick,
  viewshedSetSettings,
} from '@features/viewshed/model/actions.js';
import { viewshedSettingsInitialState } from '@features/viewshed/model/settingsReducer.js';
import { grantedRadiusKm } from '@features/viewshed/request.js';
import {
  parseViewshed,
  parseViewshedSettings,
  sameViewpoint,
} from '@features/viewshed/viewshedUrl.js';
import {
  selectedWikiId,
  WIKI_LAYER,
  wikiLayerOnSelector,
} from '@features/wiki/model/selectors.js';
import {
  type ColorizingMode,
  ColorizingModeSchema,
} from '@shared/colorizers/index.js';
import { isDataKey } from '@shared/featureProperties.js';
import { isLanguage } from '@shared/langUtils.js';
import {
  CustomLayerDefArrayCompatSchema,
  isNamedMapDef,
  SHADING_SOURCE,
  withAliasSetups,
} from '@shared/mapDefinitions.js';
import {
  isMapClickTool,
  isToolAvailable,
  unavailableToolsSelector,
} from '@shared/toolDefinitions.js';
import {
  type TransportType,
  TransportTypeCompatSchema,
} from '@shared/transportTypeDefs.js';
import type { LatLon } from '@shared/types/common.js';
import {
  featureIdsEqual,
  type OsmFeatureId,
  osmElementTypes,
} from '@shared/types/featureId.js';
import { parsePairs, type TypedValue } from '@shared/urlSerialization.js';
import type { Dispatch } from 'redux';
import {
  closeTool,
  hasPanel,
  openTool,
  selectFeature,
  setActiveModal,
  setEmbedFeatures,
  setEmbedMaps,
  setEmbedUi,
  type Tool,
  ToolSchema,
} from '../store/actions.js';
import { decodeActiveModal, encodeActiveModal } from '../store/activeModal.js';
import type { RootAction } from '../store/rootAction.js';
import { isToolOpen, openToolsSelector } from '../store/selectors.js';
import type { MyStore, RootState } from '../store/store.js';
import { type EntryRequest, hasOwnContent, openEntry } from './entryContent.js';
import {
  galleryFilterFromQuery,
  isGalleryFilterEmpty,
  parseQuery,
  sameGalleryFilter,
} from './mapContentParts.js';
import { type PanelParam, panelFromQuery } from './panelParam.js';
import { holdChartRequest, takeChartRequest } from './pendingChartRequest.js';
import {
  getMapStateDiffFromUrl,
  getMapStateFromUrl,
  linkLayerIds,
} from './urlMapUtils.js';
import { setEntry, setUrlUpdatingEnabled } from './urlUpdating.js';

// As `CustomMapEditor` makes them, or the legacy `.<n>` / `:<n>`.
const CUSTOM_ID_RE = /^(?:[0-9a-z]{1,6}|[.:]\d+)$/;

/** Shows the history entry the browser is on. */
export function showEntry(store: MyStore): void {
  // One shown before has a state, reloaded too; a link followed has none, and
  // fires `popstate` within the page.
  setEntry(history.state === null ? 'opened' : 'restored');

  handleLocationChange(store);

  if (history.state === null) {
    history.replaceState({}, '');
  }
}

function handleLocationChange(store: MyStore): void {
  const { getState, dispatch } = store;

  setUrlUpdatingEnabled(false);

  const search = (document.location.hash || document.location.search).slice(1);

  const { sq, tr } = (history.state as {
    sq?: string;
    tr?: string | true;
  } | null) ?? { sq: undefined, tr: undefined };

  const parsedQuery = parseQuery(search);

  const id =
    (typeof parsedQuery['id'] === 'string' ? parsedQuery['id'] : undefined) ||
    undefined;

  // Set when the URL names a map, and dispatched at the end, after `openEntry`.
  // Whether the map continues from the browser's working copy or is re-read
  // from the backend is decided there. A load standing in for the lost snapshot
  // of the entry left is that entry's, so it never counts as this map opening.
  let restore: MapRestore | null = null;

  const { loadMeta } = getState().myMaps;

  if (
    id !== undefined &&
    (loadMeta?.replaceEntry ||
      id !==
        (loadMeta?.id ??
          getState().myMaps.restoring?.mapId ??
          getState().myMaps.activeMap?.id))
  ) {
    restore = {
      mapId: id,
      ignoreMap: 'map' in parsedQuery,
      ignoreLayers: 'layers' in parsedQuery,
      // A fresh tab or a shared link has no entry of its own, so nothing of this
      // map's content was restored above.
      hasRestoredContent: sq !== undefined,
    };
  }

  const query =
    id === undefined
      ? parsedQuery
      : { ...parsedQuery, ...parseQuery(sq ?? '') };

  // Map legacy URL tool tokens to their current ids so older shared/bookmarked
  // links keep working.
  const toolAliases: Record<string, Tool> = {
    'info-point': 'draw-points',
    'measure-area': 'draw-polygons',
    'measure-dist': 'draw-lines',
    'track-viewer': 'import-file',
  };

  const unavailable = unavailableToolsSelector(getState());

  // `tools=` is the comma-separated list of open tools; `tool=` is the older
  // single-tool spelling, read the same way.
  const toolParam = query['tools'] ?? query['tool'];

  const tools =
    typeof toolParam !== 'string' || !toolParam
      ? []
      : toolParam
          .split(',')
          .map((t) => toolAliases[t] ?? ToolSchema.safeParse(t).data)
          .filter((t): t is Tool => Boolean(t))
          // A tool this device or account can't offer brings no toolbar, so once
          // opened nothing could close it again — and it would be written back
          // into every URL from then on. (`Main` re-checks the gate anyway, for
          // a tool that becomes unavailable while it is open.)
          .filter((t) => isToolAvailable(unavailable, t))
          // Only one tool can own map clicks, so a link naming several opens the
          // first of them and drops the rest.
          .filter(
            (t, i, all) =>
              !isMapClickTool(t) || all.findIndex(isMapClickTool) === i,
          );

  const openTools = openToolsSelector(getState());

  for (const t of openTools) {
    if (!tools.includes(t)) {
      dispatch(closeTool(t));
    }
  }

  for (const t of tools) {
    if (!openTools.includes(t)) {
      dispatch(openTool(t));
    }
  }

  {
    const qPoints =
      typeof query['points'] === 'string'
        ? query['points'].split(',').map((p) => {
            let point = p;

            if (!point) {
              return null;
            }

            // backward compatibility
            const digit = point[1];

            if (point[0] === 'm' && digit && digit >= '0' && digit <= '9') {
              point = `manual/${point.slice(1)}`;
            }

            const [place = '', stopText] = point.split('~');

            const parts = place.split('/');

            const transport = parts.length === 3 ? parts.shift() : undefined;

            return [
              transport,
              ...parts.map((part) => parseFloat(part)),
              // Malformed, it is dropped rather than the whole route.
              decodePointMark(stopText),
            ] as unknown as [
              TransportType,
              number,
              number,
              ReturnType<typeof decodePointMark>,
            ];
          })
        : [];

    if (qPoints.length === 2 && !qPoints[1]) {
      qPoints.splice(1);
    }

    const pointsOk =
      qPoints.length > 0 &&
      qPoints.every(
        (point, i) =>
          (point !== null || i === 0 || i === qPoints.length - 1) &&
          (point === null ||
            (point.length === 4 &&
              TransportTypeCompatSchema.optional().safeParse(point[0])
                .success &&
              !Number.isNaN(point[1]) &&
              !Number.isNaN(point[2]))),
      );

    const qMilestones = query['milestones'];

    const reqMilestones =
      qMilestones === '1' || qMilestones === 'abs'
        ? 'abs'
        : qMilestones === 'rel'
          ? 'rel'
          : false;

    if (
      TransportTypeCompatSchema.safeParse(query['transport']).success &&
      pointsOk
    ) {
      const {
        points,
        finishOnly,
        transportType,
        mode,
        milestones,
        roundtripParams,
        isochroneParams,
      } = getState().routePlanner;

      const latLons = qPoints.map(
        (point) =>
          point && {
            transport: TransportTypeCompatSchema.optional().parse(point[0]),
            lat: point[1],
            lon: point[2],
            ...point[3],
          },
      );

      const nextFinishOnly = latLons.length > 0 && !latLons[0];

      if (nextFinishOnly) {
        latLons.shift();
      }

      if (
        // An unlock the URL carries has to land even when it is the only thing
        // that moved: pasting a friend's link for the route already on screen
        // changes nothing else, and without this the premium modes it was
        // shared to show would stay locked.
        String(query['route-params-hash'] ?? '') !==
          (getState().routePlanner.hash ?? '') ||
        finishOnly !== nextFinishOnly ||
        query['transport'] !== transportType ||
        points.length !== latLons.length ||
        // TODO the URL's side lacks `?? ''`, so a point without a transport
        // reads as changed and every location change sets the params again.
        points.some(
          (point, i) =>
            (point.transport ?? '') +
              serializePoint(point) +
              encodePointMark(point) !==
            latLons[i]?.transport +
              serializePoint(latLons[i] as unknown as RoutePoint) +
              (latLons[i] ? encodePointMark(latLons[i]) : ''),
        ) ||
        (mode === 'route' ? undefined : mode) !== query['route-mode'] ||
        milestones !== reqMilestones ||
        String(roundtripParams.seed) !== (query['trip-seed'] ?? '0') ||
        String(roundtripParams.distance) !==
          (query['trip-distance'] ?? '5000') ||
        String(isochroneParams.buckets) !== (query['iso-buckets'] ?? '1') ||
        String(isochroneParams.distanceLimit) !==
          (query['iso-distance-limit'] ?? '0') ||
        String(isochroneParams.timeLimit) !==
          (query['iso-time-limit'] ?? '600') ||
        isochroneParams.reverseFlow !== (query['iso-reverse'] === '1')
      ) {
        const routeMode = query['route-mode'];

        dispatch(
          routePlannerSetParams({
            points: latLons as unknown as RoutePoint[],
            finishOnly: nextFinishOnly,
            transportType: TransportTypeCompatSchema.parse(query['transport']),
            mode:
              routeMode === 'trip' ||
              routeMode === 'roundtrip' ||
              routeMode === 'isochrone'
                ? routeMode
                : 'route',
            milestones: reqMilestones,
            roundtripParams: {
              seed: Number(query['trip-seed']) || 0,
              distance: Number(query['trip-distance']) || 5000,
            },
            isochroneParams: {
              distanceLimit: Number(query['iso-distance-limit']) || 0,
              timeLimit: Number(query['iso-time-limit']) || 600,
              buckets: Number(query['iso-buckets']) || 1,
              reverseFlow: query['iso-reverse'] === '1',
            },
            // Left undefined rather than the string "undefined" when absent, so
            // it reads as "no unlock" everywhere it is compared.
            hash:
              typeof query['route-params-hash'] === 'string'
                ? query['route-params-hash']
                : undefined,
            deferRouting: restore !== null,
          }),
        );
      }
    } else if (getState().routePlanner.points.length) {
      dispatch(
        routePlannerSetParams({
          points: [],
          finishOnly: false,
          transportType: getState().routePlanner.transportType,
          milestones: reqMilestones,
        }),
      );
    }

    const departure = parseDeparture(query['departure']) ?? null;

    if (departure !== getState().routePlanner.departure) {
      dispatch(routePlannerSetDeparture(departure));
    }
  }

  const lang = query['lang'];

  // An embed keeps `lang=` in its URL, so it comes again with every change.
  if (isLanguage(lang) && lang !== getState().l10n.chosenLanguage) {
    dispatch(l10nSetChosenLanguage({ language: lang }));
  }

  const trackUID = query['track-uid'];

  const colorize = dataColorize(getState, dispatch, query);

  handleColorize(
    dispatch,
    query,
    'route',
    () => ({
      mode: getState().routePlannerSettings.colorizeBy,
      legend: getState().routePlannerSettings.colorizeLegend,
    }),
    routePlannerColorizeBy,
    routePlannerSetColorizeLegend,
  );

  handleColorize(
    dispatch,
    query,
    'tracking',
    () => ({
      mode: getState().trackingSettings.colorizeBy,
      legend: getState().trackingSettings.colorizeLegend,
    }),
    trackingActions.setColorizeBy,
    trackingActions.setColorizeLegend,
  );

  handleSearchQuery(dispatch, query);

  handleFeatureStyles(getState, dispatch, query);

  handleToposcope(getState, dispatch, query);

  handlePanorama(getState, dispatch, query);

  const changesetsDays = query['changesets-days'];

  const changesetParams: ChangesetParams = {};

  if (typeof changesetsDays === 'string') {
    const urlDays = Number(changesetsDays);

    const reduxDays = getState().changesets.days;

    const daysDiff = reduxDays !== urlDays;

    if (daysDiff) {
      changesetParams.days = urlDays;
    }

    const reduxAuthor = getState().changesets.authorName;

    const urlAuthor = query['changesets-author'];

    if (
      (urlAuthor === null || typeof urlAuthor === 'string') &&
      (daysDiff || (typeof urlAuthor === 'string' && reduxAuthor !== urlAuthor))
    ) {
      changesetParams.authorName = urlAuthor;
    }
  } else if (getState().changesets.changesets.length) {
    changesetParams.days = null;

    changesetParams.authorName = null;

    dispatch(changesetsSet([]));
  }

  if (Object.keys(changesetParams).length) {
    dispatch(changesetsSetParams(changesetParams));
  }

  // What has a panel of its own; see `panelParam.ts`. A query-string link (the
  // SEO pages', whose URLs are indexed) opens its first `osm-*` element: the
  // app writes only the hash, so such a link comes from outside.
  const panel =
    panelFromQuery(query) ??
    (document.location.hash ? null : firstOsmElement(query));

  const inspection = panel?.type === 'changeset' ? panel : null;

  if (
    (inspection?.id ?? null) !==
    (getState().changesetInspector.inspected?.id ?? null)
  ) {
    dispatch(changesetsInspect(inspection?.id ?? null));
  }

  // The element the link names, before its diff is in or after; one the diff
  // lacks is dropped by `changesetsUnshownElementProcessor`.
  if (inspection) {
    const { selection } = getState().main;

    const current =
      selection?.type === 'changeset-element' ? selection.id : undefined;

    if (inspection.element !== current) {
      dispatch(
        selectFeature(
          inspection.element
            ? { type: 'changeset-element', id: inspection.element }
            : null,
        ),
      );
    }
  }

  const urlFeatures = parseFeatureParams(
    new URLSearchParams(id === undefined ? search : sq),
  );

  const gpxUrl =
    query['import-url'] ||
    query['gpx-url'] ||
    query['load']; /* `gpx-url` and `load` kept for backward compatibility */

  // `geo=` carries a view too.
  const focus = !parsedQuery['map'] && getMapStateFromUrl().lat === undefined;

  handleOsmElements(
    getState,
    dispatch,
    query,
    focus,
    panel?.type === 'osm' ? panel.id : undefined,
  );

  const embedMapsParam = query['embed-maps'];

  // The maps an embed's switch offers, as the link numbers its presets.
  const linkEmbedItems =
    window.fmEmbedded && typeof embedMapsParam === 'string'
      ? embedMapsParam.split('~').filter(Boolean)
      : null;

  // And what they hold: a custom map only offered, alone or in a preset, stays
  // off.
  const offeredOnly = new Set(
    (linkEmbedItems ?? []).flatMap((item) => {
      const n = presetIdOf(item);

      const types = n === undefined ? undefined : query[`p.${n}`];

      return n === undefined
        ? [item]
        : typeof types === 'string'
          ? types.split('~')
          : [];
    }),
  );

  const customLayerDefsStr = query['custom-layers'];

  const { customLayers } = getState().map;

  const customTypes: string[] = [];

  if (typeof customLayerDefsStr === 'string') {
    const existingCustomLayersDefStrings = customLayers.map((cl) =>
      JSON.stringify(cl),
    );

    try {
      const customLayerDefs = CustomLayerDefArrayCompatSchema.parse(
        JSON.parse(customLayerDefsStr),
      );

      // A named map's source rides along to draw it, not to be drawn.
      const sources = new Set(
        customLayerDefs.flatMap((def) =>
          isNamedMapDef(def) ? [def.source] : [],
        ),
      );

      customTypes.push(
        ...customLayerDefs
          .map((def) => def.type)
          .filter((type) => !sources.has(type)),
      );

      const newCustomLayerDefs = customLayerDefs.filter(
        (cl) => !existingCustomLayersDefStrings.includes(JSON.stringify(cl)),
      );

      if (newCustomLayerDefs.length) {
        // for (const cm of newCustomLayerDefs) {
        //   if ('tileSize' in cm && cm.tileSize) {
        //     cm.scaleWithDpi = true;
        //   }
        // }

        dispatch(mapSetCustomLayers([...customLayers, ...newCustomLayerDefs]));
      }
    } catch {
      // ignore
    }
  }

  // `layers=` names the custom maps it carries in `custom-layers=`. A My Map's
  // link carries them only in history state, so a fresh tab takes any custom
  // id on trust: the map's document brings their definitions. An offline map
  // is known here, or on already: its list loads after a reload reads this.
  const { cachedMaps, layers: onMap } = getState().map;

  const mapStateFromUrl = getMapStateFromUrl(
    (type) =>
      customTypes.includes(type) ||
      (id !== undefined && CUSTOM_ID_RE.test(type)) ||
      cachedMaps.some((cm) => cm.type === type) ||
      onMap.includes(type),
  );

  // The presets the link carries: those alike to one of the account's stand
  // for it, the rest are the link's own.
  let linkPresets: MapPreset[] | undefined;

  let setups: Record<string, LayerSetup> | undefined;

  if (mapStateFromUrl.layers) {
    const inline = mapStateFromUrl.layers.flatMap((item) => {
      const n = presetIdOf(item);

      const preset = n === undefined ? undefined : parsePresetParams(query, n);

      return preset ? [preset] : [];
    });

    const adopted = adoptPresets(
      mapStateFromUrl.layers,
      inline,
      getState().map.presets,
      '',
      sameInLink,
    );

    mapStateFromUrl.layers = adopted.layers;

    linkPresets = adopted.linkPresets;

    // What the link says of each layer it names; one it says nothing of is at
    // its defaults, so the link draws what the screen it came from did. A
    // link from before setups has its shading in `shading=`.
    setups = {};

    const legacyShading = query['shading'];

    // What a removed map the link names sets its replacement up with.
    const aliasSetups = withAliasSetups(
      (typeof query['layers'] === 'string' && linkLayerIds(query['layers'])) ||
        [],
      undefined,
    );

    for (const type of mapStateFromUrl.layers) {
      if (presetIdOf(type) !== undefined) {
        continue;
      }

      const value = query[`${SETUP_PARAM_PREFIX}${type}`];

      setups[type] =
        typeof value === 'string'
          ? parseSetup(value)
          : type === SHADING_SOURCE && typeof legacyShading === 'string'
            ? { shading: parseShading(legacyShading) }
            : (aliasSetups?.[type] ?? {});
    }

    // A map only in the link's presets: its shading and layers from the link,
    // the opacity and kind of one's own drawing of it kept.
    const onMap = new Set(mapStateFromUrl.layers);

    const presetsOnMap = [
      ...(linkPresets ?? []),
      ...getState().map.presets,
    ].filter((p) => onMap.has(presetItem(p.id)));

    for (const { type } of presetsOnMap.flatMap((p) => p.layers)) {
      const value = query[`${SETUP_PARAM_PREFIX}${type}`];

      // Without one the link has the map's defaults: one's own config stays.
      if (onMap.has(type) || setups[type] || typeof value !== 'string') {
        continue;
      }

      setups[type] = withLoadedConfig(
        getState().map.layerSetups[type],
        parseSetup(value),
      );
    }
  }

  // A link from before `layers=` named custom maps has them on top; one a
  // preset of the link holds is not on the map on its own. A link without a
  // base map opens without one, the map background showing.
  if (mapStateFromUrl.layers || customTypes.length) {
    const named = new Set([
      ...(mapStateFromUrl.layers ?? []),
      ...(linkPresets ?? []).flatMap((p) => p.layers.map((l) => l.type)),
      ...getState().map.presets.flatMap((p) =>
        mapStateFromUrl.layers?.includes(presetItem(p.id))
          ? p.layers.map((l) => l.type)
          : [],
      ),
    ]);

    mapStateFromUrl.layers = [
      ...(mapStateFromUrl.layers ?? []),
      ...customTypes.filter(
        (type) => !named.has(type) && !offeredOnly.has(type),
      ),
    ];
  }

  // Before the layers turn on, so one loads with the link's filter at once.
  handleFilters(getState, dispatch, query, {
    linkLayers: mapStateFromUrl.layers,
    // A saved map's link in a fresh tab: its document brings the filter.
    mapBringsGallery: id !== undefined && sq === undefined,
    // An event's link turns the layer on, whatever `layers=` says.
    eventLink: panel?.type === 'event',
  });

  const diff = getMapStateDiffFromUrl(mapStateFromUrl, getState().map);

  const { layerSetups } = getState().map;

  // Compared as a link writes them: parsing shading gives its components new
  // ids, and key order or rounding is no change either.
  const setupsChanged =
    setups !== undefined &&
    Object.entries(setups).some(
      ([type, setup]) =>
        serializeSetup(setup) !== serializeSetup(layerSetups[type] ?? {}),
    );

  // The presets an embed's switch offers, adopted as the ones on the map are.
  let embedMaps: string[] | null = null;

  if (linkEmbedItems) {
    const inline = linkEmbedItems.flatMap((item) => {
      const n = presetIdOf(item);

      const preset = n === undefined ? undefined : parsePresetParams(query, n);

      return preset ? [preset] : [];
    });

    const adopted = adoptPresets(
      linkEmbedItems,
      inline,
      getState().map.presets,
      '',
      sameInLink,
    );

    embedMaps = adopted.layers;

    const known = linkPresets ?? getState().map.linkPresets;

    const added = adopted.linkPresets.filter(
      (preset) => !known.some((k) => k.id === preset.id),
    );

    if (added.length) {
      linkPresets = [...known, ...added];
    }
  }

  if (embedMaps?.join('~') !== getState().main.embedMaps?.join('~')) {
    dispatch(setEmbedMaps(embedMaps));
  }

  const asLinked = (presets: readonly MapPreset[]) =>
    JSON.stringify(presets.map((p) => [p.id, presetUrlParts(p, '')]));

  const linkPresetsChanged =
    linkPresets !== undefined &&
    asLinked(linkPresets) !== asLinked(getState().map.linkPresets);

  if (
    (diff && Object.keys(diff).length) ||
    setupsChanged ||
    linkPresetsChanged
  ) {
    // A link's zoom off the step stays until the user zooms.
    dispatch(
      mapRefocus({
        ...diff,
        freeZoom: true,
        ...(setupsChanged ? { setups } : {}),
        ...(linkPresetsChanged ? { linkPresets } : {}),
      }),
    );
  }

  // After the layers the URL names are on: until here `map.layers` still holds
  // whatever was stored from last time, and the viewshed gates on it.
  handleViewshed(getState, dispatch, query);

  {
    // Unified modal/overlay param. Legacy `document=`/`tip=`/`image=`/`wmc=`
    // links fold into the packed `show=type/arg` form, and so does `manual=`,
    // which the SEO prerender needs: nginx serves no query holding a `/`.
    const showRaw =
      typeof query['show'] === 'string'
        ? query['show']
        : typeof query['document'] === 'string'
          ? `document/${query['document']}`
          : typeof query['manual'] === 'string'
            ? `manual/${query['manual']}`
            : typeof query['tip'] === 'string'
              ? `document/${query['tip']}`
              : typeof query['image'] === 'string'
                ? `gallery-viewer/${query['image']}`
                : typeof query['wmc'] === 'string'
                  ? `wmc/${query['wmc']}`
                  : undefined;

    const next = showRaw === undefined ? null : decodeActiveModal(showRaw);

    const mainNext = next?.type === 'gallery-viewer' ? null : next;

    // First: any `setActiveModal` closes the viewer, so it must not follow the
    // request below.
    if (
      encodeActiveModal(getState().main.activeModal) !==
      encodeActiveModal(mainNext)
    ) {
      dispatch(setActiveModal(mainNext));
    }

    // The gallery viewer owns its own slice state; everything else lives in
    // main.activeModal.
    if (next?.type === 'gallery-viewer') {
      if (getState().gallery.activeImageId !== next.id) {
        dispatch(galleryRequestImage(next.id));
      }
    } else if (getState().gallery.activeImageId) {
      dispatch(galleryClear());
    }
  }

  const embed = query['embed'];

  if ((embed ?? '') !== getState().main.embedFeatures.join(',')) {
    dispatch(
      setEmbedFeatures(
        embed && typeof embed === 'string' ? embed.split(',') : [],
      ),
    );
  }

  const embedUi = query['embed-ui'];

  const nextEmbedUi =
    window.fmEmbedded && typeof embedUi === 'string'
      ? embedUi.split(',').filter(Boolean)
      : null;

  if (nextEmbedUi?.join(',') !== getState().main.embedUi?.join(',')) {
    dispatch(setEmbedUi(nextEmbedUi));
  }

  const objects = query['objects'];

  if ((objects ?? '') !== getState().objects.active.join(';')) {
    dispatch(
      objectsSetFilter(
        objects && typeof objects === 'string' ? objects.split(';') : [],
      ),
    );
  }

  const { track } = query;

  const trackings = !track ? [] : Array.isArray(track) ? track : [track];

  const parsedTd: TrackedDevice[] = [];

  for (const tracking of trackings) {
    if (!tracking) {
      continue;
    }

    const [id = '', ...parts] = tracking.split('/');

    let fromTime: Date | null = null;

    let maxAge: number | null = null;

    let maxCount: number | null = null;

    let label: string | null = null;

    let color: string | null = null;

    let width: number | null = null;

    let splitDistance: number | null = null;

    let splitDuration: number | null = null;

    for (const part of parts) {
      const m = /^([a-z]+):(.+)/.exec(part);

      if (!m) {
        continue;
      }

      const [, type = '', value = ''] = m;

      switch (type) {
        case 'f':
          fromTime = parseDate(value) ?? null;

          break;

        case 'a':
          maxAge = Number.parseInt(value, 10);

          break;

        case 'w':
          width = Number.parseFloat(value);

          break;

        case 'c':
          color = value;

          break;

        case 'n':
          maxCount = Number.parseInt(value, 10);

          break;

        case 'l':
          label = value;

          break;

        case 'sd':
          splitDistance = Number.parseInt(value, 10);

          break;

        case 'st':
          splitDuration = Number.parseInt(value, 10);

          break;

        default:
          break;
      }
    }

    parsedTd.push({
      token: id,
      fromTime,
      maxAge,
      maxCount,
      label,
      width,
      color,
      splitDistance,
      splitDuration,
    });
  }

  const { trackedDevices } = getState().tracking;

  outer: for (const newTd of parsedTd) {
    for (const trackedDevice of trackedDevices) {
      if (trackedDevicesEquals(trackedDevice, newTd)) {
        continue outer;
      }
    }

    dispatch(trackingActions.setTrackedDevices(parsedTd));

    break;
  }

  const fq = query['follow'];

  // A device's token, all digits or not: tokens are strings throughout.
  // TODO Back to an entry without `follow=` keeps following.
  if (typeof fq === 'string' && getState().map.followedDevice !== fq) {
    dispatch(trackingActions.follow(fq));
  }

  const noteId = panel?.type === 'osm-note' ? panel.id : null;

  const selectedNoteId = selectedOsmNoteId(getState());

  if (noteId !== null) {
    if (selectedNoteId !== noteId) {
      dispatch(selectFeature({ type: 'osm-note', id: noteId }));
    }
  } else if (selectedNoteId !== null) {
    dispatch(selectFeature(null));
  }

  // After `layers=`, which would otherwise turn the events layer off again.
  const eventId = panel?.type === 'event' ? panel.id : null;

  const selectedEvent = selectedEventId(getState());

  if (eventId !== null) {
    if (selectedEvent !== eventId) {
      if (!eventsLayerOnSelector(getState())) {
        dispatch(mapToggleLayer({ type: EVENTS_LAYER, enable: true }));
      }

      dispatch(selectFeature({ type: 'event', id: eventId }));
    }
  } else if (selectedEvent !== null) {
    dispatch(selectFeature(null));
  }

  const wikiId = panel?.type === 'wiki' ? panel.id : null;

  const selectedWiki = selectedWikiId(getState());

  if (wikiId !== null) {
    if (selectedWiki !== wikiId) {
      // Its marker shown, as an event's is, for the panel to pan to.
      if (!wikiLayerOnSelector(getState())) {
        dispatch(mapToggleLayer({ type: WIKI_LAYER, enable: true }));
      }

      dispatch(selectFeature({ type: 'wiki', id: wikiId }));
    }
  } else if (selectedWiki !== null) {
    dispatch(selectFeature(null));
  }

  const weatherId = panel?.type === 'weather' ? panel.id : null;

  const selection = getState().main.selection;

  const selectedWeather = selection?.type === 'weather' ? selection.id : null;

  if (weatherId !== null) {
    if (selectedWeather !== weatherId) {
      // TODO the label isn't in the URL, so Back retitles by the geocoder.
      dispatch(selectFeature({ type: 'weather', id: weatherId }));
    }
  } else if (selectedWeather !== null) {
    dispatch(selectFeature(null));
  }

  // After `objects=`, whose POIs an object selection waits for.
  handleSelectedElement(getState, dispatch, panel, focus);

  // A panel's element has a fit of its own, `follow=` says where to go, and a
  // saved map brings its view.
  requestLinkFit(
    focus && !panel && !query['follow'] && !restore
      ? osmElementsOf(query)
      : null,
    getState(),
  );

  // Those on the map already; `osmLoadProcessor` calls it for the rest.
  void fitToLinkedElements(dispatch, getState);

  handleElementHistory(getState, dispatch, panel);

  handleElevationChart(getState, dispatch, query, restore !== null);

  // A `track-uid=` / `import-url=` link is nothing but its track.
  const request: EntryRequest = {
    items: urlFeatures,
    tr,
    remote:
      typeof trackUID === 'string'
        ? { trackUID }
        : typeof gpxUrl === 'string'
          ? { gpxUrl }
          : undefined,
    mapId: id,
    colorize,
  };

  const entry = openEntry(store, request);

  if (restore) {
    dispatch(
      mapsRestore({ ...restore, entry, ownContent: hasOwnContent(request) }),
    );
  }

  setUrlUpdatingEnabled(true);
}

/**
 * The `point=`, `line=` and `polygon=` params in the order written, with the
 * legacy measurement and info-point spellings.
 */
export function parseFeatureParams(params: URLSearchParams): WireItem[] {
  const items: WireItem[] = [];

  for (const [key, value] of params) {
    if (
      key === 'point' ||
      key === 'info-point' ||
      key === 'elevation-measurement-point'
    ) {
      const point = parseDrawingPointParam(value);

      if (point) {
        items.push({ kind: 'point', point: withoutUndefined(point) });
      }

      continue;
    }

    if (
      key !== 'distance-measurement-points' &&
      key !== 'area-measurement-points' &&
      key !== 'line' &&
      key !== 'polygon'
    ) {
      continue;
    }

    // `s` so the style fields survive a label written on several lines: a bare
    // `.` stops at a newline and would drop every field after it.
    // biome-ignore lint/suspicious/noControlCharactersInRegex: I am aware of this
    const m = /([^;\x1e]*)([;\x1e][\s\S]*)?/.exec(value);

    if (!m) {
      continue;
    }

    const fields = parseColorAndLabel(m[2] ?? '');

    const { points, breaks } = parseVertices(m[1]!, fields.columns);

    if (points.length > 0) {
      // `H` is geometry-only (the index of the polygon this ring is a hole
      // of, and its member), so it stays out of the style-field codec.
      // biome-ignore lint/suspicious/noControlCharactersInRegex: the field separator
      const holeOf = /\x1eH(\d+)(?:\.(\d+))?/.exec(m[2] ?? '');

      items.push({
        kind: 'line',
        line: withoutUndefined({
          type:
            key === 'distance-measurement-points' || key === 'line'
              ? 'line'
              : 'polygon',
          points,
          ...fields,
          breaks: breaks.length ? breaks : undefined,
          holeOf: holeOf ? Number(holeOf[1]) : undefined,
          member: holeOf?.[2] ? Number(holeOf[2]) : undefined,
        }),
      });
    }
  }

  // An old link's label for its single info point.
  const ipl = params.get('info-point-label');

  const first = items.find((item) => item.kind === 'point');

  if (ipl && first?.kind === 'point') {
    first.point = { ...first.point, label: decodeURIComponent(ipl) };
  }

  return items;
}

function withoutUndefined<T extends object>(o: T): T {
  return Object.fromEntries(
    Object.entries(o).filter(([, v]) => v !== undefined),
  ) as T;
}

/**
 * Re-applies a deferred `elevation-chart=` once the feature it names is in the
 * store — a drawn line is named by position and has no id until then. A no-op
 * when nothing is held, and the hold expires per `takeChartRequest`.
 */
export function applyElevationChartFromUrl(
  getState: () => RootState,
  dispatch: Dispatch<RootAction>,
) {
  const { loadMeta, restoring } = getState().myMaps;

  const honoured = takeChartRequest(
    (raw) => parseChartTarget(getState, raw),
    Boolean(loadMeta || restoring),
  );

  if (!honoured) {
    return;
  }

  const { target, range } = honoured;

  if (!targetsEqual(getState().elevationChart.target, target)) {
    dispatch(elevationChartOpen(target, { fromUrl: true }));
  }

  // Only a stretch it actually names: a deferred request has nothing to clear —
  // the open above already did, where the target changed — and by now the chart
  // may be marked by hand.
  if (range) {
    syncChartRange(getState, dispatch, range);
  }
}

/**
 * Applies the stretch a URL marked out. Always after the open, which starts a
 * new target's chart clean; only when it differs, so a URL that says nothing new
 * dispatches nothing.
 */
function syncChartRange(
  getState: () => RootState,
  dispatch: Dispatch<RootAction>,
  range: ChartRange | null,
) {
  const current = getState().elevationChart.range;

  if (range?.from !== current?.from || range?.to !== current?.to) {
    dispatch(elevationChartSetRange(range));
  }
}

/** The target an `elevation-chart=` value names, if it can be resolved now. */
function parseChartTarget(
  getState: () => RootState,
  raw: string,
): ElevationChartTarget | null {
  const slash = raw.indexOf('/');

  const type = slash < 0 ? raw : raw.slice(0, slash);

  // A token may itself contain a slash, so the key is everything after the
  // first one.
  const key = slash < 0 ? undefined : raw.slice(slash + 1);

  switch (type) {
    case 'route-planner':
    case 'track-viewer':
    case 'gps-recorder':
      return { type };

    case 'tracking':
      return key ? { type: 'tracking', token: key } : null;

    // An older link's drawn line, now one of the map's features.
    case 'drawing':
      return getState().trackViewer.trackGeojson
        ? { type: 'track-viewer' }
        : null;

    default:
      return null;
  }
}

/**
 * `elevation-chart=` — which feature's profile is shown, if any: a drawn line
 * names its position (`drawing/2`), a tracked device its token. Whether a
 * target that doesn't resolve yet is worth waiting for is the resolver's call,
 * not this one's; `mapPending` only says whether a map is still to arrive with
 * content this could name.
 */
function handleElevationChart(
  getState: () => RootState,
  dispatch: Dispatch<RootAction>,
  query: Record<string, string | string[]>,
  mapPending = false,
) {
  const raw = query['elevation-chart'];

  const target =
    typeof raw === 'string' ? parseChartTarget(getState, raw) : null;

  const asked = parseChartRange(query['elevation-chart-range']);

  holdChartRequest(
    target === null && typeof raw === 'string' ? raw : null,
    mapPending,
    asked,
  );

  if (!targetsEqual(getState().elevationChart.target, target)) {
    dispatch(
      target
        ? elevationChartOpen(target, { fromUrl: true })
        : elevationChartClose(),
    );
  }

  syncChartRange(getState, dispatch, target ? asked : null);
}

/** `elevation-chart-range=<from>,<to>` — metres along the profile. */
function parseChartRange(
  raw: string | string[] | undefined,
): ChartRange | null {
  if (typeof raw !== 'string') {
    return null;
  }

  const [from, to] = raw.split(',').map(Number);

  return from !== undefined &&
    to !== undefined &&
    Number.isFinite(from) &&
    Number.isFinite(to) &&
    to > from &&
    from >= 0
    ? { from, to }
    : null;
}

// TODO use some generic deep compare fn
function trackedDevicesEquals(td1: TrackedDevice, td2: TrackedDevice): boolean {
  return (
    td1.token === td2.token &&
    td1.fromTime?.getTime() === td2.fromTime?.getTime() &&
    td1.maxAge === td2.maxAge &&
    td1.maxCount === td2.maxCount &&
    td1.label === td2.label
  );
}

/** The elements the `osm-node` / `osm-way` / `osm-relation` params name. */
function osmElementsOf(
  query: Record<string, string | string[]>,
): OsmFeatureId[] {
  return osmElementTypes.flatMap((elementType) => {
    const param = query[`osm-${elementType}`];

    return (param === undefined ? [] : Array.isArray(param) ? param : [param])
      .map((value) => parseInt(value, 10))
      .filter((id) => id > 0)
      .map((id): OsmFeatureId => ({ type: 'osm', elementType, id }));
  });
}

function firstOsmElement(
  query: Record<string, string | string[]>,
): PanelParam | null {
  const [first] = osmElementsOf(query);

  return first ? { type: 'osm', id: first } : null;
}

/**
 * Brings the shown OSM elements in line with the `osm-node` / `osm-way` /
 * `osm-relation` params, each of which can appear any number of times: what
 * they name is kept. A previewed result goes, unless `panel=` names it (see
 * `handleSelectedElement`).
 *
 * A load that is already in flight has its element among the shown results
 * (as a placeholder), so it isn't started again by a second location change
 * arriving before it lands. Shown results the URL can't name — a WMS or a
 * plain-coordinates one — are left alone: they are no more contradicted by
 * these params than they are described by them.
 */
function handleOsmElements(
  getState: () => RootState,
  dispatch: Dispatch<RootAction>,
  query: Record<string, string | string[]>,
  focus: boolean,
  selected: OsmFeatureId | undefined,
): void {
  const wanted = osmElementsOf(query);

  const shown = getState()
    .search.selectedResults.map(({ id }) => id)
    .filter((id): id is OsmFeatureId => id.type === 'osm' && id.id > 0);

  for (const id of shown) {
    if (
      !wanted.some((w) => featureIdsEqual(w, id)) &&
      !(selected && featureIdsEqual(selected, id))
    ) {
      dispatch(searchUnselectResult(id));
    }
  }

  // In one go, so a link naming many elements is one batch rather than a
  // separate load each.
  const toLoad = wanted.filter(
    (id) => !shown.some((s) => featureIdsEqual(s, id)),
  );

  if (toLoad.length > 0) {
    dispatch(osmLoad({ ids: toLoad, focus, pin: true }));
  }

  // An element the URL names that is currently the previewed one is neither
  // loaded (it is already shown) nor taken off (it is wanted), so it is
  // promoted here: the URL carries kept results, and one left transient would
  // be dropped from the very entry it was just restored from.
  const { previewId } = getState().search;

  if (previewId && wanted.some((w) => featureIdsEqual(w, previewId))) {
    dispatch(searchKeepResult(previewId));
  }
}

/** `panel=`'s `/history`: the element's versions shown, or back to its details. */
function handleElementHistory(
  getState: () => RootState,
  dispatch: Dispatch<RootAction>,
  panel: PanelParam | null,
) {
  const { history, inspected } = getState().changesetInspector;

  if (panel?.type !== 'osm' && panel?.type !== 'object') {
    // An inspection may be drilled into from it; nothing else is under it.
    if (history && !inspected && panel?.type !== 'changeset') {
      dispatch(changesetsShowHistory(null));
    }

    return;
  }

  const { id } = panel;

  const shown = history !== null && featureIdsEqual(history.id, id);

  const { main, objects } = getState();

  // A POI the link can't bring (no `objects=`) has no details to hold it.
  const hosted =
    panel.type === 'osm' ||
    (main.selection?.type === 'objects' &&
      featureIdsEqual(main.selection.id, id)) ||
    (objects.awaitedSelection !== null &&
      featureIdsEqual(objects.awaitedSelection, id));

  if (panel.history && !shown && hosted) {
    dispatch(
      changesetsShowHistory({
        id,
        selection:
          panel.type === 'osm'
            ? { type: 'search', id }
            : { type: 'objects', id },
      }),
    );
  } else if (!panel.history && shown && !inspected) {
    dispatch(changesetsShowHistory(null));
  }
}

/**
 * `panel=`'s OSM element (a search result, kept or only looked at) or POI.
 * Absent, such a selection is let go.
 */
function handleSelectedElement(
  getState: () => RootState,
  dispatch: Dispatch<RootAction>,
  panel: PanelParam | null,
  focus: boolean,
) {
  const state = getState();

  const { selection } = state.main;

  // A POI awaited for another link is no longer wanted.
  if (
    state.objects.awaitedSelection &&
    !(
      panel?.type === 'object' &&
      featureIdsEqual(panel.id, state.objects.awaitedSelection)
    )
  ) {
    dispatch(objectsAwaitSelection(null));
  }

  if (panel?.type === 'osm') {
    if (
      selection?.type === 'search' &&
      featureIdsEqual(selection.id, panel.id)
    ) {
      return;
    }

    const shown = state.search.selectedResults.some((result) =>
      featureIdsEqual(result.id, panel.id),
    );

    // Shown — kept, maybe still loading — it is only selected; else it is
    // looked at, a stand-in its own load fills.
    dispatch(
      shown
        ? selectFeature({ type: 'search', id: panel.id })
        : searchSelectResult({ result: loadingResult(panel.id), focus }),
    );

    return;
  }

  if (panel?.type === 'object') {
    if (
      !(
        selection?.type === 'objects' && featureIdsEqual(selection.id, panel.id)
      )
    ) {
      if (state.objects.objects.some((o) => featureIdsEqual(o.id, panel.id))) {
        dispatch(selectFeature({ type: 'objects', id: panel.id }));
      } else {
        // What else has a panel goes now, or it would be written back over
        // the link's POI; deselecting lets go of an awaited one, so first.
        if (hasPanel(selection?.type)) {
          dispatch(selectFeature(null));
        }

        // Without `objects=` no fetch would bring it.
        if (state.objects.active.length > 0) {
          dispatch(objectsAwaitSelection(panel.id));
        }
      }
    }

    return;
  }

  if (
    selection?.type === 'objects' ||
    // A result picked by name, its panel not opened, is in no `panel=` to
    // lack, so it stays.
    (selection?.type === 'search' &&
      selection.id.type === 'osm' &&
      state.main.detailsShown)
  ) {
    dispatch(selectFeature(null));
  }
}

/**
 * The photo and events filters a link sets — to exactly its params, so none
 * clears one — or leaves remembered: with `layers=`, a layer's filter while it
 * turns the layer on; without, when the link carries that filter.
 */
function handleFilters(
  getState: () => RootState,
  dispatch: Dispatch<RootAction>,
  query: Record<string, string | string[]>,
  {
    linkLayers,
    mapBringsGallery,
    eventLink,
  }: {
    linkLayers: string[] | undefined;
    mapBringsGallery: boolean;
    eventLink: boolean;
  },
) {
  const sets = (layer: string, hasParams: boolean) =>
    linkLayers ? linkLayers.includes(layer) : hasParams;

  const gallery = galleryFilterFromQuery(query);

  // Only when it differs: every hash change would otherwise refetch.
  if (
    !mapBringsGallery &&
    sets(GALLERY_LAYER, !isGalleryFilterEmpty(gallery)) &&
    !sameGalleryFilter(getState().gallerySettings.filter, gallery)
  ) {
    dispatch(gallerySetFilter(gallery));
  }

  const events = filterFromQuery(query);

  if (
    (eventLink || sets(EVENTS_LAYER, !isFilterEmpty(events))) &&
    !sameFilter(getState().eventsSettings.filter, events)
  ) {
    dispatch(eventsSetFilter(events));
  }

  const gcb = GalleryColorizeBySchema.safeParse(query['gallery-cb']);

  if (gcb.success) {
    dispatch(galleryColorizeBy(gcb.data));
  }

  const cb = query['events-cb'];

  const by = EventsColorizeBySchema.safeParse(cb);

  if (by.success || cb === 'none') {
    dispatch(eventsColorizeBy(by.success ? by.data : null));
  }
}

function parseColorAndLabel(m: string): ReturnType<typeof parseStyleFields> {
  // compatibility
  if (m.startsWith(',') || m.startsWith(';')) {
    return m[1] === '#'
      ? { color: m.slice(1, 8), label: m.slice(9) }
      : { label: m.replace(/^[,;]*/, '') };
  }

  if (m.startsWith('\x1e')) {
    return parseStyleFields(m);
  }

  return {};
}

/**
 * Parses the `\x1e`-separated style field string shared by the drawing
 * geometry params and the per-feature default-style params (`track-style`,
 * `objects-style`, `search-style`). Field codes: `L`abel, `C`olor,
 * `F`illColor, `W`idth, `D`ashArray, line`K`ap, line`J`oin, `S`hape
 * (markerType), `I`con, `P`roperties and their typed values (`Q`), keys kept
 * verbatim (`M`), and for
 * recorded data the `V`alue columns,
 * the import's `fm:kind` (`Y`) and its `_gpxType` (`G`). A leading separator is
 * tolerated. Only present fields are returned.
 */
export function parseStyleFields(s: string): {
  label?: string;
  color?: string;
  fillColor?: string;
  width?: number;
  dashArray?: number[];
  lineCap?: LineCap;
  lineJoin?: LineJoin;
  markerType?: 'pin' | 'square' | 'ring';
  icon?: string;
  props?: DrawingProps;
  typed?: Record<string, TypedValue>;
  verbatim?: Verbatim;
  columns?: string[];
  kind?: string;
  gpxType?: string;
} {
  const out: ReturnType<typeof parseStyleFields> = {};

  for (const field of s.split('\x1e')) {
    if (!field) {
      continue;
    }

    if (field[0] === 'L') {
      out.label = field.slice(1);
    } else if (field[0] === 'C') {
      out.color = field.slice(1);
    } else if (field[0] === 'F') {
      out.fillColor = field.slice(1);
    } else if (field[0] === 'W') {
      out.width = Number(field.slice(1)) || undefined;
    } else if (field[0] === 'D') {
      out.dashArray = field.slice(1)
        ? field.slice(1).split(',').map(Number)
        : undefined;
    } else if (field[0] === 'K') {
      out.lineCap =
        field[1] === 'b'
          ? 'butt'
          : field[1] === 's'
            ? 'square'
            : field[1] === 'r'
              ? 'round'
              : undefined;
    } else if (field[0] === 'J') {
      out.lineJoin =
        field[1] === 'm'
          ? 'miter'
          : field[1] === 'b'
            ? 'bevel'
            : field[1] === 'r'
              ? 'round'
              : undefined;
    } else if (field[0] === 'S') {
      out.markerType =
        field[1] === 's'
          ? 'square'
          : field[1] === 'r'
            ? 'ring'
            : field[1] === 'p'
              ? 'pin'
              : undefined;
    } else if (field[0] === 'I') {
      out.icon = field.slice(1) || undefined;
    } else if (field[0] === 'P') {
      out.props = normalizeProps(Object.fromEntries(parsePairs(field)));
    } else if (field[0] === 'Q') {
      // Each value JSON; a string is `P`'s, and a key the editor owns
      // (`coordinateProperties`, `freemap:*`) no datum, so both are skipped.
      const typed = parsePairs(field).flatMap(([key, text]) => {
        try {
          const value: unknown = JSON.parse(text);

          return typeof value !== 'string' && isDataKey(key)
            ? [[key, value as TypedValue] as const]
            : [];
        } catch {
          // Not JSON: a hand-edited link.
          return [];
        }
      });

      if (typed.length) {
        out.typed = Object.fromEntries(typed);
      }
    } else if (field[0] === 'M') {
      const verbatim = parsePairs(field).filter(([key]) =>
        (VERBATIM_KEYS as readonly string[]).includes(key),
      );

      if (verbatim.length) {
        out.verbatim = Object.fromEntries(verbatim) as Verbatim;
      }
    } else if (field[0] === 'V') {
      out.columns = field.slice(1).split('\x1f');
    } else if (field[0] === 'Y') {
      out.kind = field.slice(1);
    } else if (field[0] === 'G') {
      out.gpxType = field.slice(1);
    }
  }

  return out;
}

/**
 * Applies `<prefix>-colorize-by` and `<prefix>-colorize-legend` to one feature's
 * colorize settings.
 *
 * The mode is parsed rather than trusted: an unknown one would reach
 * `colorizers[mode]` as undefined and take the colorize render with it.
 *
 * **Neither is applied unless the URL names it.** Both are persisted
 * preferences, and both are written only while the feature has a line to color,
 * so treating absence as a value would wipe a stored choice on every plain
 * `freemap.sk/` visit, and again whenever a route or track is deleted. What the
 * URL cannot say is "colorize nothing" — a link omitting the mode leaves the
 * reader's own, which is the right answer for the reader's own map.
 */
function handleColorize(
  dispatch: Dispatch,
  query: Record<string, string | string[]>,
  prefix: string,
  current: () => { mode: ColorizingMode | null; legend: boolean },
  setMode: (mode: ColorizingMode | null) => RootAction,
  setLegend: (shown: boolean) => RootAction,
) {
  const mode = ColorizingModeSchema.safeParse(
    query[`${prefix}-colorize-by`],
  ).data;

  if (mode && current().mode !== mode) {
    dispatch(setMode(mode));
  }

  // Only alongside a mode, and only spelled as written: the pair is always
  // written together, so a legend flag arriving alone is a hand-edited URL, and
  // honoring it would overwrite a stored preference over nothing. Anything but
  // `0`/`1` is ignored rather than read as "hide".
  const legend = query[`${prefix}-colorize-legend`];

  if (mode && (legend === '0' || legend === '1')) {
    const shown = legend === '1';

    if (current().legend !== shown) {
      dispatch(setLegend(shown));
    }
  }
}

/**
 * The data's coloring: content, unlike the route's and tracking's, so a link
 * without it has none. It goes to the entry, whose data it comes with. The
 * legend flag stays a preference, as in {@link handleColorize}.
 */
function dataColorize(
  getState: () => RootState,
  dispatch: Dispatch,
  query: Record<string, string | string[]>,
): DataColorize {
  const mode =
    ColorizingModeSchema.safeParse(query['track-colorize-by']).data ?? null;

  const propText = query['track-colorize-prop'];

  const prop =
    (!mode &&
      typeof propText === 'string' &&
      parsePropertyColorize(propText)) ||
    null;

  const legend = query['track-colorize-legend'];

  if ((mode || prop) && (legend === '0' || legend === '1')) {
    const shown = legend === '1';

    if (getState().trackViewerSettings.colorizeLegend !== shown) {
      dispatch(dataViewerSetColorizeLegend(shown));
    }
  }

  return { colorizeTrackBy: mode, colorizeByProperty: prop };
}

/**
 * Read-only, load-time style overrides (useful for map embedding). Each param
 * value is a `\x1e`-separated style field string (same codec as the drawing
 * geometry params; see {@link parseStyleFields}). Not written back to the URL.
 *
 * - `track-style` — default style for unstyled imported track-viewer features
 * - `objects-style` — POI marker color (`C`) and shape (`S`)
 * - `search-style` — search / map-details result `C`olor, `F`illColor, `W`idth
 */
function handleFeatureStyles(
  getState: () => RootState,
  dispatch: Dispatch,
  query: Record<string, string | string[]>,
) {
  const trackStyle = query['track-style'];

  if (typeof trackStyle === 'string') {
    const f = parseStyleFields(trackStyle);

    const cur = getState().trackViewerSettings.style;

    const next = {
      color: f.color ?? cur.color,
      fillColor: f.fillColor ?? cur.fillColor,
      width: f.width ?? cur.width,
      dashArray: f.dashArray ?? cur.dashArray,
      lineCap: f.lineCap ?? cur.lineCap,
      lineJoin: f.lineJoin ?? cur.lineJoin,
      markerType: f.markerType ?? cur.markerType,
    };

    if (JSON.stringify(next) !== JSON.stringify(cur)) {
      dispatch(dataViewerSetStyle(next));
    }
  }

  const objectsStyle = query['objects-style'];

  if (typeof objectsStyle === 'string') {
    const f = parseStyleFields(objectsStyle);

    const cur = getState().objectsSettings;

    const next = {
      selectedIcon: f.markerType ?? cur.selectedIcon,
      color: f.color ?? cur.color,
    };

    if (next.selectedIcon !== cur.selectedIcon || next.color !== cur.color) {
      dispatch(objectsSetStyle(next));
    }
  }

  const searchStyle = query['search-style'];

  if (typeof searchStyle === 'string') {
    const f = parseStyleFields(searchStyle);

    const cur = getState().searchSettings.resultStyle;

    const next = {
      color: f.color ?? cur.color,
      fillColor: f.fillColor ?? cur.fillColor,
      width: f.width ?? cur.width,
      dashArray: f.dashArray ?? cur.dashArray,
      lineCap: f.lineCap ?? cur.lineCap,
      lineJoin: f.lineJoin ?? cur.lineJoin,
      markerType: f.markerType ?? cur.markerType,
    };

    if (JSON.stringify(next) !== JSON.stringify(cur)) {
      dispatch(searchSetResultStyle(next));
    }
  }
}

/**
 * The toposcope dial's own settings — a `\x1e`-separated field string; see
 * `serializeToposcope`. Its centre and rays are drawn points and arrive with
 * the `point=` params instead.
 */
function handleToposcope(
  getState: () => RootState,
  dispatch: Dispatch,
  query: Record<string, string | string[]>,
) {
  const param =
    typeof query['toposcope'] === 'string' ? query['toposcope'] : '';

  // Compared through the serializer that wrote it rather than field by field,
  // so a setting added later can't be left out of the comparison and quietly
  // stop arriving.
  if (param !== serializeToposcope(getState().toposcope)) {
    dispatch(toposcopeSet(parseToposcope(param)));
  }
}

/**
 * `panorama=` the viewpoint, `panorama-az=` the bearing, `panorama-tilt=` the
 * vertical band, `panorama-fov=` how much horizon, `panorama-sky=` and
 * `panorama-date=` the sky paths and their day; see `panoramaUrl.ts` for the
 * formats. The picture is not in the link: arriving with a viewpoint renders it
 * again, which is the same explicit action a click on the map is.
 *
 * A link's framing is applied whatever the standing preference — what the
 * sender framed is part of what they are showing. Under a slice the bearing is
 * which way it faces, so it has to be read before the viewpoint renders.
 */
function handlePanorama(
  getState: () => RootState,
  dispatch: Dispatch,
  query: Record<string, string | string[]>,
) {
  const { viewpoint, azimuth } = getState().panorama;

  // Compared through the serializer that wrote it: a full coordinate rounded on
  // the way out would otherwise read back as a different place and pay for a
  // whole render on every step through the history.
  const next = parsePanoramaViewpoint(
    typeof query['panorama'] === 'string' ? query['panorama'] : '',
  );

  if (!next) {
    if (viewpoint) {
      dispatch(panoramaClear());
    }

    return;
  }

  // Without its panel there is nothing to render into, and a render is seconds
  // of somebody else's server.
  if (!isToolOpen(getState(), 'panorama')) {
    return;
  }

  // A full turn's `fovDeg` is not written, so a link without the param says
  // "the whole horizon" rather than "leave whatever was set" — the sender's
  // framing is what a link carries.
  const fov =
    parsePanoramaFov(
      typeof query['panorama-fov'] === 'string' ? query['panorama-fov'] : '',
    ) ?? FOV_FULL;

  if (fov !== getState().panoramaSettings.fovDeg) {
    dispatch(panoramaSetSettings({ fovDeg: fov }));
  }

  const az = Number(query['panorama-az']);

  if (Number.isFinite(az)) {
    if (az !== azimuth) {
      dispatch(panoramaSetAzimuth(az));
    }

    // Under a slice the bearing is the strip's own, and it decides the render:
    // set after the fov, which centres the strip on the view it replaces.
    if (!isFullTurn(fov) && Math.round(az) !== getState().panorama.renderAz) {
      dispatch(panoramaSetRenderAz(az));
    }
  }

  const tilt = parsePanoramaTilt(
    typeof query['panorama-tilt'] === 'string' ? query['panorama-tilt'] : '',
  );

  const settings = getState().panoramaSettings;

  if (
    tilt &&
    serializePanoramaTilt({ ...settings, ...tilt }) !==
      serializePanoramaTilt(settings)
  ) {
    dispatch(panoramaSetSettings(tilt));
  }

  // Absent is the default and invalid is ignored, for the sky and its date alike.
  const skyParam = query['panorama-sky'];

  const sky =
    skyParam === undefined
      ? DEFAULT_PANORAMA_SKY
      : parsePanoramaSky(typeof skyParam === 'string' ? skyParam : '');

  const { showSun, showMoon } = getState().panoramaSettings;

  if (sky && (sky.showSun !== showSun || sky.showMoon !== showMoon)) {
    dispatch(panoramaSetSettings(sky));
  }

  const dateParam = query['panorama-date'];

  const date =
    dateParam === undefined
      ? null
      : parsePanoramaDate(typeof dateParam === 'string' ? dateParam : '');

  if (dateParam === undefined || date) {
    const skyDate = date === localToday() ? null : date;

    if (skyDate !== getState().panorama.skyDate) {
      dispatch(panoramaSetSkyDate(skyDate));
    }
  }

  if (
    !viewpoint ||
    serializePanoramaViewpoint(viewpoint) !== serializePanoramaViewpoint(next)
  ) {
    dispatch(panoramaPick(next));
  }
}

/**
 * `viewshed=lat,lon,radiusKm` — where one stands and how far it looks. The
 * overlay is not in the link: arriving with a viewpoint computes it again.
 */
function handleViewshed(
  getState: () => RootState,
  dispatch: Dispatch,
  query: Record<string, string | string[]>,
) {
  const { viewpoint } = getState().viewshed;

  // The layer being off keeps the viewpoint on purpose, and stops the URL
  // carrying the param — which must not read as "the viewshed went".
  if (!getState().map.layers.includes(VIEWSHED_LAYER)) {
    return;
  }

  const next = parseViewshed(
    typeof query['viewshed'] === 'string' ? query['viewshed'] : '',
  );

  if (!next) {
    if (viewpoint) {
      dispatch(viewshedClear());
    }

    return;
  }

  const state = getState();

  const premium = isPremium(state.auth.user);

  // Stored as what this account may actually have: a free reader of a premium
  // 300 km link is looking at 20, and keeping the 300 would spring it on them
  // the day they buy premium. Compared against the granted figure too, which is
  // what the URL was written from, so an account reading its own link back does
  // not store the clamp over the range it asked for. Before the pick, so a link
  // naming both is computed at the radius it names.
  if (
    next.radiusKm !== undefined &&
    next.radiusKm !== grantedRadiusKm(state.viewshedSettings.radiusKm, premium)
  ) {
    dispatch(
      viewshedSetSettings({
        radiusKm: grantedRadiusKm(next.radiusKm, premium),
      }),
    );
  }

  // Before the pick too, so the first render is drawn with them. What the link
  // leaves out is the default, not the reader's own: it shows the sender's.
  const { radiusKm: _, ...defaults } = viewshedSettingsInitialState;

  const settings = {
    ...defaults,
    ...parseViewshedSettings(
      typeof query['viewshed-settings'] === 'string'
        ? query['viewshed-settings']
        : '',
    ),
  };

  const current = getState().viewshedSettings;

  if (
    (Object.keys(settings) as (keyof typeof settings)[]).some(
      (key) => settings[key] !== current[key],
    )
  ) {
    dispatch(viewshedSetSettings(settings));
  }

  // Only the viewpoint pays for a render, as a click on the map does; a step
  // through the history that moved only the radius stages it and offers Update.
  if (!viewpoint || !sameViewpoint(viewpoint, next.viewpoint)) {
    dispatch(viewshedPick(next.viewpoint));
  }
}

const COORD = String.raw`-?\d+(?:\.\d+)?`;

// The elevation as JS writes a number, which may be in exponent form.
const ELE = String.raw`-?\d+(?:\.\d+)?(?:e[-+]?\d+)?`;

// A multi-point's further members only before a field or the end: what else
// follows a `,` is a legacy label.
const POINT_PARAM = new RegExp(
  String.raw`^(${COORD})\/(${COORD})(?:\/(${ELE}))?((?:,${COORD}\/${COORD}(?:\/${ELE})?)*(?=\x1e|$))?([\s\S]*)$`,
);

/**
 * One `point=` value: `lat/lon[/ele]`, a multi-point's further members after
 * commas, then optional style fields. Returns
 * `undefined` for anything that isn't a pair of coordinates.
 *
 * The tail is matched with `[\s\S]` rather than `.` because a label may be
 * written on several lines — a bare `.` stops at the newline, the match then
 * fails against the anchored end, and the point is dropped altogether.
 */
export function parseDrawingPointParam(value: string | undefined) {
  const m = value ? POINT_PARAM.exec(value) : null;

  if (!m) {
    return undefined;
  }

  const { label, color, markerType, icon, props, typed, verbatim, kind } =
    parseColorAndLabel(m[5] ?? '');

  return {
    coords: { lat: parseFloat(m[1]!), lon: parseFloat(m[2]!) },
    ...(m[3] !== undefined && { ele: parseFloat(m[3]) }),
    ...(m[4] && {
      more: m[4]
        .slice(1)
        .split(',')
        .map((member) => {
          const [lat, lon, ele] = member.split('/');

          return {
            lat: parseFloat(lat!),
            lon: parseFloat(lon!),
            ...(ele !== undefined && { ele: parseFloat(ele) }),
          };
        }),
    }),
    label,
    color,
    markerType,
    icon,
    props,
    typed,
    verbatim,
    kind,
  };
}

/**
 * A line param's vertices: `lat/lon` and its values in `columns` order, empty
 * where missing; an empty vertex between two segments. `time` comes as the
 * seconds since the previous one, after an absolute first.
 */
function parseVertices(
  text: string,
  columns: string[] | undefined,
): { points: WireVertex[]; breaks: number[] } {
  const time = columns?.indexOf('time') ?? -1;

  const points: WireVertex[] = [];

  const breaks: number[] = [];

  let previousMs: number | undefined;

  for (const item of text.split(',')) {
    if (item === '') {
      if (points.length && breaks.at(-1) !== points.length) {
        breaks.push(points.length);
      }

      continue;
    }

    const [lat, lon, ...rest] = item.split('/');

    const latLon = [parseFloat(lat ?? ''), parseFloat(lon ?? '')];

    if (latLon.some(Number.isNaN)) {
      continue;
    }

    const v = (columns ?? []).map((_, i): number | null => {
      const value = rest[i] ? Number(rest[i]) : Number.NaN;

      if (!Number.isFinite(value)) {
        return null;
      }

      if (i !== time) {
        return value;
      }

      const ms = Math.round(value * 1000) + (previousMs ?? 0);

      previousMs = ms;

      return ms / 1000;
    });

    points.push({
      lat: latLon[0]!,
      lon: latLon[1]!,
      id: points.length,
      ...(columns?.length && { v }),
    });
  }

  // A break after the last vertex starts nothing.
  return {
    points,
    breaks: breaks.filter((at) => at < points.length),
  };
}

function handleSearchQuery(
  dispatch: Dispatch,
  query: Record<string, string | string[]>,
) {
  if (typeof query['q'] === 'string') {
    dispatch(searchSetQuery({ query: query['q'], fromUrl: true }));
  }
}

/**
 * A date from the URL, or nothing if it isn't one.
 *
 * `new Date('xyz')` yields an Invalid Date, which is truthy and compares
 * unequal to everything — so unchecked it settles into the store and throws
 * from `toISOString()` the next time the state is serialized, which since the
 * unsaved-changes comparison happens during render means a blank screen.
 */
function parseDate(value: unknown): Date | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? undefined : date;
}

function serializePoint(point: LatLon | null | undefined): string {
  return point && typeof point.lat === 'number' && typeof point.lon === 'number'
    ? `${point.lat.toFixed(6)}/${point.lon.toFixed(6)}`
    : '';
}
