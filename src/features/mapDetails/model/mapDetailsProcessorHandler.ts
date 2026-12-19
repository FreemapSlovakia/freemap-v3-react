import { HttpError, httpRequest, isNetworkError } from '@app/httpRequest.js';
import {
  clearMapFeatures,
  deleteFeature,
  selectFeature,
} from '@app/store/actions.js';
import type { RootState } from '@app/store/store.js';
import { getMessages } from '@features/l10n/messagesStore.js';
import { mapControllerPromise } from '@features/map/mapController.js';
import { withTickedLayers } from '@features/map/model/layerSetup.js';
import { drawnSetupsSelector } from '@features/map/model/selectors.js';
import {
  drawnTypesSelector,
  integratedLayerDefsSelector,
  resolvedCustomLayersSelector,
} from '@features/mapLibrary/model/selectors.js';
import {
  type SearchResult,
  searchSetQuery,
  searchSetResults,
} from '@features/search/model/actions.js';
import { photonToSearchResult } from '@features/search/model/resultUtils.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import { type Bbox, nearLon } from '@shared/geoutils.js';
import { isAbortError } from '@shared/isAbortError.js';
import {
  type IsWmsLayerDef,
  isWmsLayerDef,
  type LayerDef,
} from '@shared/mapDefinitions.js';
import {
  fetchFeaturesAt,
  type OsmApiFeature,
  osmApiFeatureId,
} from '@shared/osmApi.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { FeatureId } from '@shared/types/featureId.js';
import {
  PhotonResponseSchema,
  photonOsmElementType,
  photonReverseUrl,
} from '@shared/types/photonResult.js';
import { project, unproject } from '@shared/webMercator.js';
import { requestWms, wmsBaseUrl, wmsProxyOf } from '@shared/wms.js';
import { point } from '@turf/helpers';
import { toWgs84 } from '@turf/projection';
import type { FeatureCollection } from 'geojson';
import type { Dispatch } from 'redux';
import { loadMapDetailsMessages } from '../translations/loadMapDetailsMessages.js';
import {
  decodeFeatureInfo,
  dropOffView,
  parseFeatureInfo,
} from './featureInfoParser.js';

/** An object is worth reporting when it carries one of these keys. */
const osmKeys = [
  'aerialway',
  'aeroway',
  'amenity',
  'attraction',
  'barrier',
  'border',
  'boundary',
  'building',
  'club',
  'craft',
  'emergency',
  'fitness_station',
  'healthcare',
  'highway',
  'historic',
  'information',
  'landuse',
  'leisure',
  'man_made',
  'military',
  'mountain_pass',
  'natural',
  'office',
  'place',
  'playground',
  'power',
  'public_transport',
  'railway',
  'route',
  'shop',
  'sport',
  'tourism',
  'waterway',
];

const cancelType = [
  clearMapFeatures.type,
  selectFeature.type,
  deleteFeature.type,
  searchSetQuery.type,
];

// GeoJSON (geo+json, GeoServer's json), then GML; MapServer refuses text/xml.
const INFO_FORMATS = [
  'application/geo+json',
  'application/json',
  'text/xml',
  'application/vnd.ogc.gml',
];

/** The format each WMS last answered in, by service URL, to try first. */
const infoFormats = new Map<string, string>();

// Dismiss the details toast once the map-details tool is gone.
const mapDetailsClosed = (state: RootState) =>
  state.main.mapTool !== 'map-details';

export async function handle(
  [lat, lon]: [number, number],
  getState: () => RootState,
  dispatch: Dispatch,
) {
  const { excludeSources } = getState().mapDetails;

  trackMatomo(['trackEvent', 'MapDetails', 'search']);

  const setups = drawnSetupsSelector(getState());

  const wmsLayerDefs = [
    ...integratedLayerDefsSelector(getState()),
    ...resolvedCustomLayersSelector(getState()),
  ]
    .filter(isWmsLayerDef)
    // Nothing picked is drawn, and is nothing to ask about either.
    .filter((def) => setups[def.type]?.wmsLayers?.length !== 0)
    .map((def) => withTickedLayers(def, setups));

  const wmsLayerTypes = wmsLayerDefs.map((def) => def.type);

  const wantNearby = !excludeSources.includes('overpass-nearby');

  const wantSurrounding = !excludeSources.includes('overpass-surrounding');

  const [resOsm, resReverse, ...wms] = await Promise.all([
    // Both halves come from one request, so one of them being switched off
    // saves nothing but the work of reading it.
    wantNearby || wantSurrounding
      ? fetchFeaturesAt({ lat, lon, radius: 33, keys: osmKeys }, { getState })
      : undefined,

    excludeSources.includes('nominatim-reverse')
      ? undefined
      : httpRequest({
          getState,
          // The nearest one place; what else is here comes from OSM data.
          url: photonReverseUrl({ lat, lon }, getState().l10n.language),
          expectedStatus: 200,
        }).then((res) => res.json()),

    ...drawnTypesSelector(getState())
      .filter(
        (layer) =>
          wmsLayerTypes.includes(layer) &&
          !excludeSources.includes(`wms:${layer}`),
      )
      .map((layer) => wmsLayerDefs.find((def) => def.type === layer))
      .filter((def): def is LayerDef<IsWmsLayerDef, IsWmsLayerDef> =>
        Boolean(def),
      )
      .map((def) =>
        mapControllerPromise.then(async (controller) => {
          const name =
            'name' in def
              ? (def.name ?? def.type)
              : getMessages()?.mapLayers.letters[def.type];

          const size = controller.size();

          // A north-up window of the screen's size centered on the point, at
          // the scale drawn there (turned, tilted or on a shifted zoom grid).
          const center = project({ lat, lon });

          const at = controller.toPoint({ lat, lon });

          const reach = (dx: number, dy: number) => {
            const near = controller.toLatLon({ x: at.x + dx, y: at.y + dy });

            const p = project({ ...near, lon: nearLon(near.lon, lon) });

            return Math.hypot(p.x - center.x, p.y - center.y);
          };

          const metersPerPixel = (reach(1, 0) + reach(0, 1)) / 2;

          const halfWidth = (size.x / 2) * metersPerPixel;

          const halfHeight = (size.y / 2) * metersPerPixel;

          // What is near the window, not the view: far from a tilted view's
          // center the two part.
          const sw = unproject({
            x: center.x - halfWidth,
            y: center.y - halfHeight,
          });

          const ne = unproject({
            x: center.x + halfWidth,
            y: center.y + halfHeight,
          });

          const bounds: Bbox = [sw.lon, sw.lat, ne.lon, ne.lat];

          const url = new URL(
            wmsBaseUrl(def.url, [
              ...(def.layers.length ? ['layers'] : []),
              'query_layers',
              'info_format',
              'i',
              'j',
              'feature_count',
            ]),
          );

          url.searchParams.set('request', 'GetFeatureInfo');
          url.searchParams.set('service', 'WMS');
          url.searchParams.set('version', '1.3.0');
          url.searchParams.set('LAYERS', def.layers.join(','));
          url.searchParams.set('QUERY_LAYERS', def.layers.join(','));
          // Part of the map request GetFeatureInfo copies, and mandatory there.
          url.searchParams.set('STYLES', '');
          url.searchParams.set('CRS', 'EPSG:3857'); // TODO
          url.searchParams.set('I', (size.x / 2).toFixed());
          url.searchParams.set('J', (size.y / 2).toFixed());
          url.searchParams.set('WIDTH', size.x.toFixed());
          url.searchParams.set('HEIGHT', size.y.toFixed());
          url.searchParams.set(
            'BBOX',
            [
              center.x - halfWidth,
              center.y - halfHeight,
              center.x + halfWidth,
              center.y + halfHeight,
            ].join(','),
          );

          // Tried in turn, as capabilities can't pick: ags.geology.sk advertises
          // only application/json, refuses it, and serves geo+json. A server
          // answering none is left out rather than failing the whole query.
          const remembered = infoFormats.get(def.url);

          const proxy = wmsProxyOf(def);

          for (const format of new Set(
            remembered ? [remembered, ...INFO_FORMATS] : INFO_FORMATS,
          )) {
            url.searchParams.set('INFO_FORMAT', format);

            try {
              const res = await requestWms(url.toString(), proxy, (url) =>
                httpRequest({ getState, url }),
              );

              const body = decodeFeatureInfo(
                await res.arrayBuffer(),
                res.headers.get('Content-Type'),
              );

              const info = dropOffView(
                toWgs84(parseFeatureInfo(body)) as FeatureCollection,
                bounds,
              );

              infoFormats.set(def.url, format);

              return { type: def.type, name, info };
            } catch (err) {
              if (isAbortError(err)) {
                return undefined;
              }

              console.warn(`Feature info from ${name} as ${format}`, err);

              // Failing whatever the format; a 400 or a 500 may refuse only
              // this one, so go on. So may a direct refusal without CORS
              // headers, but through the proxy a network error means it failed.
              if (
                (proxy && isNetworkError(err)) ||
                (err instanceof HttpError &&
                  [401, 403, 404, 429, 502, 503, 504].includes(err.status))
              ) {
                return undefined;
              }
            }
          }

          return undefined;
        }),
      ),
  ]);

  // Both arrive ordered: nearby by distance, surrounding by area ascending.
  const nearbyElements = wantNearby ? (resOsm?.nearby.features ?? []) : [];

  const surroundingElements = wantSurrounding
    ? (resOsm?.containing.features ?? [])
    : [];

  // Photon answers with a collection; `limit=1` makes it the nearest place.
  const reverseGeocodingElement = resReverse
    ? PhotonResponseSchema.parse(resReverse).features[0]
    : undefined;

  const reverseProps = reverseGeocodingElement?.properties;

  // In the same `type/id` form the OSM API answers with, so the reverse
  // geocoding hit and an object can be told apart below.
  const reverseOsm =
    reverseProps?.osm_type !== undefined && reverseProps.osm_id !== undefined
      ? `${photonOsmElementType(reverseProps.osm_type)}/${reverseProps.osm_id}`
      : undefined;

  const surroundingElementsSet = new Set(
    surroundingElements.map((item) => item.id),
  );

  const sr: SearchResult[] = [];

  sr.push(
    ...wms
      .filter((wms) => wms !== undefined)
      .flatMap((wms) =>
        wms.info.features.map((feature) => ({
          ...wms,
          // GeoServer's values are typed, null included; the details table
          // expects strings.
          info: {
            ...feature,
            properties:
              feature.properties &&
              Object.fromEntries(
                Object.entries(feature.properties).flatMap(([k, v]) =>
                  v == null ? [] : [[k, String(v)]],
                ),
              ),
          },
        })),
      )
      .map((wms, seq) => {
        const idProperty =
          wms.info.properties &&
          ['OBJECTID', 'GLOBALID', 'ID', 'id', 'FID', 'fid', 'GID', 'gid'].find(
            (property) => property in wms.info.properties!,
          );

        const id: FeatureId | null =
          idProperty == null
            ? null
            : {
                type: 'wms',
                property: idProperty,
                map: wms.type,
                id: wms.info.properties![idProperty],
                seq,
              };

        return {
          geojson: {
            ...wms.info,
            geometry: wms.info.geometry ?? {
              type: 'Point',
              coordinates: [lon, lat],
            },
          },
          id: id ?? {
            type: 'wms',
            map: wms.type,
            seq,
          },
          // ArcGIS names the layer; GeoServer prefixes the feature id with it.
          genericName: ((wms.info as unknown as { layerName?: string })
            .layerName ??
            (typeof wms.info.id === 'string'
              ? wms.info.id.split('.')[0]
              : undefined) ??
            wms.name) as string,
          source: `wms:${wms.type}`,
        } satisfies SearchResult;
      }),
  );

  if (reverseGeocodingElement) {
    const result = photonToSearchResult(
      reverseGeocodingElement,
      'nominatim-reverse',
    );

    // Photon keeps one tag of an element; the same element from the OSM API,
    // dropped below as a duplicate, has them all — `bicycle=yes` on a guidepost.
    const osmTags = [...nearbyElements, ...surroundingElements].find(
      (e) => e.id === reverseOsm,
    )?.properties;

    if (osmTags && result.geojson.type === 'Feature') {
      result.geojson = {
        ...result.geojson,
        properties: { ...osmTags, ...result.geojson.properties },
      };
    }

    sr.push(result);
  }

  const elements = [
    ...nearbyElements
      .filter(
        // remove dupes
        (e) => !surroundingElementsSet.has(e.id) && e.id !== reverseOsm,
      )
      .map((element) => ({ element, source: 'overpass-nearby' as const })),
    ...surroundingElements
      .filter((e) => e.id !== reverseOsm)
      .map((element) => ({
        element,
        source: 'overpass-surrounding' as const,
      })),
  ];

  for (const { element, source } of elements) {
    const id = osmApiFeatureId(element.id);

    sr.push({
      source,
      id,
      incomplete: true,
      geojson: osmApiGeojson(element, id.elementType === 'node'),
    });
  }

  if (sr.length > 0) {
    // dispatch(closeTool('map-details'));

    dispatch(searchSetResults(sr));
  } else {
    dispatch(
      toastsAdd({
        id: 'mapDetails.detail',
        messageKey: 'notFound',
        messageLoader: loadMapDetailsMessages,
        cancelType,
        statePredicate: mapDetailsClosed,
        timeout: 5000,
        style: 'warning',
      }),
    );
  }
}

export default handle;

/**
 * The label point the API answers with, carrying the element's tags. A node
 * gets no bbox: a zero-size one would make the map zoom all the way in.
 */
function osmApiGeojson(feature: OsmApiFeature, isNode: boolean) {
  return point(
    feature.geometry.coordinates,
    feature.properties,
    isNode ? {} : { bbox: feature.bbox },
  );
}
