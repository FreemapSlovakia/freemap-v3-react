import { describe, expect, it } from 'vitest';
import {
  colorizedBeside,
  measureTrack,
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
