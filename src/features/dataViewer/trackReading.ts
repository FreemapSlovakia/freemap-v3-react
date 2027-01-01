import type { ColorizedValue } from '@features/elevationChart/hooks/useColorizedValue.js';
import type { ColorizingMode } from '@shared/colorizers/index.js';
import { toEpochMs } from '@shared/dateUtils.js';
import {
  distanceTo,
  firstTrackTime,
  lineSegments,
  lowerBound,
  segmentAt,
  segmentDistances,
} from '@shared/geoutils.js';
import type { LatLon } from '@shared/types/common.js';
import type { Position } from 'geojson';
import { readChannels, TIMES } from './trackChannels.js';
import type { TrackLine } from './trackSelection.js';
import type { VertexField } from './vertexValues.js';

/** A track as {@link trackReadingAt} reads it, measured once. */
export type MeasuredTrack = {
  segments: Position[][];
  distances: number[][];
  times: unknown[][];
  /** Epoch ms of the first recorded time. */
  start: number | undefined;
};

export type TrackReading = {
  /** The nearest recorded vertex. */
  part: number;
  vertex: number;
  /** When the place was passed, epoch ms, where it is known on both sides. */
  time: number | undefined;
};

/** Distances along a track are summed apart, by the profile and here. */
const SLACK_METERS = 0.01;

/** A range is kept in whole metres, so its end may miss the vertex by this. */
const STOOD_METERS = 1;

export function measureTrack(feature: TrackLine): MeasuredTrack {
  const segments = lineSegments(feature.geometry);

  return {
    segments,
    distances: segmentDistances(segments),
    times:
      readChannels(feature).find(({ key }) => key === TIMES)?.segments ?? [],
    start: toEpochMs(firstTrackTime(feature)),
  };
}

/**
 * What was recorded at a place, `distance` along the track. Where two parts
 * meet at one distance, the place settles which it is. Where the recorder stood
 * still, it is when it got there, or with `leaving` when it went on.
 */
export function trackReadingAt(
  { segments, distances, times }: MeasuredTrack,
  distance: number,
  place: LatLon,
  leaving = false,
): TrackReading | undefined {
  let found: { part: number; i: number; f: number } | undefined;

  let nearest = Number.POSITIVE_INFINITY;

  for (const [part, cum] of distances.entries()) {
    if (
      cum.length < 2 ||
      distance < cum[0]! - SLACK_METERS ||
      distance > cum.at(-1)! + SLACK_METERS
    ) {
      continue;
    }

    const last = leaving
      ? lowerBound(cum.length, (k) => cum[k]! > distance + STOOD_METERS) - 1
      : 0;

    const { i, f } =
      last > 0 && cum[last]! >= distance - STOOD_METERS
        ? { i: last, f: 1 }
        : segmentAt(cum, distance);

    const [lon, lat] = segments[part]![f < 0.5 ? i - 1 : i]!;

    const gap = distanceTo({ lat: lat!, lon: lon! }, place);

    if (gap < nearest) {
      nearest = gap;

      found = { part, i, f };
    }
  }

  if (!found) {
    return undefined;
  }

  const { part, i, f } = found;

  // Positional, so a mismatched channel would time every point by another.
  const partTimes =
    times[part]?.length === segments[part]!.length ? times[part]! : [];

  const a = toEpochMs(partTimes[i - 1]);

  const b = toEpochMs(partTimes[i]);

  return {
    part,
    vertex: f < 0.5 ? i - 1 : i,
    time:
      f === 0
        ? a
        : f === 1
          ? b
          : a === undefined || b === undefined
            ? undefined
            : a + (b - a) * f,
  };
}

/** The values that say something about a place on the profile. */
const PROFILE_KEYS = ['speeds', 'heart', 'cads', 'powers', 'atemps', 'wtemps'];

export const isProfileValue = ({ key }: VertexField): boolean =>
  PROFILE_KEYS.includes(key);

const CHANNEL_OF_MODE: Partial<Record<ColorizingMode, string>> = {
  time: 'times',
  speed: 'speeds',
  heading: 'courses',
  heartRate: 'heart',
  cadence: 'cads',
  power: 'powers',
  temperature: 'atemps',
  battery: 'battery',
  gsmSignal: 'gsmSignal',
};

/** The colorize mode's value, unless it is among the recorded ones shown. */
export const colorizedBeside = (
  colorized: ColorizedValue | undefined,
  fields: readonly VertexField[],
  /** Whether the time is shown apart from the fields. */
  timed = false,
): ColorizedValue | undefined =>
  colorized &&
  ((timed && colorized.mode === 'time') ||
    fields.some(({ key }) => key === CHANNEL_OF_MODE[colorized.mode]))
    ? undefined
    : colorized;
