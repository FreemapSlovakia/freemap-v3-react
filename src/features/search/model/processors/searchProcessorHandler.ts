import { httpRequest } from '@app/httpRequest.js';
import { clearMapFeatures } from '@app/store/actions.js';
import type { ProcessorHandler } from '@app/store/middleware/processorMiddleware.js';
import { getMessages } from '@features/l10n/messagesStore.js';
import { mapControllerPromise } from '@features/map/mapController.js';
import {
  startProgress,
  stopProgress,
} from '@features/progress/model/actions.js';
import { tileToGeoJSON } from '@mapbox/tilebelt';
import { osmTypeAndId } from '@osm/osmNameResolver.js';
import { parseCoordinates } from '@shared/coordinatesParser.js';
import { parseOsmElementId } from '@shared/osmElementIds.js';
import type { LatLon } from '@shared/types/common.js';
import { syntheticFeatureId } from '@shared/types/featureId.js';
import {
  PhotonResponseSchema,
  photonForwardUrl,
  uniquePhotonFeatures,
} from '@shared/types/photonResult.js';
import { bboxPolygon } from '@turf/bbox-polygon';
import { feature, point } from '@turf/helpers';
import type { BBox } from 'geojson';
import { CRS, Point } from 'leaflet';
import {
  SEARCH_PROGRESS_ID,
  type SearchResult,
  searchLimitStep,
  searchSelectResult,
  searchSetQuery,
  searchSetResults,
} from '../actions.js';
import { loadingResult, photonToSearchResult } from '../resultUtils.js';
import { pickShowsDetailsSelector } from '../selectors.js';

export const handle: ProcessorHandler<typeof searchSetQuery> = async ({
  dispatch,
  getState,
  action,
}) => {
  const { query } = action.payload;

  // None of the four attempts below needs a server; `isLocalSearchQuery` says
  // which queries they cover, and the search box reads it to know what it can
  // still offer offline — keep the two in step. The OSM-id branch that follows
  // them is parsed here too, but the element it names is fetched when the
  // result is picked, so it stays out of `isLocalSearchQuery`.

  // try GeoJSON

  try {
    const geojson = JSON.parse(query);

    if (
      !geojson ||
      typeof geojson !== 'object' ||
      typeof geojson.type !== 'string'
    ) {
      throw 1;
    }

    dispatch(
      searchSetResults([
        {
          source: 'geojson',
          id: syntheticFeatureId(),
          geojson,
        },
      ]),
    );

    return;
  } catch {
    // ignore
  }

  // try BBox

  const parts = query.split(/\s*,\s*|\s+/).map((n) => parseFloat(n));

  if (parts.length === 4 && parts.every((part) => !Number.isNaN(part))) {
    const reproj = () => {
      const p1 = CRS.EPSG3857.unproject(new Point(parts[0], parts[1]));

      const p2 = CRS.EPSG3857.unproject(new Point(parts[2], parts[3]));

      return [p1.lng, p1.lat, p2.lng, p2.lat] as BBox;
    };

    dispatch(
      searchSetResults([
        {
          source: 'bbox',
          id: syntheticFeatureId(),
          geojson: bboxPolygon(
            parts.some((p) => Math.abs(p) > 180) ? reproj() : (parts as BBox),
          ),
          displayName: parts.join(', '),
        },
      ]),
    );

    return;
  }

  // try tile

  const m = /^\s*(\d+)\/(\d+)\/(\d+)\s*$/.exec(query);

  if (m) {
    const poly = tileToGeoJSON([Number(m[2]), Number(m[3]), Number(m[1])]);

    if (poly) {
      dispatch(
        searchSetResults([
          {
            source: 'tile',
            id: syntheticFeatureId(),
            geojson: feature(poly),
            zoom: Number(m[1]),
            displayName: query.trim(),
          },
        ]),
      );

      return;
    }
  }

  // try human-readable GPS coordinates

  let coords: LatLon | undefined;

  try {
    coords = parseCoordinates(query);
  } catch {
    // bad format
  }

  if (coords) {
    dispatch(
      searchSetResults([
        {
          source: 'coords',
          id: syntheticFeatureId(),
          geojson: point([coords.lon, coords.lat]),
          displayName: query.toUpperCase(),
        },
      ]),
    );

    return;
  }

  // try an OSM element id

  const osmId = parseOsmElementId(query);

  if (osmId) {
    dispatch(
      searchSetResults([
        // The stand-in for a fetch, offered rather than shown: picking it is
        // what starts the fetch it stands in for (`searchHighlightProcessor`).
        {
          ...loadingResult(osmId),
          displayName: osmTypeAndId(getMessages(), osmId.elementType, osmId.id),
        },
      ]),
    );

    return;
  }

  // do geocoding

  const { autocomplete, fromUrl } = action.payload;

  const limit = action.payload.limit ?? searchLimitStep;

  // Photon ranks by distance from the given point as well as by relevance. A
  // query from the URL names a place outright, so it is left unbiased.
  const biasMap = fromUrl ? undefined : await mapControllerPromise;

  let results: SearchResult[];

  let more = false;

  dispatch(startProgress(SEARCH_PROGRESS_ID));

  try {
    const res = await httpRequest({
      getState,
      url: photonForwardUrl(query, getState().l10n.language, limit, biasMap),
      expectedStatus: 200,
      cancelActions: [clearMapFeatures, searchSetQuery],
    });

    const { features } = PhotonResponseSchema.parse(await res.json());

    // Repeats share one id: one React key in the list, one element to look up.
    results = uniquePhotonFeatures(features).map((feature) =>
      photonToSearchResult(feature, 'nominatim-forward'),
    );

    // Read off what the geocoder sent, not off what survived the dedupe: a
    // full page holding a duplicate arrives shorter than it was asked for and
    // would otherwise read as the end of the results.
    more = features.length >= limit;
  } catch (err) {
    if (!autocomplete) {
      throw err;
    }

    // The next keystroke asks again; a failed suggestion is not worth a toast.
    return;
  } finally {
    dispatch(stopProgress(SEARCH_PROGRESS_ID));
  }

  // Aborting reaches only a request still in flight, so one that already
  // answered would otherwise replace the list with results for a query the box
  // has since moved on from.
  if (getState().search.query !== query) {
    return;
  }

  dispatch(searchSetResults(results, more));

  if (fromUrl && results[0]) {
    dispatch(
      searchSelectResult({
        result: results[0],
        details: pickShowsDetailsSelector(getState(), results[0]),
      }),
    );
  }
};
