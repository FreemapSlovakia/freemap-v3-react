import { httpRequest } from '@app/httpRequest.js';
import type { RootState } from '@app/store/store.js';
import { createSelector } from '@reduxjs/toolkit';
import type { CancelTriggers } from '@shared/cancelRegister.js';
import type {
  PathDetailSpan,
  PathDetails,
} from '@shared/colorizers/colorize.js';
import {
  SUN_DEFAULT_OPTIONS,
  type SunOptions,
} from '@shared/colorizers/colorize.js';
import { colorizerNeedsSun } from '@shared/colorizers/index.js';
import {
  parseSun,
  SUN_DETAIL,
  sunValue,
} from '@shared/colorizers/modes/sun.js';
import { unlockedColorizingMode } from '@shared/colorizers/premiumColorize.js';
import { cumulativeDistances, segmentAt } from '@shared/geoutils.js';
import type { AttributionDef } from '@shared/mapDefinitions.js';
import { TerrainCreditsSchema } from '@shared/terrainService.js';
import type { LatLon } from '@shared/types/common.js';
import z from 'zod';
import type { Alternative } from './actions.js';
import { routePremiumUnlockedSelector } from './reducer.js';
import { legStops, type RouteStop, timedPositions } from './schedule.js';
import { flattenLevelledSpans } from './structureElevation.js';

/** The sun along the active alternative, and what it was computed for. */
export type RouteSun = {
  key: string;
  details: PathDetails;
  attributions: AttributionDef[];
};

/** A stretch of the route, and the place and time it is asked about at. */
export type SunSample = LatLon & {
  start: number;
  end: number;
  time: number;
  tunnel: boolean;
};

const SPACING_METERS = 50;

/** Under the service's cap of 2000. */
const MAX_SAMPLES = 1500;

/** A farther skyline practically never hides the sun, and is slow to read. */
const RANGE_METERS = 100_000;

/** Well within the years the service takes. */
const MIN_TIME = Date.UTC(1901);

const MAX_TIME = Date.UTC(2199);

/** Whether the sun can be asked about at a time; not at an invalid one. */
export const isSunTime = (ms: number) => ms > MIN_TIME && ms < MAX_TIME;

const SUN_RADIUS_DEG = 0.27;

export function sunSamples(
  alternative: Alternative,
  stops: readonly (RouteStop | undefined)[],
  departure: number,
): SunSample[] {
  const positions = timedPositions(alternative, stops, departure);

  // Not the positions' own metres: these count the jumps between steps, as the
  // colorized line does.
  const cum = cumulativeDistances(positions.map(({ lat, lon }) => [lon, lat]));

  const total = cum.at(-1) ?? 0;

  if (total <= 0) {
    return [];
  }

  const count = Math.min(MAX_SAMPLES, Math.ceil(total / SPACING_METERS));

  const width = total / count;

  const at = (meters: number) => {
    const { i, f } = segmentAt(cum, meters);

    const a = positions[i - 1]!;

    const b = positions[i]!;

    return {
      lat: a.lat + (b.lat - a.lat) * f,
      lon: a.lon + (b.lon - a.lon) * f,
      seconds: a.seconds + (b.seconds - a.seconds) * f,
    };
  };

  const tunnels = flattenLevelledSpans(alternative).spans.filter(
    ({ kind }) => kind === 'tunnel',
  );

  return Array.from({ length: count }, (_, i) => {
    const middle = (i + 0.5) * width;

    const { lat, lon, seconds } = at(middle);

    return {
      lat,
      lon,
      start: i * width,
      end: (i + 1) * width,
      time: departure + seconds * 1000,
      tunnel: tunnels.some(({ start, end }) => start <= middle && middle < end),
    };
  });
}

const SunSchema = z.object({
  azimuth: z.array(z.number()),
  altitude: z.array(z.number()),
  horizon: z.array(z.number().nullable()),
  sources: TerrainCreditsSchema,
});

/** The service's answer as path details; a place it knows nothing of has none. */
export function sunDetails(
  samples: readonly SunSample[],
  {
    azimuth,
    altitude,
    horizon,
  }: Pick<z.output<typeof SunSchema>, 'azimuth' | 'altitude' | 'horizon'>,
): PathDetails {
  const spans: PathDetailSpan[] = [];

  for (const [i, { start, end, tunnel }] of samples.entries()) {
    const alt = altitude[i];

    const az = azimuth[i];

    if (alt === undefined || az === undefined) {
      continue;
    }

    const limb = alt + SUN_RADIUS_DEG;

    const skyline = horizon[i] ?? null;

    if (skyline === null && limb > 0) {
      continue;
    }

    const out = !tunnel && skyline !== null && limb > skyline;

    spans.push({
      start,
      end,
      value: sunValue({
        sky: out ? 'sun' : limb > 0 ? 'shade' : 'night',
        altitude: alt,
        azimuth: az,
      }),
    });
  }

  return { [SUN_DETAIL]: spans };
}

/** The highest sun that is out, rounded up to whole degrees; 0 if none is. */
export function maxAltitude(details: PathDetails): number {
  return Math.ceil(
    (details[SUN_DETAIL] ?? []).reduce((max, { value }) => {
      const sun = parseSun(value);

      return sun?.sky === 'sun' ? Math.max(max, sun.altitude) : max;
    }, 0),
  );
}

export async function fetchSun(
  samples: readonly SunSample[],
  getState: () => RootState,
  cancel: CancelTriggers,
): Promise<Omit<RouteSun, 'key'>> {
  const response = await httpRequest({
    ...cancel,
    getState,
    method: 'POST',
    url: `${process.env['TERRAIN_URL']}/sun/route`,
    data: {
      points: samples.map(({ lat, lon, time }) => [
        Number(lon.toFixed(5)),
        Number(lat.toFixed(5)),
        Math.round(time),
      ]),
      range: RANGE_METERS,
    },
  });

  const answer = SunSchema.parse(await response.json());

  const details = sunDetails(samples, answer);

  return {
    details,
    attributions: answer.sources,
  };
}

/** Whether a route stands there to be colored by the sun. */
function showsSun(state: RootState): boolean {
  const mode = state.routePlannerSettings.colorizeBy;

  const { alternatives, activeAlternativeIndex } = state.routePlanner;

  return (
    mode !== null &&
    colorizerNeedsSun(mode) &&
    alternatives[activeAlternativeIndex] !== undefined &&
    unlockedColorizingMode(mode, routePremiumUnlockedSelector(state)) !== null
  );
}

/**
 * What the sun along the route depends on; undefined while no mode shows it or
 * there is no departure to time it from, or one still being typed.
 */
export function routeSunKey(state: RootState): string | undefined {
  const {
    activeAlternativeIndex,
    timestamp,
    departure,
    mode: routingMode,
    points,
  } = state.routePlanner;

  return departure !== null && isSunTime(departure) && showsSun(state)
    ? JSON.stringify([
        timestamp,
        activeAlternativeIndex,
        departure,
        legStops(routingMode, points),
      ])
    : undefined;
}

/** The sun along the route as it now stands; null until it is computed. */
export function routeSunSelector(state: RootState): RouteSun | null {
  const { sun } = state.routePlanner;

  return sun && sun.key === routeSunKey(state) ? sun : null;
}

/** The reader's sun settings, as the colorizers take them. */
export const sunOptionsSelector = createSelector(
  (state: RootState) =>
    state.routePlannerSettings.sunHeightToMax
      ? routeSunSelector(state)?.details
      : undefined,
  (state: RootState) => state.routePlannerSettings.sunSides,
  (details, sides): SunOptions => ({
    heightScale:
      (details && maxAltitude(details)) || SUN_DEFAULT_OPTIONS.heightScale,
    sides,
  }),
);
