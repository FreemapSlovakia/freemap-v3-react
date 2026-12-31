import { PATH_DETAILS_PROP } from '@shared/colorizers/colorize.js';
import { cumulativeDistances } from '@shared/geoutils.js';
import { describe, expect, it } from 'vitest';
import { joinBreaksTimes, joinTrackFeatures } from './joinTracks.js';
import type { TrackLine } from './trackSelection.js';

const line = (
  coordinates: number[][],
  properties: Record<string, unknown> = {},
): TrackLine => ({
  type: 'Feature',
  properties,
  geometry: { type: 'LineString', coordinates },
});

const multiLine = (
  coordinates: number[][][],
  properties: Record<string, unknown> = {},
): TrackLine => ({
  type: 'Feature',
  properties,
  geometry: { type: 'MultiLineString', coordinates },
});

/** A run of points a degree apart, starting at `from`. */
const run = (from: number, n: number) =>
  Array.from({ length: n }, (_, i): number[] => [from + i, 0]);

const cp = (feature: TrackLine) =>
  feature.properties!['coordinateProperties'] as Record<string, unknown>;

/** The `surface` spans of one part of a track, which is what carries them. */
const surfaceOf = (feature: TrackLine, part = 0) =>
  (
    feature.properties![PATH_DETAILS_PROP] as {
      surface: { start: number; end: number; value: string }[];
    }[]
  )[part]!['surface']!;

const times = (from: number, n: number) =>
  Array.from(
    { length: n },
    (_, i) => `2026-01-01T00:0${from + i}:00Z`,
  ) as unknown[];

describe('joinTrackFeatures — geometry', () => {
  it('joins into one line', () => {
    const joined = joinTrackFeatures(line(run(0, 3)), line(run(3, 3)), 'line');

    expect(joined.geometry).toEqual({
      type: 'LineString',
      coordinates: run(0, 6),
    });
  });

  it('joins into a segment each', () => {
    const joined = joinTrackFeatures(
      line(run(0, 3)),
      line(run(3, 3)),
      'segments',
    );

    expect(joined.geometry).toEqual({
      type: 'MultiLineString',
      coordinates: [run(0, 3), run(3, 3)],
    });
  });

  it('keeps every segment of a multi-segment track', () => {
    const joined = joinTrackFeatures(
      multiLine([run(0, 2), run(3, 2)]),
      line(run(6, 2)),
      'segments',
    );

    expect(joined.geometry.coordinates).toHaveLength(3);
  });

  it('drops a vertex the two tracks share, joined into one line', () => {
    const joined = joinTrackFeatures(line(run(0, 3)), line(run(2, 3)), 'line');

    expect(joined.geometry.coordinates).toEqual(run(0, 5));
  });
});

describe('joinTrackFeatures — order', () => {
  it('turns the second track round to meet the first', () => {
    const joined = joinTrackFeatures(
      line(run(0, 3)),
      line(run(3, 3).reverse()),
      'line',
    );

    expect(joined.geometry.coordinates).toEqual(run(0, 6));
  });

  it('puts the nearer track first, whichever was selected', () => {
    const joined = joinTrackFeatures(line(run(3, 3)), line(run(0, 3)), 'line');

    expect(joined.geometry.coordinates).toEqual(run(0, 6));
  });

  it('lets recorded times decide the order over the endpoints', () => {
    // The later track is the nearer one, but its times say it comes second.
    const joined = joinTrackFeatures(
      line(run(9, 3), {
        coordinateProperties: { times: times(3, 3) },
      }),
      line(run(0, 3), {
        coordinateProperties: { times: times(0, 3) },
      }),
      'line',
    );

    expect(joined.geometry.coordinates).toEqual([...run(0, 3), ...run(9, 3)]);
    expect(cp(joined)['times']).toEqual([...times(0, 3), ...times(3, 3)]);
  });

  it('never turns a timed track round', () => {
    const timed = line(run(3, 3), {
      coordinateProperties: { times: times(0, 3) },
    });

    // Reversing it would close the gap, but its times would then run backwards.
    const joined = joinTrackFeatures(timed, line(run(9, 3)), 'line');

    expect(joined.geometry.coordinates).toEqual([...run(3, 3), ...run(9, 3)]);
  });
});

describe('joinTrackFeatures — picked ends', () => {
  it('meets at the ends picked, however far the others are', () => {
    // The nearest pairing would join 2 to 3; the picked one is 0 to 5.
    const joined = joinTrackFeatures(line(run(0, 3)), line(run(3, 3)), 'line', {
      a: 'start',
      b: 'end',
    });

    expect(joined.geometry.coordinates).toEqual([...run(3, 3), ...run(0, 3)]);
  });

  it("takes the other line's nearer end when only its own is picked", () => {
    const joined = joinTrackFeatures(
      line(run(0, 3)),
      line(run(10, 3)),
      'line',
      { a: 'start' },
    );

    // 0 meets 10, the nearer of 10 and 12, turning the first line round.
    expect(joined.geometry.coordinates).toEqual([
      [2, 0],
      [1, 0],
      ...run(0, 1),
      ...run(10, 3),
    ]);
  });

  it('turns a timed track round only where the picked ends leave no other way', () => {
    const timed = line(run(3, 3), {
      coordinateProperties: { times: times(0, 3) },
    });

    const joined = joinTrackFeatures(timed, line(run(9, 3)), 'line', {
      a: 'end',
      b: 'end',
    });

    // The untimed one is turned instead.
    expect(joined.geometry.coordinates).toEqual([
      ...run(3, 3),
      [11, 0],
      [10, 0],
      [9, 0],
    ]);
  });
});

describe('joinTrackFeatures — properties', () => {
  it('merges the names and keeps the first track’s own metadata', () => {
    const joined = joinTrackFeatures(
      line(run(0, 3), { name: 'a', desc: 'mine' }),
      line(run(3, 3), { name: 'b', desc: 'theirs', src: 'watch' }),
      'line',
    );

    expect(joined.properties?.['name']).toBe('a, b');
    expect(joined.properties?.['desc']).toBe('mine');
    // What only the other track has is worth keeping.
    expect(joined.properties?.['src']).toBe('watch');
  });

  it('merges a templated label as rendered, as plain text', () => {
    const joined = joinTrackFeatures(
      line(run(0, 3), {
        name: 'old',
        'freemap:label': '{p:n}',
        'freemap:props': { n: 'A' },
      }),
      line(run(3, 3), { name: 'B' }),
      'line',
    );

    expect(joined.properties).toMatchObject({
      name: 'A, B',
      'freemap:label': 'A, B',
    });
  });

  it('takes no label or table from the second track under the first’s', () => {
    const joined = joinTrackFeatures(
      line(run(0, 3), { name: 'Trip' }),
      line(run(3, 3), { 'freemap:label': '[{p:x}]', 'freemap:props': {} }),
      'line',
    );

    expect(joined.properties).toMatchObject({ name: 'Trip' });
    expect(joined.properties).not.toHaveProperty('freemap:label');
    expect(joined.properties).not.toHaveProperty('freemap:props');
  });

  it('takes the second track’s label where the first has none', () => {
    const joined = joinTrackFeatures(
      line(run(0, 3), { name: '' }),
      line(run(3, 3), { name: 'B' }),
      'line',
    );

    expect(joined.properties?.['name']).toBe('B');
  });

  it('cuts the channels of both to the joined points', () => {
    const joined = joinTrackFeatures(
      line(run(0, 3), { coordinateProperties: { heart: [1, 2, 3] } }),
      line(run(3, 3), { coordinateProperties: { heart: [4, 5, 6] } }),
      'line',
    );

    expect(cp(joined)['heart']).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('nests the channels per segment for a multi-segment result', () => {
    const joined = joinTrackFeatures(
      line(run(0, 3), { coordinateProperties: { heart: [1, 2, 3] } }),
      line(run(3, 3), { coordinateProperties: { heart: [4, 5, 6] } }),
      'segments',
    );

    expect(cp(joined)['heart']).toEqual([
      [1, 2, 3],
      [4, 5, 6],
    ]);
  });

  it('pads a channel the other track does not record', () => {
    const joined = joinTrackFeatures(
      line(run(0, 3), { coordinateProperties: { heart: [1, 2, 3] } }),
      line(run(3, 3)),
      'line',
    );

    expect(cp(joined)['heart']).toEqual([1, 2, 3, null, null, null]);
  });

  it('re-bases the second track’s path details past the first', () => {
    const spans = [{ start: 0, end: 100, value: 'asphalt' }];

    const joined = joinTrackFeatures(
      line(
        [
          [0, 0],
          [0.001, 0],
        ],
        { [PATH_DETAILS_PROP]: [{ surface: spans }] },
      ),
      line(
        [
          [0.001, 0],
          [0.002, 0],
        ],
        { [PATH_DETAILS_PROP]: [{ surface: spans }] },
      ),
      'line',
    );

    const surface = surfaceOf(joined);

    expect(surface[0]).toEqual({ start: 0, end: 100, value: 'asphalt' });
    // The first track is ~111 m of a degree's thousandth at the equator.
    expect(surface[1]!.start).toBeCloseTo(111, 0);
  });
});

describe('joinTrackFeatures — times', () => {
  it('reads both spellings of the times as one channel', () => {
    const joined = joinTrackFeatures(
      line(run(0, 3), { coordTimes: times(0, 3) }),
      line(run(3, 3), { coordinateProperties: { times: times(3, 3) } }),
      'line',
    );

    expect(cp(joined)['times']).toEqual([...times(0, 3), ...times(3, 3)]);
    expect(joined.properties?.['coordTimes']).toBeUndefined();
  });

  it('never turns a track round whose times start past a padded gap', () => {
    const timed = line(
      [
        [2, 0],
        [1, 0],
        [0, 0],
      ],
      // What a join with an untimed track leaves: the times of one half only.
      { coordinateProperties: { times: [null, null, times(0, 1)[0]] } },
    );

    // Turning it round would close the gap, but its times would run backwards,
    // so the other track is the one that moves.
    const joined = joinTrackFeatures(timed, line(run(10, 3)), 'line');

    expect(joined.geometry.coordinates.slice(-3)).toEqual([
      [2, 0],
      [1, 0],
      [0, 0],
    ]);
  });
});

describe('joinTrackFeatures — segments', () => {
  it('leaves a track the way round it was drawn', () => {
    const backwards = [
      [2, 0],
      [1, 0],
      [0, 0],
    ];

    // The two stay apart, so there is no gap reversing it could close.
    const joined = joinTrackFeatures(
      line(backwards),
      line(run(10, 3)),
      'segments',
    );

    expect(joined.geometry.coordinates[0]).toEqual(backwards);
  });

  it('drops a segment with no line in it', () => {
    const joined = joinTrackFeatures(
      multiLine([[], [[9, 0]], run(0, 3)]),
      line(run(5, 2)),
      'segments',
    );

    expect(joined.geometry.coordinates).toEqual([run(0, 3), run(5, 2)]);
  });
});

describe('joinTrackFeatures — path details across a segment gap', () => {
  // Two ~111 m segments with a ~1001 m gap between them. The track's own axis
  // leaves the gap out, so each part's spans are measured on their own.
  const gapped = multiLine(
    [
      [
        [0, 0],
        [0.001, 0],
      ],
      [
        [0.01, 0],
        [0.011, 0],
      ],
    ],
    {
      [PATH_DETAILS_PROP]: [
        { surface: [{ start: 10, end: 100, value: 'asphalt' }] },
        { surface: [{ start: 20, end: 90, value: 'gravel' }] },
      ],
    },
  );

  it('keeps the gap, and each segment its spans', () => {
    const joined = joinTrackFeatures(gapped, line(run(1, 2)), 'line');

    // Only the seam closes: the gap stays a gap.
    expect(joined.geometry.type).toBe('MultiLineString');

    expect(joined.geometry.coordinates).toHaveLength(2);

    expect(surfaceOf(joined, 0)).toEqual([
      { start: 10, end: 100, value: 'asphalt' },
    ]);

    // The second segment now runs on into the joined line, from its own start.
    expect(surfaceOf(joined, 1)[0]!.start).toBeCloseTo(20, 6);
    expect(surfaceOf(joined, 1)[0]!.end).toBeCloseTo(90, 6);
  });

  it('keeps each segment its spans when the track is turned round', () => {
    // Ends where `gapped` ends, so `gapped` is reversed to meet it.
    const joined = joinTrackFeatures(
      line([
        [0.02, 0],
        [0.011, 0],
      ]),
      gapped,
      'line',
    );

    // Laid down as a and the reversed second segment, then the gap, then the
    // reversed first segment on its own.
    const [seam, rest] = (
      joined.geometry as { coordinates: number[][][] }
    ).coordinates.map(cumulativeDistances);

    expect(surfaceOf(joined, 0)[0]!.value).toBe('gravel');
    expect(surfaceOf(joined, 0)[0]!.start).toBeCloseTo(seam!.at(-1)! - 90, 3);
    expect(surfaceOf(joined, 0)[0]!.end).toBeCloseTo(seam!.at(-1)! - 20, 3);

    expect(surfaceOf(joined, 1)[0]!.value).toBe('asphalt');
    expect(surfaceOf(joined, 1)[0]!.start).toBeCloseTo(rest!.at(-1)! - 100, 3);
    expect(surfaceOf(joined, 1)[0]!.end).toBeCloseTo(rest!.at(-1)! - 10, 3);
  });

  it('leaves them alone when the segments are kept apart', () => {
    const joined = joinTrackFeatures(gapped, line(run(1, 2)), 'segments');

    // Each part's spans already measure from that part's own start.
    expect(surfaceOf(joined, 1)).toHaveLength(1);

    expect(surfaceOf(joined, 1)[0]!.start).toBeCloseTo(20, 6);

    expect(surfaceOf(joined, 1)[0]!.end).toBeCloseTo(90, 6);
  });
});

describe('joinBreaksTimes', () => {
  const timed = (from: number, hour: number) =>
    line(run(from, 3), { coordinateProperties: { times: times(hour, 3) } });

  const early = timed(0, 0);

  const late = timed(5, 5);

  it('is so only where the picked ends put the times out of order', () => {
    expect(joinBreaksTimes(early, late, 'line', {})).toBe(false);

    expect(joinBreaksTimes(early, late, 'line', { b: 'start' })).toBe(false);

    expect(joinBreaksTimes(early, late, 'line', { b: 'end' })).toBe(true);

    expect(joinBreaksTimes(early, late, 'line', { a: 'end', b: 'end' })).toBe(
      true,
    );
  });

  it('is not of untimed lines, nor of times no worse than anyway', () => {
    expect(
      joinBreaksTimes(line(run(0, 3)), line(run(5, 3)), 'line', { b: 'end' }),
    ).toBe(false);

    // Recorded at the same time.
    const same = timed(5, 1);

    expect(joinBreaksTimes(early, same, 'line', { a: 'end', b: 'start' })).toBe(
      false,
    );

    expect(joinBreaksTimes(early, same, 'line', { a: 'end', b: 'end' })).toBe(
      true,
    );
  });
});
