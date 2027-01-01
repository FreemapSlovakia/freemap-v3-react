import { describe, expect, it } from 'vitest';
import {
  colorizedBeside,
  measureTrack,
  movingSpeed,
  trackReadingAt,
} from './trackReading.js';
import type { TrackLine } from './trackSelection.js';

// 0.001° of latitude is about 111 m.
const at = (lat: number): [number, number] => [20, lat];

const place = (lat: number) => ({ lat, lon: 20 });

const minute = (n: number) =>
  new Date(Date.UTC(2026, 11, 30, 10, n)).toISOString();

const ms = (n: number) => Date.UTC(2026, 11, 30, 10, n);

const track = (parts: [number, number][][], times: unknown[][]): TrackLine => ({
  type: 'Feature',
  properties: { coordinateProperties: { times } },
  geometry: { type: 'MultiLineString', coordinates: parts },
});

describe('trackReadingAt', () => {
  const measured = measureTrack(
    track(
      [
        [at(49), at(49.001)],
        [at(50), at(50.001), at(50.002)],
      ],
      [
        [minute(0), minute(2)],
        [minute(30), minute(32), null],
      ],
    ),
  );

  const half = measured.distances[0]![1]! / 2;

  it('reads the time between two points', () => {
    const reading = trackReadingAt(measured, half * 0.5, place(49.00025));

    expect(reading).toMatchObject({ part: 0, vertex: 0 });

    expect(reading!.time! - ms(0)).toBeCloseTo(30_000, -1);

    expect(measured.start).toBe(ms(0));
  });

  it('settles by the place where two parts meet', () => {
    expect(trackReadingAt(measured, half * 2, place(49.001))).toEqual({
      part: 0,
      vertex: 1,
      time: ms(2),
    });

    expect(trackReadingAt(measured, half * 2, place(50))).toEqual({
      part: 1,
      vertex: 0,
      time: ms(30),
    });
  });

  it('has no time beside a point without one', () => {
    expect(
      trackReadingAt(measured, half * 5, place(50.0015))?.time,
    ).toBeUndefined();
  });

  it('has no time where the channel does not match the line', () => {
    const odd = measureTrack(track([[at(49), at(49.001)]], [[minute(0)]]));

    expect(trackReadingAt(odd, 50, place(49.0005))?.time).toBeUndefined();
  });

  it('reads times kept as one list for all the parts', () => {
    const flat = track(
      [
        [at(49), at(49.001)],
        [at(50), at(50.001)],
      ],
      [],
    );

    flat.properties = {
      coordinateProperties: { times: [0, 2, 30, 32].map(minute) },
    };

    expect(trackReadingAt(measureTrack(flat), half * 2, place(50))?.time).toBe(
      ms(30),
    );
  });

  it('tells arriving from leaving where the recorder stood still', () => {
    const stood = measureTrack(
      track(
        [[at(49), at(49.001), at(49.001), at(49.001)]],
        [[0, 2, 10, 32].map(minute)],
      ),
    );

    const end = place(49.001);

    expect(trackReadingAt(stood, half * 2, end)?.time).toBe(ms(2));

    // Short of it, as a range in whole metres may be.
    expect(trackReadingAt(stood, half * 2 - 0.5, end, true)?.time).toBe(ms(32));
  });

  it('has nothing past the track', () => {
    expect(trackReadingAt(measured, half * 20, place(51))).toBeUndefined();
  });
});

describe('colorizedBeside', () => {
  it('leaves out the time where it is shown already', () => {
    const time = { mode: 'time' as const, value: '10:45' };

    expect(colorizedBeside(time, [], true)).toBeUndefined();

    expect(colorizedBeside(time, [])).toBe(time);
  });
});

describe('movingSpeed', () => {
  // ~1.11 m/s: 0.0001° of latitude, about 11.1 m, each 10 s.
  const walk = (from: number, count: number, start: number) =>
    Array.from({ length: count }, (_, i) => ({
      at: at(from + i * 0.0001),
      time: new Date(start + i * 10_000).toISOString(),
    }));

  const measure = (...parts: { at: [number, number]; time: string }[][]) =>
    measureTrack(
      track(
        parts.map((part) => part.map(({ at }) => at)),
        parts.map((part) => part.map(({ time }) => time)),
      ),
    );

  const pace = measure(walk(49, 2, 0)).distances[0]![1]! / 10;

  it('leaves a pause out, recorded or not', () => {
    const before = walk(49, 31, 0);

    const resting = Array.from({ length: 60 }, (_, i) => ({
      // Jittering about a metre.
      at: at(49.003 + (i % 2) * 0.00001),
      time: new Date(310_000 + i * 10_000).toISOString(),
    }));

    const after = walk(49.0031, 31, 2_000_000);

    const whole = measure([...before, ...resting, ...after]);

    const end = whole.distances[0]!.at(-1)!;

    expect(movingSpeed(whole, 0, end)! / pace).toBeCloseTo(1, 1);
  });

  it('leaves out the break between two parts', () => {
    const parts = measure(walk(49, 31, 0), walk(50, 31, 9_000_000));

    const end = parts.distances[1]!.at(-1)!;

    expect(movingSpeed(parts, 0, end)! / pace).toBeCloseTo(1, 2);
  });

  it('reads the marked stretch alone', () => {
    const slow = walk(49, 31, 0);

    const fast = Array.from({ length: 30 }, (_, i) => ({
      at: at(49.0032 + i * 0.0002),
      time: new Date(310_000 + i * 10_000).toISOString(),
    }));

    const both = measure([...slow, ...fast]);

    const middle = both.distances[0]![30]!;

    const end = both.distances[0]!.at(-1)!;

    expect(movingSpeed(both, 0, middle)! / pace).toBeCloseTo(1, 1);

    expect(movingSpeed(both, middle, end)! / pace).toBeCloseTo(2, 1);
  });

  it('takes only the share of a step within the stretch', () => {
    // 1.1 km in 50 s, then a walk.
    const driven = measure([
      { at: at(48.99), time: new Date(-50_000).toISOString() },
      ...walk(49, 31, 0),
    ]);

    const [, arrived] = driven.distances[0]!;

    const end = driven.distances[0]!.at(-1)!;

    expect(movingSpeed(driven, arrived! - 1, end)! / pace).toBeCloseTo(1, 1);
  });

  it('does not run on where the time goes back', () => {
    const joined = measure([
      ...walk(49, 31, 7_200_000),
      ...walk(49.003, 31, 0),
    ]);

    const end = joined.distances[0]!.at(-1)!;

    expect(movingSpeed(joined, 0, end)! / pace).toBeCloseTo(1, 1);
  });

  it('has none for a rest, whatever is left past the last full block', () => {
    const rest = measure(
      Array.from({ length: 63 }, (_, i) => ({
        at: at(49 + (i % 2) * 0.00001),
        time: new Date(i * 1000).toISOString(),
      })),
    );

    const end = rest.distances[0]!.at(-1)!;

    expect(movingSpeed(rest, 0, end)).toBeUndefined();
  });

  it('counts short laps as moving', () => {
    // A lap of about 250 m each 30 s.
    const laps = measure(
      Array.from({ length: 121 }, (_, i) => {
        const angle = (i / 30) * 2 * Math.PI;

        return {
          at: [
            20 + (0.00036 * Math.cos(angle)) / Math.cos((49 * Math.PI) / 180),
            49 + 0.00036 * Math.sin(angle),
          ] as [number, number],
          time: new Date(i * 1000).toISOString(),
        };
      }),
    );

    const end = laps.distances[0]!.at(-1)!;

    expect(movingSpeed(laps, 0, end)).toBeCloseTo(end / 120, 1);
  });

  it('has none without times', () => {
    const untimed = measureTrack(track([[at(49), at(49.001)]], []));

    expect(movingSpeed(untimed, 0, 100)).toBeUndefined();
  });
});
