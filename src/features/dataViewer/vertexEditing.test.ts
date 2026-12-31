import type { Feature, Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import {
  completed,
  deletePart,
  deleteVertex,
  editableParts,
  insertVertex,
  moveVertex,
  ownSnapLines,
  prunedMultiPolygon,
  reverseFeature,
  setVertexValues,
} from './vertexEditing.js';

const track = (): Feature => ({
  type: 'Feature',
  properties: {
    coordinateProperties: {
      times: ['t0', 't1', 't2'],
      heart: [100, 110, 120],
    },
  },
  geometry: {
    type: 'LineString',
    coordinates: [
      [17, 48, 200],
      [17.01, 48, 210],
      [17.02, 48, 220],
    ],
  },
});

const channel = (feature: Feature, key: string) =>
  (feature.properties!['coordinateProperties'] as Record<string, unknown>)[key];

const square: Polygon = {
  type: 'Polygon',
  coordinates: [
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
      [0, 0],
    ],
  ],
};

describe('editableParts', () => {
  it('lists a ring open', () => {
    expect(editableParts(square)).toEqual([
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    ]);
  });

  it("lists a multi-polygon's rings polygon by polygon", () => {
    expect(
      editableParts({
        type: 'MultiPolygon',
        coordinates: [square.coordinates, square.coordinates],
      }),
    ).toHaveLength(2);
  });
});

describe('editing a multi-polygon', () => {
  const twoSquares = (): Feature => ({
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'MultiPolygon',
      coordinates: [square.coordinates, square.coordinates],
    },
  });

  it("moves a vertex of its second polygon's ring, kept closed", () => {
    const moved = moveVertex(twoSquares(), 1, 0, [5, 5]);

    expect(moved.geometry).toEqual({
      type: 'MultiPolygon',
      coordinates: [
        square.coordinates,
        [
          [
            [5, 5],
            [1, 0],
            [1, 1],
            [0, 1],
            [5, 5],
          ],
        ],
      ],
    });
  });

  it('drops a polygon whose ring falls short, and the feature with the last', () => {
    const one = prunedMultiPolygon(
      deleteVertex(deleteVertex(twoSquares(), 0, 0), 0, 0),
    )!;

    expect(one.geometry).toEqual({
      type: 'MultiPolygon',
      coordinates: [square.coordinates],
    });

    expect(
      prunedMultiPolygon({
        ...one,
        geometry: {
          type: 'MultiPolygon',
          coordinates: [[square.coordinates[0]!.slice(2)]],
        },
      }),
    ).toBeUndefined();
  });
});

describe('moving a vertex', () => {
  it('keeps its channels, but not the elevation of where it stood', () => {
    const moved = moveVertex(track(), 0, 1, [17.015, 48.001]);

    expect(moved.geometry).toMatchObject({
      coordinates: [
        [17, 48, 200],
        [17.015, 48.001],
        [17.02, 48, 220],
      ],
    });

    expect(channel(moved, 'heart')).toEqual([100, 110, 120]);
  });

  it('closes a ring again', () => {
    const feature: Feature = {
      type: 'Feature',
      properties: {},
      geometry: square,
    };

    const moved = moveVertex(feature, 0, 0, [-1, -1]);

    expect((moved.geometry as Polygon).coordinates[0]).toEqual([
      [-1, -1],
      [1, 0],
      [1, 1],
      [0, 1],
      [-1, -1],
    ]);
  });
});

describe('setting a vertex values', () => {
  it('writes the position and the named channels only', () => {
    const edited = setVertexValues(track(), 0, 1, [17.011, 48.001], {
      heart: 115,
    });

    expect(edited.geometry).toMatchObject({
      coordinates: [
        [17, 48, 200],
        [17.011, 48.001],
        [17.02, 48, 220],
      ],
    });

    expect(channel(edited, 'heart')).toEqual([100, 115, 120]);

    expect(channel(edited, 'times')).toEqual(['t0', 't1', 't2']);
  });

  it('creates no channel the line lacks', () => {
    const edited = setVertexValues(track(), 0, 2, [17.02, 48, 220], {
      powers: 250,
    });

    expect(channel(edited, 'powers')).toBeUndefined();
  });

  it('writes a segment of a multi-segment track', () => {
    const feature: Feature = {
      type: 'Feature',
      properties: {
        coordinateProperties: {
          heart: [
            [1, 2],
            [3, 4],
          ],
        },
      },
      geometry: {
        type: 'MultiLineString',
        coordinates: [
          [
            [0, 0],
            [1, 0],
          ],
          [
            [2, 0],
            [3, 0],
          ],
        ],
      },
    };

    const edited = setVertexValues(feature, 1, 0, [2, 0], { heart: null });

    expect(channel(edited, 'heart')).toEqual([
      [1, 2],
      [null, 4],
    ]);
  });
});

describe('inserting a vertex', () => {
  it('gives it no recorded data', () => {
    const inserted = insertVertex(track(), 0, 1, [17.005, 48]);

    expect(channel(inserted, 'times')).toEqual(['t0', null, 't1', 't2']);

    expect(channel(inserted, 'heart')).toEqual([100, null, 110, 120]);
  });
});

describe('deleting a vertex', () => {
  it('takes its channel entries along', () => {
    const deleted = deleteVertex(track(), 0, 1);

    expect(channel(deleted, 'times')).toEqual(['t0', 't2']);
  });
});

describe('reversing', () => {
  it('turns the channels round with the line', () => {
    const reversed = reverseFeature(track());

    expect(channel(reversed, 'heart')).toEqual([120, 110, 100]);

    expect(reversed.geometry).toMatchObject({
      coordinates: [
        [17.02, 48, 220],
        [17.01, 48, 210],
        [17, 48, 200],
      ],
    });
  });
});

describe('completed', () => {
  it('drops a hole still short of a ring', () => {
    const feature: Feature = {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
        coordinates: [
          square.coordinates[0]!,
          [
            [0.2, 0.2],
            [0.2, 0.2],
          ],
        ],
      },
    };

    expect((completed(feature)!.geometry as Polygon).coordinates).toHaveLength(
      1,
    );
  });

  it('drops a line of one vertex', () => {
    expect(
      completed({
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: [[0, 0]] },
      }),
    ).toBeUndefined();
  });

  // Three segments: a full one, a lone fix, and an empty one.
  const gapped = (): Feature => ({
    type: 'Feature',
    properties: {
      coordinateProperties: { times: [['t0', 't1'], ['t2'], []] },
    },
    geometry: {
      type: 'MultiLineString',
      coordinates: [
        [
          [17, 48],
          [17.01, 48],
        ],
        [[17.02, 48]],
        [],
      ],
    },
  });

  it('drops an empty segment, data and all, and keeps a lone fix', () => {
    const kept = completed(gapped())!;

    expect(kept.geometry.type).toBe('MultiLineString');

    expect(
      (kept.geometry as { coordinates: unknown[] }).coordinates,
    ).toHaveLength(2);

    expect(channel(kept, 'times')).toEqual([['t0', 't1'], ['t2']]);
  });

  it('drops one segment of a gapped line, one left being a plain line', () => {
    const kept = deletePart(completed(gapped())!, 1);

    expect(kept.geometry).toEqual({
      type: 'LineString',
      coordinates: [
        [17, 48],
        [17.01, 48],
      ],
    });

    expect(channel(kept, 'times')).toEqual(['t0', 't1']);
  });

  it('leaves a complete gapped line the same object', () => {
    const whole: Feature = {
      ...gapped(),
      geometry: {
        type: 'MultiLineString',
        coordinates: [
          [
            [17, 48],
            [17.01, 48],
          ],
          [
            [17.02, 48],
            [17.03, 48],
          ],
        ],
      },
    };

    expect(completed(whole)).toBe(whole);
  });
});

describe('ownSnapLines', () => {
  const vertices = [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
  ];

  const line = { type: 'LineString' as const, coordinates: vertices };

  it('leaves out the segment a drawn line goes on from', () => {
    expect(ownSnapLines(line, 0, 2, 4)).toEqual([vertices.slice(0, 3)]);
  });

  it('leaves out the segments beside a dragged vertex', () => {
    expect(ownSnapLines(line, 0, 0, 2)).toEqual([
      [vertices[0]],
      vertices.slice(2),
    ]);

    expect(ownSnapLines(line, 0, -1, 1)).toEqual([vertices.slice(1)]);
  });

  it('keeps the first vertex of a line of two', () => {
    const two = { ...line, coordinates: vertices.slice(0, 2) };

    expect(ownSnapLines(two, 0, 0, 2)).toEqual([[vertices[0]]]);
  });

  it('takes the other parts whole, and nothing of a polygon', () => {
    const other = [
      [5, 5],
      [6, 6],
    ];

    expect(
      ownSnapLines(
        { type: 'MultiLineString', coordinates: [other, vertices] },
        1,
        2,
        4,
      ),
    ).toEqual([other, vertices.slice(0, 3)]);

    expect(
      ownSnapLines(
        { type: 'Polygon', coordinates: [[...vertices, vertices[0]!]] },
        0,
        2,
        4,
      ),
    ).toEqual([]);
  });
});
