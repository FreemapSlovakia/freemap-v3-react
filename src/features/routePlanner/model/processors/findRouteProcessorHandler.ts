import { HttpError, httpRequest } from '@app/httpRequest.js';
import { clearMapFeatures } from '@app/store/actions.js';
import type { ProcessorHandler } from '@app/store/middleware/processorMiddleware.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import {
  cumulativeDistances,
  lowerBound,
  nearLon,
  positionsEqual,
} from '@shared/geoutils.js';
import { isAbortError } from '@shared/isAbortError.js';
import { objectToURLSearchParams } from '@shared/stringUtils.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import {
  type TransportType,
  transportTypeDefs,
} from '@shared/transportTypeDefs.js';
import distance from '@turf/distance';
import z from 'zod';
import {
  GeoJSONFeatureGenericSchema,
  GeoJSONLineStringSchema,
  GeoJSONPolygonSchema,
  GeoJSONPositionSchema,
  GeoJSONPropertiesSchema,
} from 'zod-geojson';
import { loadRoutePlannerMessages } from '../../translations/loadRoutePlannerMessages.js';
import {
  type Alternative,
  AlternativeSchema,
  type Leg,
  type RoutePoint,
  routeKey,
  routePlannerChangeTransport,
  routePlannerRecompute,
  routePlannerRestoreSavedRoute,
  routePlannerSetIsochrones,
  routePlannerSetResult,
  routePlannerSupersedeSavedRoute,
  type Step,
  type StepCoordinate,
  type StepMode,
  type StepStructure,
  type Waypoint,
  WaypointSchema,
} from '../actions.js';
import {
  GraphhopperPathCostSchema,
  ghSnapPreventions,
  graphhopperRouteUrl,
} from '../graphhopperRoute.js';
import { withIsochroneLimits } from '../isochrones.js';
import { legTransports } from '../legTransports.js';
import { pathDetailKeys } from '../pathDetails.js';
import {
  routePremiumUnlockedSelector,
  standingSavedRoute,
  storedRouteIsShowing,
} from '../reducer.js';
import { updateRouteTypes } from './findRouteProcessor.js';

const cancelTypes = [...updateRouteTypes, clearMapFeatures];

/** `osrm-routed`'s own `--max-alternatives` default, which the OSRM we use runs. */
const OSRM_MAX_ALTERNATIVES = 3;

/** The profiles a rider can be told to get off and push. */
const BIKE_TRANSPORTS = new Set<TransportType>([
  'bike',
  'ebike',
  'gravelbike',
  'mtb',
  'racingbike',
]);

/** How each profile's steps are drawn. Exhaustive so a new profile can't fall
 * through to the red dotted `error` line. */
const TRANSPORT_STEP_MODES: Record<TransportType, StepMode> = {
  manual: 'manual',
  'car-osrm': 'driving',
  'bike-osrm': 'cycling',
  'foot-osrm': 'foot',
  car: 'driving',
  car4wd: 'driving',
  carnotoll: 'driving',
  motorcycle: 'driving',
  bike: 'cycling',
  ebike: 'cycling',
  gravelbike: 'cycling',
  mtb: 'cycling',
  racingbike: 'cycling',
  foot: 'foot',
  stroller: 'foot',
  hiking: 'foot',
  easyhike: 'foot',
};

/**
 * `[start, end]` cut wherever `get_off_bike` changes, so a stretch that has to
 * be walked becomes a step of its own — and is drawn dotted — instead of
 * colouring a whole instruction. A dismount runs a point or two where an
 * instruction runs tens, so a test for one lying wholly inside the other never
 * fires.
 */
export function splitByPushing(
  start: number,
  end: number,
  pushing: [number, number][],
): { from: number; to: number; pushing: boolean }[] {
  const covered = (from: number, to: number) =>
    pushing.some(([a, b]) => from >= a && to <= b);

  // `FINISH` and `REACHED_VIA` arrive as `[n, n]`, and cutting an empty interval
  // would yield no step at all — which the leg joining below reads as a missing
  // connector rather than as an arrival.
  if (start === end) {
    return [{ from: start, to: end, pushing: covered(start, end) }];
  }

  const cuts = new Set([start, end]);

  for (const span of pushing) {
    for (const cut of span) {
      if (cut > start && cut < end) {
        cuts.add(cut);
      }
    }
  }

  const sorted = [...cuts].sort((a, b) => a - b);

  return sorted.slice(0, -1).map((from, i) => {
    const to = sorted[i + 1]!;

    return { from, to, pushing: covered(from, to) };
  });
}

enum GraphhopperSign {
  UNKNOWN = -99,
  U_TURN_UNKNOWN = -98,
  U_TURN_LEFT = -8,
  KEEP_LEFT = -7,
  LEAVE_ROUNDABOUT = -6,
  TURN_SHARP_LEFT = -3,
  TURN_LEFT = -2,
  TURN_SLIGHT_LEFT = -1,
  CONTINUE_ON_STREET = 0,
  TURN_SLIGHT_RIGHT = 1,
  TURN_RIGHT = 2,
  TURN_SHARP_RIGHT = 3,
  FINISH = 4,
  REACHED_VIA = 5,
  USE_ROUNDABOUT = 6,
  IGNORE = -2147483648,
  KEEP_RIGHT = 7,
  U_TURN_RIGHT = 8,
  TAKE_FERRY = 9,
  PT_START_TRIP = 101,
  PT_TRANSFER = 102,
  PT_END_TRIP = 103,
}

/** `pathStart` only for the path's first instruction, not after a via point. */
export function ghManeuver(sign: number, pathStart: boolean): Step['maneuver'] {
  if (sign === GraphhopperSign.FINISH || sign === GraphhopperSign.REACHED_VIA) {
    return { type: 'arrive' };
  }

  if (pathStart) {
    return { type: 'depart' };
  }

  switch (sign) {
    // TODO: show `exit_number`; the itinerary names no exit.
    case GraphhopperSign.USE_ROUNDABOUT:
      return { type: 'roundabout' };
    case GraphhopperSign.LEAVE_ROUNDABOUT:
      return { type: 'exit roundabout' };
    case GraphhopperSign.KEEP_LEFT:
      return { type: 'fork', modifier: 'slight left' };
    case GraphhopperSign.KEEP_RIGHT:
      return { type: 'fork', modifier: 'slight right' };
    case GraphhopperSign.TURN_SHARP_LEFT:
      return { type: 'turn', modifier: 'sharp left' };
    case GraphhopperSign.TURN_LEFT:
      return { type: 'turn', modifier: 'left' };
    case GraphhopperSign.TURN_SLIGHT_LEFT:
      return { type: 'turn', modifier: 'slight left' };
    case GraphhopperSign.TURN_SLIGHT_RIGHT:
      return { type: 'turn', modifier: 'slight right' };
    case GraphhopperSign.TURN_RIGHT:
      return { type: 'turn', modifier: 'right' };
    case GraphhopperSign.TURN_SHARP_RIGHT:
      return { type: 'turn', modifier: 'sharp right' };
    case GraphhopperSign.U_TURN_LEFT:
    case GraphhopperSign.U_TURN_RIGHT:
    case GraphhopperSign.U_TURN_UNKNOWN:
      return { type: 'turn', modifier: 'uturn' };
    default:
      return { type: 'continue' };
  }
}

const GraphhopperInstructionSchema = z.object({
  distance: z.number(),
  heading: z.number().optional(),
  sign: z.number(), // GraphhopperSign
  interval: z.tuple([z.number(), z.number()]),
  text: z.string(),
  time: z.number(),
  street_name: z.string(),
  exit_number: z.number().optional(), // only for USE_ROUNDABOUT instructions
  turn_angle: z.number().optional(), // only for USE_ROUNDABOUT instructions
});

const GraphhopperDetailSegmentSchema = z.tuple([
  z.number(),
  z.number(),
  z.unknown(),
]);

const GraphhopperPathSchema = z.object({
  ...GraphhopperPathCostSchema.shape,
  points: GeoJSONLineStringSchema,
  instructions: z.array(GraphhopperInstructionSchema),
  details: z.record(z.string(), z.array(GraphhopperDetailSegmentSchema)),
});

// type GraphhopperPath = {
//   distance: number;
//   // weight: number;
//   time: number;
//   // transfers: number;
//   // points_encoded: boolean;
//   // bbox: [number, number, number, number];
//   points: LineString;
//   instructions: GraphhopperInstruction[];
//   details: Record<string, GraphhopperDetailSegment[]>; // eg. {"street_name": [[0,2,"Frankfurter Straße"],[2,6,"Zollweg"]]}
//   // ascend: number;
//   // descend: number;
//   // snapped_waypoints: unknown; // LineString;
//   // points_order?: number[]; // Only present if the optimize parameter was used.
// };

const GraphhopperResultSchema = z.object({
  paths: z.array(GraphhopperPathSchema),
});

const IsochroneResponseSchema = z.object({
  polygons: z.array(
    GeoJSONFeatureGenericSchema(
      GeoJSONPositionSchema,
      GeoJSONPropertiesSchema,
      GeoJSONPolygonSchema,
    ),
  ),
});

const OsrmResultSchema = z.object({
  code: z.string(),
  trips: z.array(AlternativeSchema).optional(),
  routes: z.array(AlternativeSchema).optional(),
  waypoints: z.array(WaypointSchema).optional(),
});

const handle: ProcessorHandler = async ({ dispatch, getState, action }) => {
  const {
    points,
    finishOnly,
    transportType,
    mode,
    roundtripParams,
    isochroneParams,
  } = getState().routePlanner;

  const { maxAlternatives } = getState().routePlannerSettings;

  // Getting past the stored route is what a recompute is for.
  const recomputing = routePlannerRecompute.match(action);

  // The open map already has this very route stored — putting it back costs no
  // request and works offline, so an edit and its undo come home to the route
  // that was planned.
  if (!recomputing && standingSavedRoute(getState().routePlanner)) {
    dispatch(routePlannerRestoreSavedRoute());

    return;
  }

  // What is about to be routed, recorded with the result so a save can tell
  // whether the waypoints have moved past it since.
  const key = routeKey({ points, mode, transportType, roundtripParams });

  // A transport change that left every leg as it was; see the reducer.
  if (
    routePlannerChangeTransport.match(action) &&
    getState().routePlanner.resultKey === key
  ) {
    return;
  }

  const clearResultAction = routePlannerSetResult({
    timestamp: Date.now(),
    transportType,
    key,
    alternatives: [],
    waypoints: [],
  });

  if (points.length === 0 || finishOnly) {
    dispatch(clearResultAction);

    return;
  }

  const ttDef = transportTypeDefs[transportType];

  if (!ttDef) {
    throw new Error(`unknown transport type: ${transportType}`);
  }

  if (points.length < 2 && (ttDef.api === 'osrm' || mode === 'route')) {
    dispatch(clearResultAction);

    return;
  }

  trackMatomo([
    'trackEvent',
    'RoutePlanner',
    'search',
    new URLSearchParams({ transportType, mode }).toString(),
  ]);

  const rnfToastAction = toastsAdd({
    id: 'routePlanner',
    messageKey: 'routeNotFound',
    messageLoader: loadRoutePlannerMessages,
    style: 'warning',
    timeout: 5000,
  });

  if (ttDef.api === 'gh' && mode === 'isochrone') {
    const response = await httpRequest({
      getState,
      url:
        process.env['GRAPHHOPPER_URL'] +
        '/isochrone?' +
        objectToURLSearchParams({
          profile: ttDef.profile,
          buckets: Math.min(5, Math.max(1, isochroneParams.buckets)),
          time_limit: isochroneParams.timeLimit,
          distance_limit: isochroneParams.distanceLimit || -1,
          reverse_flow: isochroneParams.reverseFlow,
          point: `${points[0]!.lat},${points[0]!.lon}`,
        }),
      expectedStatus: [200, 400],
      cancelActions: cancelTypes,
    });

    if (response.status === 400) {
      const body = await response.text();

      // The isochrone reached the server's `isochrone.max_visited_nodes`.
      const tooLarge = body.includes('Area too large');

      // The point is off every road the profile can use.
      if (!tooLarge && !body.includes('Point not found')) {
        throw new HttpError(400, body);
      }

      // As for a route below: a map landed meanwhile and answers for itself.
      const state = getState();

      if (
        state.myMaps.loadMeta ||
        state.myMaps.restoring ||
        storedRouteIsShowing(state.routePlanner)
      ) {
        return;
      }

      dispatch(clearResultAction);

      dispatch(
        tooLarge
          ? toastsAdd({
              id: 'routePlanner',
              messageKey: 'isochroneTooLarge',
              messageLoader: loadRoutePlannerMessages,
              style: 'warning',
              timeout: 5000,
            })
          : rnfToastAction,
      );

      return;
    }

    dispatch(
      routePlannerSetIsochrones({
        isochrones: withIsochroneLimits(
          IsochroneResponseSchema.parse(await response.json()).polygons,
          isochroneParams,
        ),
        timestamp: Date.now(),
      }),
    );

    return;
  }

  const segments =
    mode === 'route' && routePremiumUnlockedSelector(getState())
      ? segmentize(points, transportType)
      : [{ transport: transportType, points }];

  const multiModal =
    new Set(segments.map((segment) => segment.transport)).size > 1;

  const datas = await Promise.allSettled(segments.map(fetchService));

  const failure = datas.find((data) => data.status === 'rejected')?.reason;

  // A failure that is nobody's to report: cancelled by something newer, or a map
  // on its way in that will say what the route is. Deferred rather than dropped —
  // whichever way that map ends, `mapsLoaded` / `mapsLoadFailed` / the restore's
  // own trigger asks again, and the error surfaces then. Reloading a saved map
  // applies its URL before the map arrives, and offline that request fails long
  // before anything can cancel it.
  if (
    failure &&
    (isAbortError(failure) ||
      getState().myMaps.loadMeta ||
      getState().myMaps.restoring)
  ) {
    return;
  }

  // A map landed while this was in flight and its stored route answers for these
  // waypoints. Cancelling can't be relied on to have stopped this — a response
  // already on its way in isn't undone by an abort — so drop what came back
  // rather than draw it over the route that was planned.
  if (storedRouteIsShowing(getState().routePlanner)) {
    return;
  }

  const alternativeSets: Alternative[][] = [];

  const errored: boolean[] = [];

  let waypoints: Waypoint[] = [];

  for (const [i, data] of datas.entries()) {
    if (data.status === 'rejected') {
      dispatch(
        toastsAdd({
          // Dedupe repeats, but persist (errors are important, don't auto-hide).
          id: 'routePlanner',
          messageKey: 'fetchingError',
          messageParams: { err: data.reason },
          messageLoader: loadRoutePlannerMessages,
          style: 'danger',
        }),
      );

      alternativeSets.push([]);

      errored.push(true);

      continue;
    }

    const value = data.value;

    if (typeof value === 'boolean') {
      alternativeSets.push([]);
      errored.push(!value);
    } else if ('code' in value) {
      // OSRM
      if (value.waypoints) {
        waypoints = value.waypoints;
      }

      alternativeSets.push(value.routes ?? value.trips ?? []);
      errored.push(false);
    } else {
      // GH
      alternativeSets.push(fromGraphhopper(value, segments[i].transport));

      errored.push(false);
    }
  }

  // Nothing came back, and the map's own route stands for these very waypoints:
  // put it back rather than draw straight `error` legs over it. A recompute that
  // fails then costs nothing instead of losing the route it meant to refresh.
  if (errored.some(Boolean) && standingSavedRoute(getState().routePlanner)) {
    dispatch(routePlannerRestoreSavedRoute());

    return;
  }

  let alternatives: Alternative[];

  if (alternativeSets.length === 1 && alternativeSets[0]!.length > 1) {
    alternatives = alternativeSets[0]!;
  } else {
    const routedDistance = alternativeSets.reduce(
      (a, c) => a + (c[0]?.distance ?? 0),
      0,
    );

    // Seconds per metre, for the straight legs below. Nothing routed — a
    // straight-line transport, or every segment failing — leaves nothing to
    // derive it from, and dividing by zero would put `NaN` into every duration:
    // shown as `NaN h NaN m`, and stored as `null`, which no longer parses.
    const tpd =
      routedDistance > 0
        ? alternativeSets.reduce((a, c) => a + (c[0]?.duration ?? 0), 0) /
          routedDistance
        : 0;

    const legs: Leg[] = [];

    // A straight step between two points, accruing distance and (via `tpd`)
    // duration like a manual route.
    function straightStep(
      from: [number, number],
      to: [number, number],
      mode: 'manual' | 'error',
    ): Step {
      const dist = distance(from, to, { units: 'meters' });

      return {
        distance: dist,
        duration: tpd * dist,
        maneuver: { type: 'continue', modifier: 'straight' },
        mode,
        name: '',
        // On across the antimeridian, not back round the world.
        geometry: { coordinates: [from, [nearLon(to[0], from[0]), to[1]]] },
      };
    }

    // Draws straight `manual`/`error` legs between consecutive coordinates.
    function pushStraightLegs(
      coordinates: [number, number][],
      mode: 'manual' | 'error',
    ) {
      for (let j = 0; j < coordinates.length - 1; j++) {
        const step = straightStep(coordinates[j]!, coordinates[j + 1]!, mode);

        legs.push({
          distance: step.distance,
          duration: step.duration,
          steps: [step],
        });
      }
    }

    for (const [i, segment] of segments.entries()) {
      const firstAlt = alternativeSets[i]?.[0];

      if (firstAlt && firstAlt.legs.length > 0) {
        // Independently routed segments snap their shared waypoint to different
        // networks, so a routed segment may start where the previous one ended
        // with a gap. Bridge it with a straight `manual` connector, merged into
        // the segment's first leg so it stays part of a real, selectable leg
        // and doesn't shift the leg→point indexing that selection relies on.
        const prevEnd = legs.at(-1)?.steps.at(-1)?.geometry.coordinates.at(-1);

        const curStart = firstAlt.legs[0]?.steps[0]?.geometry.coordinates[0];

        if (prevEnd && curStart && !positionsEqual(prevEnd, curStart)) {
          const connector: Step = {
            ...straightStep(
              [prevEnd[0], prevEnd[1]],
              [curStart[0], curStart[1]],
              'manual',
            ),
            connector: true,
          };

          const [first, ...rest] = firstAlt.legs;

          legs.push(
            {
              ...first!,
              distance: first!.distance + connector.distance,
              duration: first!.duration + connector.duration,
              steps: [connector, ...first!.steps],
            },
            ...rest,
          );
        } else {
          legs.push(...firstAlt.legs);
        }

        continue;
      }

      const coordinates = segment.points.map(
        (pt) => [pt.lon, pt.lat] as [number, number],
      );

      {
        const lastPt = alternativeSets[i - 1]?.[0]?.legs
          .at(-1)
          ?.steps.at(-1)
          ?.geometry.coordinates.at(-1);

        if (lastPt) {
          coordinates[0] = [lastPt[0], lastPt[1]];
        }
      }

      {
        const firstPt =
          alternativeSets[i + 1]?.[0]?.legs[0]?.steps[0]?.geometry
            .coordinates[0];

        if (firstPt) {
          coordinates[coordinates.length - 1] = [firstPt[0], firstPt[1]];
        }
      }

      pushStraightLegs(coordinates, errored[i] ? 'error' : 'manual');
    }

    alternatives = [
      {
        distance: legs.reduce((a, c) => a + c.distance, 0),
        duration: legs.reduce((a, c) => a + c.duration, 0),
        legs,
      },
    ];
  }

  dispatch(
    routePlannerSetResult({
      timestamp: Date.now(),
      transportType,
      key,
      alternatives,
      waypoints,
    }),
  );

  // The route the map stored is no longer what's on screen — but only now that
  // one actually came back to replace it.
  if (recomputing) {
    dispatch(routePlannerSupersedeSavedRoute());
  }

  /// functions /////////////////////////////////////////

  async function fetchService(segment: Segment) {
    const ttDef = transportTypeDefs[segment.transport];

    if (ttDef.api === 'gh') {
      const chDisable = mode === 'roundtrip' || Boolean(ttDef.noCh);

      const response = await httpRequest({
        getState,
        method: 'POST',
        url: graphhopperRouteUrl(),
        data: {
          snap_preventions: ghSnapPreventions,
          elevation: true,
          algorithm:
            mode === 'roundtrip'
              ? 'round_trip'
              : multiModal ||
                  segment.points.length > 2 ||
                  // Asking the alternatives algorithm for one route is asking
                  // it to do its work and throw the point of it away.
                  maxAlternatives < 2
                ? undefined
                : 'alternative_route',
          'round_trip.distance': roundtripParams.distance,
          'round_trip.seed': roundtripParams.seed,
          'ch.disable': chDisable,
          // Without CH the router falls back to landmarks; asking for ones the
          // profile has none of is a 400.
          'lm.disable': chDisable && !ttDef.hasLm,
          // A ceiling, not a count: `max_weight_factor` (1.4) and
          // `max_share_factor` (0.6) decide how many the router actually finds.
          'alternative_route.max_paths': maxAlternatives,
          instructions: true,
          // Bridges and tunnels, so the elevation profile can ignore the
          // terrain model where it describes the ground instead of the road;
          // the rest is what the categorical colorize modes paint.
          details: [
            'road_environment',
            // Shapes step modes rather than colorize, so it is asked for here
            // and not in `pathDetailKeys` — which track matching shares.
            ...(BIKE_TRANSPORTS.has(segment.transport) ? ['get_off_bike'] : []),
            ...pathDetailKeys(segment.transport),
          ],
          profile: ttDef.profile,
          points_encoded: false,
          locale: getState().l10n.language,
          points: segment.points.map((point) => [point.lon, point.lat]),
        },
        expectedStatus: [200, 400],
        cancelActions: cancelTypes,
      });

      const data = await response.json();

      if (response.status === 400) {
        dispatch(clearResultAction);

        let err: string | undefined;

        if (data && typeof data === 'object' && 'message' in data) {
          const msg = String(data['message']);

          if (
            msg.startsWith('Cannot find point ') ||
            msg.startsWith('Connection between locations not found')
          ) {
            dispatch(rnfToastAction);
          } else if (/^Point \d+ is out of bounds/.test(msg)) {
            dispatch(
              toastsAdd({
                id: 'routePlanner',
                messageKey: 'routeOutOfArea',
                messageLoader: loadRoutePlannerMessages,
                style: 'warning',
                timeout: 5000,
              }),
            );
          } else {
            err = msg;
          }
        } else {
          err = '?';
        }

        if (err) {
          dispatch(
            toastsAdd({
              id: 'routePlanner',
              messageKey: 'general.operationError',
              messageParams: { err },
              style: 'danger',
            }),
          );
        }

        return false;
      }

      return GraphhopperResultSchema.parse(data);
    } else if (ttDef.api === 'osrm') {
      if (segment.points.length < 2) {
        throw new Error('too few points');
      }

      const allPoints = segment.points
        .map((point) => [point.lon, point.lat].join(','))
        .join(';');

      const response = await httpRequest({
        getState,
        url:
          `${ttDef.url.replace(
            '$MODE',
            mode === 'route' ? 'route' : 'trip',
          )}/${allPoints}?` +
          objectToURLSearchParams({
            // OSRM counts alternatives *besides* the route it returns anyway,
            // where GraphHopper's `max_paths` counts them all. Over
            // `osrm-routed`'s limit the whole request is refused as `TooBig`.
            alternatives:
              mode === 'route' && !multiModal && maxAlternatives > 1
                ? Math.min(maxAlternatives - 1, OSRM_MAX_ALTERNATIVES)
                : undefined,
            steps: true,
            geometries: 'geojson',
            roundtrip:
              mode === 'roundtrip' ? true : mode === 'trip' ? false : undefined,
            source: mode === 'route' ? undefined : 'first',
            destination: mode === 'trip' ? 'last' : undefined,
            // continue_straight: true,
            exclude: ttDef.exclude,
          }),
        expectedStatus: [200, 400],
        cancelActions: cancelTypes,
        // FOSSGIS ask for an origin on their routing servers where it is
        // technically possible, and it is: the app is served with
        // `Referrer-Policy: no-referrer`, so only an override sends one.
        referrerPolicy: 'strict-origin-when-cross-origin',
      });

      const result = OsrmResultSchema.parse(await response.json());

      if (result.code !== 'Ok') {
        dispatch(clearResultAction);
        dispatch(rnfToastAction);

        return false;
      }

      return result;
    } else {
      return true;
    }
  }
};

type Segment = {
  transport: TransportType;
  points: RoutePoint[];
};

function segmentize(points: RoutePoint[], defaultTransport: TransportType) {
  const segments: Segment[] = [];

  // Consecutive legs sharing a transport are routed as one request, so each
  // change of transport opens a segment that starts at the leg's own point.
  legTransports(points, defaultTransport).forEach((transport, i) => {
    if (segments.at(-1)?.transport !== transport) {
      segments.push({ transport, points: [points[i]!] });
    }

    segments.at(-1)!.points.push(points[i + 1]!);
  });

  return segments;
}

export default handle;

function fromGraphhopper(
  result: z.infer<typeof GraphhopperResultSchema>,
  transportType: TransportType,
) {
  return result.paths.map((path) => {
    let dist = 0;

    let time = 0;

    const legs: Leg[] = [];

    let steps: Step[] = [];

    const gob = (path.details['get_off_bike'] ?? [])
      .filter((q) => q[2])
      .map(([from, to]): [number, number] => [from, to]);

    // Whole-path coordinate ranges; clipped to each step's own interval below.
    const structures = (path.details['road_environment'] ?? []).flatMap(
      ([from, to, value]): StepStructure[] =>
        value === 'bridge' || value === 'tunnel'
          ? [{ from, to, kind: value }]
          : [],
    );

    // The remaining details, same story. A null value is what the router
    // reports where it has none, and is dropped so the stretch reads as
    // unknown rather than as a category of its own.
    const details = Object.entries(path.details).filter(
      ([key]) => key !== 'road_environment' && key !== 'get_off_bike',
    );

    for (const [index, instruction] of path.instructions.entries()) {
      const [start, end] = instruction.interval;

      dist += instruction.distance;

      time += instruction.time;

      // Cut where the rider has to dismount, so only that stretch is drawn as
      // pushed; every other transport yields the instruction whole.
      const runs = BIKE_TRANSPORTS.has(transportType)
        ? splitByPushing(start, end, gob)
        : [{ from: start, to: end, pushing: false }];

      // Measured, not counted: GraphHopper's vertices are nowhere near evenly
      // spaced, so a dismount holding 2 of 30 points can still be most of the
      // instruction's length — and `dominantStepMode` weighs steps by distance.
      const cum = cumulativeDistances(
        path.points.coordinates.slice(start, end + 1),
      );

      const spanLength = cum.at(-1) ?? 0;

      const maneuver = ghManeuver(instruction.sign, index === 0);

      for (const [i, run] of runs.entries()) {
        // The instruction reports one distance for all its points; only the
        // run's own share of the length is the run's own.
        const share =
          spanLength > 0
            ? ((cum[run.to - start] ?? 0) - (cum[run.from - start] ?? 0)) /
              spanLength
            : 1 / runs.length;

        steps.push({
          duration: (instruction.time / 1000) * share,
          distance: instruction.distance * share,
          // A dismount split carries on the same instruction.
          // TODO: in the itinerary it reads as a "Continue" row of its own.
          maneuver: i === 0 ? maneuver : { type: 'continue' },
          // A ferry has no street, and "Continue" alone would hide it.
          name:
            instruction.sign === GraphhopperSign.TAKE_FERRY
              ? instruction.text
              : instruction.street_name,
          mode:
            BIKE_TRANSPORTS.has(transportType) && run.pushing
              ? 'pushing bike'
              : TRANSPORT_STEP_MODES[transportType],
          geometry: {
            // GraphHopper yields 0 when elevation is unavailable; normalize such
            // points to 2D so the bogus sea-level reading doesn't leak
            // downstream. Arities can be mixed within a single response, so map
            // per-point.
            coordinates: path.points.coordinates
              .slice(run.from, run.to + 1)
              .map(
                (c): StepCoordinate =>
                  c[2] ? [c[0]!, c[1]!, c[2]] : [c[0]!, c[1]!],
              ),
          },
          structures: structures.flatMap(({ from, to, kind }) => {
            const a = Math.max(from, run.from);

            const b = Math.min(to, run.to);

            // A structure crossing a step boundary is clipped into both steps;
            // the flattening in `ensureRouteRenderGeojson` joins the parts again.
            return b > a
              ? [{ from: a - run.from, to: b - run.from, kind }]
              : [];
          }),
          details: clipDetails(details, run.from, run.to),
        });
      }

      if (
        instruction.sign === GraphhopperSign.FINISH ||
        instruction.sign === GraphhopperSign.REACHED_VIA
      ) {
        legs.push({
          distance: dist,
          duration: time / 1000,
          steps,
        });

        dist = 0;

        time = 0;

        steps = [];
      }
    }

    return {
      duration: path.time / 1000,
      distance: path.distance,
      legs,
    };
  });
}

/**
 * The details covering `[start, end]`, as ranges into that slice's own points.
 * Both lists run ascending, so the overlap is found by search rather than by
 * rescanning every segment for every step.
 */
function clipDetails(
  details: [string, z.infer<typeof GraphhopperDetailSegmentSchema>[]][],
  start: number,
  end: number,
): Step['details'] {
  const clipped: NonNullable<Step['details']> = {};

  for (const [key, segments] of details) {
    const spans: [number, number, string][] = [];

    const first = lowerBound(segments.length, (i) => segments[i]![1] > start);

    for (let i = first; i < segments.length; i++) {
      const [from, to, value] = segments[i]!;

      if (from >= end) {
        break;
      }

      const a = Math.max(from, start);

      const b = Math.min(to, end);

      if (b > a && value !== null && value !== undefined) {
        spans.push([a - start, b - start, String(value)]);
      }
    }

    if (spans.length > 0) {
      clipped[key] = spans;
    }
  }

  return Object.keys(clipped).length > 0 ? clipped : undefined;
}
