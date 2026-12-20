import { describe, expect, it } from 'vitest';
import type { LineEntry, PolygonEntry } from './renderEntries.js';
import { SHAPE_LEVELS, shapeLevels } from './shapeLevels.js';

const style = {
  strokeColor: '#ff0000',
  strokeOpacity: 1,
  fillColor: '#ff0000',
  fillOpacity: 1,
  width: 4,
  dashArray: [],
  lineCap: 'round' as const,
  lineJoin: 'round' as const,
};

const line = (featureIndex: number, from: number, to: number): LineEntry => ({
  featureIndex,
  labelled: true,
  coords: [
    [from, from],
    [to, to],
  ],
  style: { ...style, type: 'line' },
});

const area = (
  featureIndex: number,
  from: number,
  to: number,
  fillOpacity = 1,
): PolygonEntry => ({
  featureIndex,
  rings: [
    [
      [from, from],
      [to, from],
      [to, to],
      [from, from],
    ],
  ],
  style: { ...style, fillOpacity },
  editable: true,
});

describe('shapeLevels', () => {
  it('puts an area over the earlier shapes it overlaps', () => {
    const levels = shapeLevels(
      [line(0, 0, 10)],
      [area(1, 5, 15), area(2, 12, 20)],
      undefined,
    );

    expect([...levels]).toEqual([
      [1, 1],
      [2, 2],
    ]);
  });

  it('keeps a later line at the level of the area under it', () => {
    const levels = shapeLevels(
      [line(2, 5, 8)],
      [area(0, 0, 9), area(1, 4, 9)],
      undefined,
    );

    expect(levels.get(2)).toBe(1);
  });

  it('leaves shapes apart, and areas without a fill, at the bottom', () => {
    expect(
      shapeLevels([], [area(0, 0, 1), area(1, 2, 3)], undefined).size,
    ).toBe(0);

    expect(
      shapeLevels([], [area(0, 0, 9, 0), area(1, 1, 8, 0)], undefined).size,
    ).toBe(0);
  });

  it('puts the selected line over the earlier ones only', () => {
    const lines = [line(0, 0, 9), line(1, 0, 9), line(2, 0, 9)];

    expect([...shapeLevels(lines, [], 1)]).toEqual([
      [1, 1],
      [2, 1],
    ]);

    expect(shapeLevels(lines, [], undefined).size).toBe(0);
  });

  it('puts a later plain shape over a colorized line, not the other way', () => {
    const lines = [line(0, 0, 9), line(1, 0, 9), line(2, 0, 9)];

    expect([...shapeLevels(lines, [], undefined, new Set([1]))]).toEqual([
      [2, 1],
    ]);

    // Colorized lines are layers of their own, in order within the level.
    expect(shapeLevels(lines, [], 1, new Set([0, 1, 2])).size).toBe(0);
  });

  it('goes no higher than there are levels', () => {
    const areas = Array.from({ length: 20 }, (_, i) => area(i, 0, 9));

    expect(shapeLevels([], areas, undefined).get(19)).toBe(SHAPE_LEVELS - 1);
  });
});
