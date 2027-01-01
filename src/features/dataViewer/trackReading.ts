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
import { clamp } from '@shared/mathUtils.js';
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

/** Standing or moving is told over this long, as single fixes jitter. */
const BLOCK_SECONDS = 30;

/** Under the pace of a steep climb; who gets no farther in a block stands. */
const STANDING_SPEED = 0.15;

/**
 * The average speed between two distances along the track, in m/s, the pauses
 * left out; undefined where nothing there was timed or moving.
 */
// TODO a pause between two points far apart, as a recorder logging by distance
// leaves it, counts as moving where the step is still over STANDING_SPEED.
export function movingSpeed(
  { segments, distances, times }: MeasuredTrack,
  from: number,
  to: number,
): number | undefined {
  const total = { meters: 0, seconds: 0 };

  for (const [part, cum] of distances.entries()) {
    const segment = segments[part]!;

    const partTimes = times[part] ?? [];

    let block:
      | { start: LatLon; meters: number; seconds: number; reach: number }
      | undefined;

    // Of the block before, which a rest too short to judge goes by.
    let wasMoving: boolean | undefined;

    const closeBlock = () => {
      if (!block) {
        return;
      }

      const { meters, seconds, reach } = block;

      const moving =
        seconds < BLOCK_SECONDS && wasMoving !== undefined
          ? wasMoving
          : reach >= STANDING_SPEED * seconds;

      if (moving) {
        total.meters += meters;

        total.seconds += seconds;
      }

      wasMoving = moving;

      block = undefined;
    };

    const first = Math.max(
      lowerBound(cum.length, (k) => cum[k]! > from) - 1,
      0,
    );

    let last: { i: number; time: number } | undefined;

    for (let i = first; i < cum.length && (i === 0 || cum[i - 1]! < to); i++) {
      const time = toEpochMs(partTimes[i]);

      if (time === undefined) {
        continue;
      }

      const before = last;

      last = { i, time };

      if (!before) {
        continue;
      }

      const step = (time - before.time) / 1000;

      // Joined tracks may run back in time.
      if (step < 0) {
        closeBlock();

        wasMoving = undefined;

        continue;
      }

      const start = cum[before.i]!;

      const length = cum[i]! - start;

      // The share of the step within the stretch.
      const f0 = length > 0 ? clamp((from - start) / length, 0, 1) : 0;

      const f1 = length > 0 ? clamp((to - start) / length, 0, 1) : 1;

      const seconds = step * (f1 - f0);

      // A long gap is a block of its own, not to hide in the one before.
      if (seconds > BLOCK_SECONDS) {
        closeBlock();
      }

      const a = segment[before.i]!;

      const b = segment[i]!;

      block ??= {
        start: pointBetween(a, b, f0),
        meters: 0,
        seconds: 0,
        reach: 0,
      };

      block.meters += length * (f1 - f0);

      block.seconds += seconds;

      block.reach = Math.max(
        block.reach,
        distanceTo(block.start, pointBetween(a, b, f1)),
      );

      if (block.seconds >= BLOCK_SECONDS) {
        closeBlock();
      }
    }

    closeBlock();
  }

  return total.seconds > 0 ? total.meters / total.seconds : undefined;
}

const pointBetween = (a: Position, b: Position, f: number): LatLon => ({
  lat: a[1]! + (b[1]! - a[1]!) * f,
  lon: a[0]! + (b[0]! - a[0]!) * f,
});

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
