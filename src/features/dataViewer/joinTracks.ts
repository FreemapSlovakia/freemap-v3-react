import {
  PATH_DETAILS_PROP,
  type PathDetails,
  readPathDetailsParts,
  remapPathDetails,
} from '@shared/colorizers/colorize.js';
import { featureLabel, withPlainLabel } from '@shared/featureProperties.js';
import {
  cumulativeDistances,
  distanceTo,
  firstTrackTime,
  lineSegments,
  nearLon,
  positionsEqual,
  segmentDistances,
  trackTimeSegments,
  withoutPerPointData,
} from '@shared/geoutils.js';
import type { LatLon } from '@shared/types/common.js';
import type { Feature, LineString, MultiLineString, Position } from 'geojson';
import { type Channel, readChannels, writeChannels } from './trackChannels.js';
import { isTrackLine, type TrackLine } from './trackSelection.js';

/** How two tracks are put together: end to end, or a segment each. */
export type TrackJoinMode = 'line' | 'segments';

/** Whether these two of the loaded features are a pair a join can take. */
export function canJoinTracks(
  features: Feature[],
  target: number,
  other: number,
): boolean {
  const a = features[target];

  const b = features[other];

  return (
    target !== other &&
    a !== undefined &&
    b !== undefined &&
    isTrackLine(a) &&
    isTrackLine(b)
  );
}

/** One side of a join, read once so it can be turned round and measured. */
interface Side {
  segments: Position[][];
  channels: Channel[];
  /** One entry per segment as read; never turned round. */
  parts: PathDetails[] | undefined;
  /** The parts laid end to end on the axis of {@link Side.distances}. */
  details: PathDetails | undefined;
  properties: Record<string, unknown>;
  /** Distance to each vertex, segment gaps excluded; empty unless measured. */
  distances: number[];
  /** Set only where the track was recorded with times, which fix its direction. */
  startTime: number | undefined;
}

/** One segment of one side, whole, in the order it is laid down. */
interface Run {
  side: 0 | 1;
  segment: number;
}

/** The first recorded time, which is what orders two timed tracks. */
function startTimeOf(feature: TrackLine): number | undefined {
  const first = firstTrackTime(feature);

  const time = first === undefined ? Number.NaN : new Date(first).getTime();

  return Number.isNaN(time) ? undefined : time;
}

/** `measure` walks the whole track, so only the path-detail spans ask for it. */
function readSide(feature: TrackLine, measure: boolean): Side {
  const segments = lineSegments(feature.geometry);

  const distances = measure ? segmentDistances(segments) : [];

  const parts = readPathDetailsParts(feature);

  return {
    segments,
    channels: readChannels(feature),
    parts,
    details: measure
      ? parts?.reduce<PathDetails | undefined>(
          (merged, part, i) =>
            mergePathDetails(merged, part, distances[i]?.[0] ?? 0),
          undefined,
        )
      : undefined,
    properties: feature.properties ?? {},
    distances: distances.flat(),
    startTime: startTimeOf(feature),
  };
}

/** Total length, the gaps between segments excluded. */
const sideLength = (side: Side) => side.distances.at(-1) ?? 0;

/** The side without its first vertex, channels alongside — a shared seam. */
function dropLeadingPoint(side: Side): Side {
  const at = side.segments.findIndex((segment) => segment.length > 0);

  const trimmed = <T>(rows: T[][]) =>
    rows.map((row, i) => (i === at ? row.slice(1) : row));

  return at < 0
    ? side
    : {
        ...side,
        segments: trimmed(side.segments),
        channels: side.channels.map((channel) => ({
          ...channel,
          segments: trimmed(channel.segments),
        })),
      };
}

/** Per-segment rows the other way round: the segments, and each one's values. */
export const reversedRows = <T>(rows: T[][]): T[][] =>
  rows.map((row) => row.toReversed()).reverse();

/** Spans measured from the other end, so they still cover the same stretches. */
export function reversePathDetails(
  details: PathDetails,
  length: number,
): PathDetails {
  return Object.fromEntries(
    Object.entries(details).map(([key, spans]) => [
      key,
      spans
        .map(({ start, end, value }) => ({
          start: length - end,
          end: length - start,
          value,
        }))
        .reverse(),
    ]),
  );
}

function reverseSide(side: Side): Side {
  const length = sideLength(side);

  return {
    ...side,
    segments: reversedRows(side.segments),
    channels: side.channels.map((channel) => ({
      ...channel,
      segments: reversedRows(channel.segments),
    })),
    // The axis runs the other way now, so each vertex sits as far from the new
    // start as it did from the old finish.
    distances: side.distances.map((d) => length - d).reverse(),
    details: side.details && reversePathDetails(side.details, length),
  };
}

function head(side: Side): Position | undefined {
  return side.segments.find((segment) => segment.length > 0)?.[0];
}

function tail(side: Side): Position | undefined {
  return side.segments.findLast((segment) => segment.length > 0)?.at(-1);
}

/** Metres between two endpoints, which is the gap a join would close. */
function gap(from: Position | undefined, to: Position | undefined): number {
  return from && to
    ? distanceTo({ lat: from[1]!, lon: from[0]! }, { lat: to[1]!, lon: to[0]! })
    : 0;
}

/** Which end of a line: where it starts, or where it ends. */
export type LineEnd = 'start' | 'end';

/**
 * The end of the line this vertex is: of a gapped one, the first segment's
 * start and the last one's end, not the ends of a gap.
 */
export function lineEndAt(
  line: TrackLine,
  part: number,
  vertex: number,
): LineEnd | undefined {
  const segments = lineSegments(line.geometry);

  return part === 0 && vertex === 0
    ? 'start'
    : part === segments.length - 1 && vertex === segments[part]!.length - 1
      ? 'end'
      : undefined;
}

/** Its first and its last point. */
export function lineEnds(
  line: TrackLine,
): [start: Position | undefined, end: Position | undefined] {
  const segments = lineSegments(line.geometry);

  return [segments[0]?.[0], segments.at(-1)?.at(-1)];
}

/** The end of the line nearer to a place; none of a loop, whose ends are one. */
export function nearerLineEnd(
  line: TrackLine,
  at: Position,
): LineEnd | undefined {
  const [start, end] = lineEnds(line);

  return !start || !end || positionsEqual(start, end)
    ? undefined
    : gap(at, start) < gap(at, end)
      ? 'start'
      : 'end';
}

/** Far less than a vertex is stored to, but more than a world copy's rounding. */
const SAME_PLACE_DEG = 1e-9;

/** Whether the place, as the menu snaps it, is an end of the line. */
export function isLineEnd(line: TrackLine, { lat, lon }: LatLon): boolean {
  return lineEnds(line).some(
    (end) =>
      end !== undefined &&
      Math.abs(end[1]! - lat) < SAME_PLACE_DEG &&
      Math.abs(nearLon(end[0]!, lon) - lon) < SAME_PLACE_DEG,
  );
}

/** The line to join the target with where the place is an end of it. */
export function joinableAt(
  features: Feature[],
  target: number,
  other: number | undefined,
  at: LatLon,
): { other: number; line: TrackLine } | undefined {
  const line = other === undefined ? undefined : features[other];

  return other !== undefined &&
    line &&
    isTrackLine(line) &&
    isLineEnd(line, at) &&
    canJoinTracks(features, target, other)
    ? { other, line }
    : undefined;
}

/** What to join: the result takes the target's place. */
export type Join = {
  /** The indices of the joined features. */
  target: number;
  other: number;
  mode: TrackJoinMode;
  ends: JoinEnds;
};

/** The ends the user picked to meet at the seam; either may be left open. */
export type JoinEnds = { a?: LineEnd; b?: LineEnd };

/**
 * Which track comes first and which is turned round. Ends the user picked meet
 * at the seam. Otherwise recorded times decide it where both have them, else
 * the pairing whose endpoints are nearest wins. A track with times is reversed
 * only where the picked ends leave no other way — its times then run backwards.
 */
function orient(
  a: Side,
  b: Side,
  mode: TrackJoinMode,
  ends: JoinEnds,
): [Side, Side] {
  const pinned = ends.a !== undefined || ends.b !== undefined;

  if (!pinned && a.startTime !== undefined && b.startTime !== undefined) {
    return b.startTime < a.startTime ? [b, a] : [a, b];
  }

  // Turning a track round only ever closes the seam of a `line` join; kept as
  // segments the two stay apart, so its points would come back reversed for a
  // gap that isn't there.
  const flips = (side: Side) =>
    mode === 'line' && (pinned || side.startTime === undefined)
      ? [false, true]
      : [false];

  // The end of `side` that a candidate puts at the seam.
  const atSeam = (
    c: { first: Side; flipFirst: boolean; flipSecond: boolean },
    side: Side,
  ): LineEnd =>
    c.first === side
      ? c.flipFirst
        ? 'start'
        : 'end'
      : c.flipSecond
        ? 'end'
        : 'start';

  const timedTurns = (c: {
    first: Side;
    flipFirst: boolean;
    second: Side;
    flipSecond: boolean;
  }) =>
    Number(c.flipFirst && c.first.startTime !== undefined) +
    Number(c.flipSecond && c.second.startTime !== undefined);

  const candidates = (
    [
      [a, b],
      [b, a],
    ] as const
  ).flatMap(([first, second], order) =>
    flips(first).flatMap((flipFirst) =>
      flips(second).map((flipSecond) => ({
        first,
        flipFirst,
        second,
        flipSecond,
        order,
        turns: Number(flipFirst) + Number(flipSecond),
        // Millimetres, so equal gaps compare equal rather than by float noise.
        gap: Math.round(
          gap(
            flipFirst ? head(first) : tail(first),
            flipSecond ? tail(second) : head(second),
          ) * 1000,
        ),
      })),
    ),
  );

  const meeting = candidates.filter(
    (c) =>
      (ends.a === undefined || atSeam(c, a) === ends.a) &&
      (ends.b === undefined || atSeam(c, b) === ends.b),
  );

  // Kept as segments nothing is turned round, so picked ends may not meet.
  const allowed = meeting.length ? meeting : candidates;

  // Ties go to the arrangement that turns and reorders the least, so joining
  // two tracks that already meet leaves them as they were drawn.
  allowed.sort(
    (x, y) =>
      timedTurns(x) - timedTurns(y) ||
      x.gap - y.gap ||
      x.turns - y.turns ||
      x.order - y.order,
  );

  const { first, flipFirst, second, flipSecond } = allowed[0]!;

  return [
    flipFirst ? reverseSide(first) : first,
    flipSecond ? reverseSide(second) : second,
  ];
}

/**
 * Both sides' spans on the joined line's own axis. Each was measured with its
 * own segment gaps left out, and drawn as one line those gaps are edges that
 * count.
 */
function joinedPathDetails(
  first: Side,
  second: Side,
  joined: Position[],
  startsAt: number,
): PathDetails | undefined {
  if (!first.details && !second.details) {
    return undefined;
  }

  const cum = cumulativeDistances(joined);

  return mergePathDetails(
    first.details && remapPathDetails(first.details, first.distances, cum),
    // The second's spans measure from its own first vertex — the one a shared
    // seam dropped, which is where it starts in the result.
    second.details &&
      remapPathDetails(second.details, second.distances, cum.slice(startsAt)),
    0,
  );
}

/** The spans within `[from, to]` of an axis, measured from `from`. */
function clipPathDetails(
  details: PathDetails,
  from: number,
  to: number,
): PathDetails {
  return Object.fromEntries(
    Object.entries(details).map(([key, spans]) => [
      key,
      spans
        .filter(({ start, end }) => end > from && start < to)
        .map(({ start, end, value }) => ({
          start: Math.max(start, from) - from,
          end: Math.min(end, to) - from,
          value,
        })),
    ]),
  );
}

/** The spans of both, the second's re-based to where it starts in the result. */
function mergePathDetails(
  first: PathDetails | undefined,
  second: PathDetails | undefined,
  offset: number,
): PathDetails | undefined {
  if (!first && !second) {
    return undefined;
  }

  // The spans below are appended onto fresh arrays, so the first's are shared.
  const merged: PathDetails = { ...first };

  for (const [key, spans] of Object.entries(second ?? {})) {
    const shifted = spans.map(({ start, end, value }) => ({
      start: start + offset,
      end: end + offset,
      value,
    }));

    merged[key] = [...(merged[key] ?? []), ...shifted];
  }

  return merged;
}

/**
 * The two tracks as one feature: end to end as a single line, or a segment
 * each. The order is {@link orient}'s, and the per-point channels, path details
 * and elevation credits of both come along. `a`'s own metadata and style win —
 * it is the track the join was started from.
 */
export function joinTrackFeatures(
  a: TrackLine,
  b: TrackLine,
  mode: TrackJoinMode,
  ends: JoinEnds = {},
): TrackLine {
  // Only spans laid onto one line are measured, so nothing else walks a track.
  const measure =
    mode === 'line' &&
    Boolean(
      a.properties?.[PATH_DETAILS_PROP] ?? b.properties?.[PATH_DETAILS_PROP],
    );

  const [first, oriented] = orient(
    readSide(a, measure),
    readSide(b, measure),
    mode,
    ends,
  );

  // A vertex the two tracks share would otherwise sit in the line twice.
  const shared =
    mode === 'line' &&
    tail(first) !== undefined &&
    head(oriented) !== undefined &&
    positionsEqual(tail(first), head(oriented));

  const second = shared ? dropLeadingPoint(oriented) : oriented;

  const sides: [Side, Side] = [first, second];

  const segmentOf = (run: Run) => sides[run.side].segments[run.segment]!;

  const all = ([0, 1] as const).flatMap((side) =>
    sides[side].segments.map((_, segment): Run => ({ side, segment })),
  );

  // A segment with no line in it is a member no GeoJSON reader accepts, so as
  // segments it is dropped — unless that would leave nothing.
  const drawn = all.filter((run) => segmentOf(run).length > 1);

  const runs = mode === 'line' || drawn.length === 0 ? all : drawn;

  // A `line` join closes only the seam between the two: each keeps its own
  // gaps, so the first's last segment and the second's first become one.
  const seamAt = first.segments.length - 1;

  const out: Run[][] =
    mode === 'line'
      ? [
          ...runs.slice(0, seamAt).map((run) => [run]),
          runs.slice(seamAt, seamAt + 2),
          ...runs.slice(seamAt + 2).map((run) => [run]),
        ]
      : runs.map((run) => [run]);

  const coordinates = out.map((runs) => runs.flatMap(segmentOf));

  const geometry: LineString | MultiLineString =
    out.length === 1
      ? { type: 'LineString', coordinates: coordinates[0]! }
      : { type: 'MultiLineString', coordinates };

  const byKey = sides.map(
    (side) => new Map(side.channels.map((channel) => [channel.key, channel])),
  );

  const channels: Channel[] = [
    ...new Map([...byKey[0]!, ...byKey[1]!]).values(),
  ].map(({ key }) => ({
    key,
    segments: out.map((runs) =>
      runs.flatMap((run) => {
        const source = byKey[run.side]!.get(key);

        // A channel only one side records is padded on the other — which is
        // what togeojson itself leaves for a point that carries no value.
        return (
          source?.segments[run.segment] ??
          new Array<unknown>(segmentOf(run).length).fill(null)
        );
      }),
    ),
  }));

  // The label, and the table a template of it reads, are `a`'s alone.
  const {
    name: _name,
    title: _title,
    'freemap:label': _label,
    'freemap:props': _table,
    ...bData
  } = withoutPerPointData(b.properties) ?? {};

  const merged: Record<string, unknown> = {
    ...bData,
    ...withoutPerPointData(a.properties),
  };

  const labelA = featureLabel(a);

  const labelB = featureLabel(b);

  const inOrder =
    first.properties === a.properties ? [labelA, labelB] : [labelB, labelA];

  // `a`'s label stands as it is; two labels, or `b`'s alone, are written plain.
  const label = !labelA
    ? labelB
    : labelB && labelB !== labelA
      ? inOrder.join(', ')
      : undefined;

  const properties =
    label === undefined ? merged : withPlainLabel(merged, label);

  // Which vertex of the joined line the second track starts at — the one they
  // share, where a `line` join dropped it from the second.
  const startsAt =
    first.segments.reduce((n, segment) => n + segment.length, 0) -
    (shared ? 1 : 0);

  let details: PathDetails[] | undefined;

  if (mode === 'line' && out.length > 1) {
    // Laid on one axis, gaps left out and the closed seam counted, then cut
    // into the joined line's segments, each measured from its own start.
    const merged = mergePathDetails(
      first.details,
      oriented.details,
      sideLength(first) + gap(tail(first), head(oriented)),
    );

    details =
      merged &&
      segmentDistances(coordinates).map((cum) =>
        clipPathDetails(merged, cum[0] ?? 0, cum.at(-1) ?? 0),
      );
  } else if (mode === 'line') {
    // The oriented second, not the trimmed one: its spans still measure from
    // the vertex a shared seam dropped.
    const joined = joinedPathDetails(
      first,
      oriented,
      coordinates[0]!,
      startsAt,
    );

    details = joined && [joined];
  } else if (first.parts || second.parts) {
    // Kept as segments, no side is turned round, so each keeps its own spans.
    details = out.map(([run]) => sides[run!.side].parts?.[run!.segment] ?? {});
  }

  if (details) {
    properties[PATH_DETAILS_PROP] = details;
  } else {
    delete properties[PATH_DETAILS_PROP];
  }

  writeChannels(
    properties,
    channels,
    geometry.type === 'LineString',
    (channel) => channel.segments,
  );

  return { ...a, geometry, properties };
}

/** How many times a recorded time is earlier than the one before it. */
function backwardSteps(track: TrackLine): number {
  const times = trackTimeSegments(track)
    .flat()
    .map((value) =>
      typeof value === 'string' ? new Date(value).getTime() : Number.NaN,
    )
    .filter((time) => !Number.isNaN(time));

  return times.filter((time, i) => i > 0 && time < times[i - 1]!).length;
}

/**
 * Whether meeting the picked ends puts recorded times out of order more than they
 * would be otherwise, as a glitch or two tracks of the same time already do.
 */
export const joinBreaksTimes = (
  a: TrackLine,
  b: TrackLine,
  mode: TrackJoinMode,
  ends: JoinEnds,
): boolean =>
  (ends.a !== undefined || ends.b !== undefined) &&
  (firstTrackTime(a) !== undefined || firstTrackTime(b) !== undefined) &&
  backwardSteps(joinTrackFeatures(a, b, mode, ends)) >
    backwardSteps(joinTrackFeatures(a, b, mode));
