import { httpRequest } from '@app/httpRequest.js';
import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import type { RootState } from '@app/store/store.js';
import {
  bboxContains,
  mapControllerPromise,
} from '@features/map/mapController.js';
import { mapRefocus, mapToggleLayer } from '@features/map/model/actions.js';
import { cancellableDelay } from '@shared/cancelRegister.js';
import { objectToURLSearchParams } from '@shared/stringUtils.js';
import area from '@turf/area';
import { bboxPolygon } from '@turf/bbox-polygon';
import { CRS, Point } from 'leaflet';
import RBush, { type BBox } from 'rbush';
import type { Dispatch } from 'redux';
import z from 'zod';
import { type WikiPoint, wikiSetPoints } from '../actions.js';
import { WIKI_LAYER } from '../selectors.js';

const WikiResponseSchema = z.object({
  entities: z
    .record(
      z.string(),
      z.object({
        type: z.literal('item'),
        id: z.string(),
        sitelinks: z.record(
          z.string(),
          z.object({ site: z.string(), title: z.string() }),
        ),
      }),
    )
    .optional(),
});

const WikiPoiSchema = z.tuple([
  z.string().nullable(), // wikipedia
  z.string().nullable(), // wikidata
  z.number(), // lon
  z.number(), // lat
  z.string(), // id
  z.string().nullable(), // name
]);

/**
 * The view whose points are shown (or whose fetch failed, retried only on a
 * change of view), and the one being fetched: a fetch cancelled before it
 * lands leaves its view to the next action to retry.
 */
let shownKey: string | undefined;

let fetchingKey: string | undefined;

export const wikiLayerProcessor: Processor = {
  errorKey: 'general.loadError',
  async handle({ getState, dispatch, prevState }) {
    const {
      map: { layers, lat, lon, zoom },
      wiki: { points },
    } = getState();

    const ok0 = layers.includes(WIKI_LAYER);

    const ok = ok0 && zoom >= 8;

    const key = ok ? `${lat},${lon},${zoom}` : 'off';

    if (key === shownKey || key === fetchingKey) {
      return;
    }

    if (!ok) {
      shownKey = key;

      if (points.length) {
        dispatch(wikiSetPoints([]));
      }

      return;
    }

    fetchingKey = key;

    try {
      await load(
        getState,
        dispatch,
        prevState.map.layers.includes(WIKI_LAYER) === ok0,
        zoom,
      );

      shownKey = key;
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        shownKey = key;
      }

      throw err;
    } finally {
      if (fetchingKey === key) {
        fetchingKey = undefined;
      }
    }
  },
};

async function load(
  getState: () => RootState,
  dispatch: Dispatch,
  wasOn: boolean,
  zoom: number,
): Promise<void> {
  // debouncing
  await cancellableDelay(wasOn ? 1000 : 0, {
    cancelActions: [mapRefocus, mapToggleLayer], // TODO use state
  });

  console.log('wiki fetch'); // TEMP-WIKI-DEBUG
  let bb = (await mapControllerPromise).bounds();

  const [west, south, east, north] = bb;

  const areaSize = area(bboxPolygon(bb));

  const scale = areaSize / (window.innerHeight * window.innerWidth);

  const res = await httpRequest({
    getState,
    method: 'GET',
    url: `https://wiki-pois.freemap.sk/?bbox=${west},${south},${east},${north}&scale=${scale}`,
    expectedStatus: 200,
    cancelActions: [mapRefocus, mapToggleLayer],
  });

  const wikipedia2item = new Map<string, z.infer<typeof WikiPoiSchema>>();

  const wikidatas: string[] = [];

  const data = z.array(WikiPoiSchema).parse(await res.json());

  for (const item of data) {
    let wikipedia = item[0];

    const wikidata = item[1];

    if (wikipedia) {
      wikipedia = wikipedia.replaceAll('_', ' ');

      try {
        wikipedia = decodeURIComponent(wikipedia);
      } catch {
        // A literal `%`, not an escape.
      }

      // A tag without its `<lang>:` (or a URL) names no article to load.
      if (!/^([a-z]{2,3}(-[a-z0-9]+)*|simple):[^/]/i.test(wikipedia)) {
        wikipedia = null;
      }

      // The point's id, as the wikidata-resolved ones are written.
      item[0] = wikipedia;
    }

    if (wikipedia) {
      wikipedia2item.set(wikipedia, item);
    } else if (wikidata) {
      wikidatas.push(wikidata);
    }
  }

  // NOTE we don't dispatch partial data yet as it would close popup of wikidata-only item

  const { language } = getState().l10n;

  const res1 = await httpRequest({
    getState,
    url:
      'https://www.wikidata.org/w/api.php?' +
      objectToURLSearchParams({
        origin: '*',
        action: 'wbgetentities',
        props: 'sitelinks',
        format: 'json',
        ids: wikidatas.slice(0, 50).join('|'), // API limit is 50
        sitefilter: `${language}wiki|enwiki`,
      }),
    expectedStatus: 200,
    cancelActions: [mapRefocus, mapToggleLayer],
  });

  const data1 = WikiResponseSchema.parse(await res1.json());

  for (const item of data) {
    if (item[0]) {
      continue;
    }

    const sitelinks = data1.entities?.[item[1] ?? '']?.sitelinks;

    if (!sitelinks) {
      continue;
    }

    const title = (sitelinks[`${language}wiki`] || sitelinks['enwiki'])?.title;

    if (title == null) {
      continue;
    }

    const wikipedia = `${`${language}wiki` in sitelinks ? language : 'en'}:${title}`;

    if (!wikipedia2item.has(wikipedia)) {
      item[0] = wikipedia;

      wikipedia2item.set(wikipedia, item);
    }
  }

  const MIN_DISTANCE = 40;

  const PLACEMENTS = [-1, 0, 3, 1, 4, 2, 5, 0, 3, 1, 4, 2, 5];

  type IndexType = BBox & { wikiPoint: WikiPoint; mapPoint: Point };

  const tree = new RBush<IndexType>();

  // In the service's order, the largest first: the thinning below keeps them,
  // and their labels are placed first.
  const rank = new Map(data.map((item, i) => [item, i]));

  const items = [...wikipedia2item.values()]
    .sort((a, b) => rank.get(a)! - rank.get(b)!)
    .map((e) => ({
      id: e[4],
      lat: e[3],
      lon: e[2],
      name: e[5] ?? e[0] ?? '???',
      wikipedia: e[0] ?? '',
    }))
    .map((wikiPoint) => ({
      wikiPoint,
      mapPoint: CRS.EPSG3857.latLngToPoint(
        { lat: wikiPoint.lat, lng: wikiPoint.lon },
        zoom,
      ),
    }));

  const sparsePoints: WikiPoint[] = [];

  for (const item of items) {
    const { mapPoint, wikiPoint } = item;

    attempts: for (let i = -1; i < 12; i++) {
      const r = i < 6 ? MIN_DISTANCE + 0.1 : 2 * MIN_DISTANCE + 0.2;

      const x =
        mapPoint.x + (i < 0 ? 0 : r * Math.sin((PLACEMENTS[i] * Math.PI) / 3));

      const y =
        mapPoint.y + (i < 0 ? 0 : r * Math.cos((PLACEMENTS[i] * Math.PI) / 3));

      const offsetPoint = new Point(x, y);

      const bbox: IndexType = {
        minX: x - MIN_DISTANCE,
        minY: y - MIN_DISTANCE,
        maxX: x + MIN_DISTANCE,
        maxY: y + MIN_DISTANCE,
        wikiPoint,
        mapPoint: offsetPoint,
      };

      for (const a of tree.search(bbox)) {
        if (
          Math.sqrt((x - a.mapPoint.x) ** 2 + (y - a.mapPoint.y) ** 2) <
          MIN_DISTANCE
        ) {
          continue attempts;
        }
      }

      const latLng = CRS.EPSG3857.pointToLatLng(offsetPoint, zoom);

      sparsePoints.push({ ...wikiPoint, lat: latLng.lat, lon: latLng.lng });

      tree.insert(bbox);

      break;
    }
  }

  bb = (await mapControllerPromise).bounds();

  const pointMap = new Map(
    getState()
      .wiki.points.filter((point) => bboxContains(bb, point))
      .map((point) => [point.id, point]),
  );

  dispatch(
    wikiSetPoints(sparsePoints.map((point) => pointMap.get(point.id) ?? point)),
  );
}
