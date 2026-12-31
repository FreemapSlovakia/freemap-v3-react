import {
  clearMapFeatures,
  closeTool,
  openTool,
  selectFeature,
} from '@app/store/actions.js';
import { mapsLoaded } from '@features/myMaps/model/actions.js';
import type { Feature, FeatureCollection, Polygon } from 'geojson';
import { describe, expect, it } from 'vitest';
import {
  dataViewerAddFeatures,
  dataViewerColorizeByProperty,
  dataViewerColorizeTrackBy,
  dataViewerCutHole,
  dataViewerDelete,
  dataViewerDeleteFeature,
  dataViewerDeleteVertex,
  dataViewerDrawAppend,
  dataViewerDrawContinue,
  dataViewerDrawStart,
  dataViewerDrawStop,
  dataViewerEditFeatures,
  dataViewerExplodeTrack,
  dataViewerGpxLoad,
  dataViewerInsertVertex,
  dataViewerJoinTracks,
  dataViewerMoveFeature,
  dataViewerSetColorize,
  dataViewerSetData,
  dataViewerSetFeatureProperties,
  dataViewerSetJoining,
  dataViewerSetSplitting,
  dataViewerSetTrackUID,
  dataViewerSplitTrack,
  NO_COLORIZE,
} from './actions.js';
import {
  type DataViewerState,
  dataViewerInitialState,
  dataViewerReducer,
} from './reducer.js';

/** Pure reducer tests for the track-viewer slice. */

describe('dataViewerReducer — colorize', () => {
  const zones = { key: 'Zóna', colors: { A: '#ff0000' } };

  it('colors by a mode or by a property, never both', () => {
    const byMode = dataViewerReducer(
      dataViewerInitialState,
      dataViewerColorizeTrackBy('elevation'),
    );

    const byProperty = dataViewerReducer(
      byMode,
      dataViewerColorizeByProperty(zones),
    );

    expect(byProperty.colorizeTrackBy).toBeNull();
    expect(byProperty.colorizeByProperty).toEqual(zones);

    expect(
      dataViewerReducer(byProperty, dataViewerColorizeTrackBy('elevation'))
        .colorizeByProperty,
    ).toBeNull();
  });

  it('goes with the data', () => {
    const state = { ...dataViewerInitialState, colorizeByProperty: zones };

    expect(
      dataViewerReducer(state, clearMapFeatures()).colorizeByProperty,
    ).toBeNull();
  });

  it('is set whole, as an entry gives it', () => {
    const state = {
      ...dataViewerInitialState,
      colorizeTrackBy: 'speed' as const,
    };

    expect(
      dataViewerReducer(
        state,
        dataViewerSetColorize({ ...NO_COLORIZE, colorizeByProperty: zones }),
      ),
    ).toMatchObject({ colorizeTrackBy: null, colorizeByProperty: zones });
  });

  it('is what an opened map says, and stays when one is merged into data', () => {
    const state = {
      ...dataViewerInitialState,
      trackGeojson: fc,
      colorizeByProperty: zones,
    };

    const loaded = (merge?: boolean, over: DataViewerState = state) =>
      dataViewerReducer(
        over,
        mapsLoaded({
          merge,
          meta: {} as never,
          data: { trackViewer: { trackGeojson: fc, colorizeTrackBy: 'speed' } },
        }),
      );

    expect(loaded()).toMatchObject({
      colorizeTrackBy: 'speed',
      colorizeByProperty: null,
    });

    expect(loaded(true)).toMatchObject({
      colorizeTrackBy: null,
      colorizeByProperty: zones,
    });

    // Merged into nothing, the map's own coloring comes along.
    expect(
      loaded(true, { ...dataViewerInitialState, colorizeByProperty: zones }),
    ).toMatchObject({ colorizeTrackBy: 'speed', colorizeByProperty: null });
  });
});

describe('dataViewerReducer — new-track elevation guard', () => {
  const line = (
    coordinates: number[][],
    properties: Record<string, unknown> = {},
  ): FeatureCollection => ({
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties,
        geometry: { type: 'LineString', coordinates },
      },
    ],
  });

  // Colored data already loaded, which the new data replaces.
  const state = {
    ...dataViewerInitialState,
    trackGeojson: line([
      [18, 48],
      [18.1, 48],
    ]),
    colorizeTrackBy: 'elevation' as const,
  };

  it('starts data landing on none uncolored, unless it brings a coloring', () => {
    const empty = { ...state, trackGeojson: null };

    const data = line([
      [17, 48],
      [17.1, 48],
    ]);

    expect(
      dataViewerReducer(empty, dataViewerSetData({ trackGeojson: data }))
        .colorizeTrackBy,
    ).toBeNull();

    expect(
      dataViewerReducer(
        empty,
        dataViewerSetData({
          trackGeojson: data,
          colorize: { ...NO_COLORIZE, colorizeTrackBy: 'elevation' },
        }),
      ).colorizeTrackBy,
    ).toBe('elevation');
  });

  const partial = line(
    [
      [17, 48, 500],
      [17.1, 48],
    ],
    {
      coordinateProperties: {
        times: ['2026-01-01T00:00:00Z', '2026-01-01T00:01:00Z'],
      },
    },
  );

  it('drops an elevation-derived mode when new data has a recording short of elevation', () => {
    // An import, or a recording matched to the roads.
    const next = dataViewerReducer(
      state,
      dataViewerSetData({ trackGeojson: partial }),
    );

    expect(next.colorizeTrackBy).toBeNull();
  });

  it('keeps it where a link or a reload restores the data', () => {
    expect(
      dataViewerReducer(
        state,
        dataViewerSetData({
          trackGeojson: partial,
          colorize: { ...NO_COLORIZE, colorizeTrackBy: 'elevation' },
        }),
      ).colorizeTrackBy,
    ).toBe('elevation');
  });

  it('keeps it for a line without per-point data, drawn from the terrain', () => {
    const next = dataViewerReducer(
      state,
      dataViewerSetData({
        trackGeojson: line([
          [17, 48],
          [17.1, 48],
        ]),
      }),
    );

    expect(next.colorizeTrackBy).toBe('elevation');
  });

  it('starts replaced data uncolored', () => {
    const next = dataViewerReducer(
      {
        ...dataViewerInitialState,
        colorizeByProperty: { key: 'Zóna', colors: {} },
      },
      dataViewerSetData({ trackGeojson: partial, replace: true }),
    );

    expect(next.colorizeByProperty).toBeNull();
  });

  it('leaves the mode untouched when the payload omits the track', () => {
    expect(
      dataViewerReducer(state, dataViewerSetData({ focus: true }))
        .colorizeTrackBy,
    ).toBe('elevation');
  });
});

const fc: FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {},
      geometry: { type: 'Point', coordinates: [17, 48] },
    },
  ],
};

describe('dataViewerReducer — setData', () => {
  it('stores the geojson', () => {
    const next = dataViewerReducer(
      dataViewerInitialState,
      dataViewerSetData({ trackGeojson: fc }),
    );

    expect(next.trackGeojson).toBe(fc);
  });

  it('takes an empty collection for none', () => {
    const next = dataViewerReducer(
      { ...dataViewerInitialState, trackGeojson: fc },
      dataViewerSetData({
        trackGeojson: { type: 'FeatureCollection', features: [] },
      }),
    );

    expect(next.trackGeojson).toBeNull();
  });

  it('keeps the existing geojson when the payload omits it', () => {
    const state = { ...dataViewerInitialState, trackGeojson: fc };

    const next = dataViewerReducer(state, dataViewerSetData({ focus: true }));

    expect(next.trackGeojson).toBe(fc); // not clobbered by an omitted field
  });
});

describe('dataViewerReducer — times spelling', () => {
  // Imports are normalized on the way in, but a saved map and the IndexedDB
  // restore hand back whatever they stored.
  it('moves root-spelled times into coordinateProperties on load', () => {
    const times = ['2026-01-01T00:00:00Z', '2026-01-01T00:01:00Z'];

    const next = dataViewerReducer(
      dataViewerInitialState,
      dataViewerSetData({
        trackGeojson: {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { coordTimes: times },
              geometry: {
                type: 'LineString',
                coordinates: [
                  [17, 48],
                  [17.001, 48],
                ],
              },
            },
          ],
        },
      }),
    );

    const props = next.trackGeojson?.features[0]?.properties;

    expect(props?.['coordTimes']).toBeUndefined();
    expect(props?.['coordinateProperties']).toEqual({ times });
  });

  it('hands the collection straight back when there is nothing to move', () => {
    const next = dataViewerReducer(
      dataViewerInitialState,
      dataViewerSetData({ trackGeojson: fc }),
    );

    expect(next.trackGeojson).toBe(fc);
  });
});

describe('dataViewerReducer — simple setters', () => {
  it('setTrackUID stores the uid', () => {
    const next = dataViewerReducer(
      dataViewerInitialState,
      dataViewerSetTrackUID('abc'),
    );

    expect(next.trackUID).toBe('abc');
  });

  it('gpxLoad stores the url', () => {
    const next = dataViewerReducer(
      dataViewerInitialState,
      dataViewerGpxLoad('https://x/y.gpx'),
    );

    expect(next.gpxUrl).toBe('https://x/y.gpx');
  });
});

describe('dataViewerReducer — reset actions', () => {
  it('delete clears the track', () => {
    const state = {
      ...dataViewerInitialState,
      trackGeojson: fc,
      trackUID: 'u',
    };

    const next = dataViewerReducer(state, dataViewerDelete());

    expect(next.trackGeojson).toBeNull();
    expect(next.trackUID).toBeNull();
  });

  it('clearMapFeatures resets everything to initial', () => {
    const state = { ...dataViewerInitialState, trackGeojson: fc };

    expect(dataViewerReducer(state, clearMapFeatures())).toEqual(
      dataViewerInitialState,
    );
  });
});

describe('dataViewerReducer — deleteFeature', () => {
  const line = (name: string): Feature => ({
    type: 'Feature',
    properties: { name },
    geometry: { type: 'LineString', coordinates: [] },
  });

  const three: FeatureCollection = {
    type: 'FeatureCollection',
    features: [line('a'), line('b'), line('c')],
  };

  const stateOf = (activeTrackIndex: number | null) => ({
    ...dataViewerInitialState,
    trackGeojson: three,
    activeTrackIndex,
    trackUID: 'u',
    gpxUrl: 'https://x/y.gpx',
  });

  it('removes the feature and forgets where the data came from', () => {
    const next = dataViewerReducer(stateOf(null), dataViewerDeleteFeature(1));

    expect(
      next.trackGeojson?.features.map((f) => f.properties?.['name']),
    ).toEqual(['a', 'c']);

    expect(next.trackUID).toBeNull();
    expect(next.gpxUrl).toBeNull();
  });

  it('renumbers an active track that sat after the removed one', () => {
    expect(
      dataViewerReducer(stateOf(2), dataViewerDeleteFeature(0))
        .activeTrackIndex,
    ).toBe(1);
  });

  it('drops the active track when it is the one removed', () => {
    expect(
      dataViewerReducer(stateOf(1), dataViewerDeleteFeature(1))
        .activeTrackIndex,
    ).toBeNull();
  });

  it('leaves an active track that sat before the removed one', () => {
    expect(
      dataViewerReducer(stateOf(0), dataViewerDeleteFeature(2))
        .activeTrackIndex,
    ).toBe(0);
  });

  it('clears the view with the last feature', () => {
    const state = {
      ...dataViewerInitialState,
      trackGeojson: {
        type: 'FeatureCollection',
        features: [line('a')],
      } as FeatureCollection,
    };

    expect(dataViewerReducer(state, dataViewerDeleteFeature(0))).toEqual(
      dataViewerInitialState,
    );
  });

  it('moves a feature, the active line going along', () => {
    const state = {
      ...stateOf(0),
      renderTrackGeojson: structuredClone(three),
    };

    const next = dataViewerReducer(
      state,
      dataViewerMoveFeature({ index: 0, to: 2 }),
    );

    const names = (fc: FeatureCollection | null) =>
      fc?.features.map((f) => f.properties?.['name']);

    expect(names(next.trackGeojson)).toEqual(['b', 'c', 'a']);

    expect(names(next.renderTrackGeojson)).toEqual(['b', 'c', 'a']);

    expect(next.activeTrackIndex).toBe(2);

    expect(next.trackUID).toBeNull();
  });

  it('keeps the first line active when another is moved before it', () => {
    expect(
      dataViewerReducer(
        stateOf(null),
        dataViewerMoveFeature({ index: 2, to: 0 }),
      ).activeTrackIndex,
    ).toBe(1);
  });

  it('ignores an index that names no feature', () => {
    const state = stateOf(null);

    expect(dataViewerReducer(state, dataViewerDeleteFeature(9))).toBe(state);
  });
});

const track = (name: string, segments: number[][][]): Feature => ({
  type: 'Feature',
  properties: { name },
  geometry:
    segments.length === 1
      ? { type: 'LineString', coordinates: segments[0]! }
      : { type: 'MultiLineString', coordinates: segments },
});

const straight = (n: number) =>
  Array.from({ length: n }, (_, i): number[] => [i, 0]);

const loaded = (features: Feature[]) => ({
  ...dataViewerInitialState,
  trackGeojson: { type: 'FeatureCollection', features } as FeatureCollection,
  trackUID: 'abc',
  gpxUrl: 'https://x/y.gpx',
  splitting: true,
});

const cutInTwo = (features: Feature[], pointIndex = 2) =>
  dataViewerReducer(
    loaded(features),
    dataViewerSplitTrack({ featureIndex: 0, segmentIndex: 0, pointIndex }),
  );

describe('dataViewerReducer — splitting', () => {
  it('puts the two halves in the place of the track', () => {
    const next = cutInTwo([track('a', [straight(5)])]);

    expect(next.trackGeojson?.features).toHaveLength(2);
    expect(
      next.trackGeojson?.features.map(
        (f) => (f.geometry as { coordinates: unknown[] }).coordinates.length,
      ),
    ).toEqual([3, 3]);

    // The edit makes it this browser own copy, and drops what derived from it.
    expect(next.trackUID).toBeNull();
    expect(next.gpxUrl).toBeNull();
    expect(next.renderTrackGeojson).toBeNull();
    expect(next.splitting).toBe(false);
  });

  it('shifts an active track that came after the one cut', () => {
    const next = dataViewerReducer(
      {
        ...loaded([track('a', [straight(5)]), track('b', [straight(5)])]),
        activeTrackIndex: 1,
      },
      dataViewerSplitTrack({ featureIndex: 0, segmentIndex: 0, pointIndex: 2 }),
    );

    expect(next.activeTrackIndex).toBe(2);
    expect(next.trackGeojson?.features.at(-1)?.properties?.['name']).toBe('b');
  });

  it('leaves the collection alone when the cut is at an end', () => {
    const next = cutInTwo([track('a', [straight(5)])], 0);

    expect(next.trackGeojson?.features).toHaveLength(1);
    expect(next.trackUID).toBe('abc');
  });

  it('explodes a paused recording into a feature per segment', () => {
    const next = dataViewerReducer(
      loaded([track('a', [straight(3), straight(4)])]),
      dataViewerExplodeTrack(0),
    );

    expect(next.trackGeojson?.features).toHaveLength(2);
    expect(next.trackGeojson?.features.map((f) => f.geometry.type)).toEqual([
      'LineString',
      'LineString',
    ]);
  });

  it('disarms a join when the split cursor is armed', () => {
    const state = dataViewerReducer(
      dataViewerInitialState,
      dataViewerSetJoining({ featureIndex: 0, mode: 'line' }),
    );

    expect(
      dataViewerReducer(state, dataViewerSetSplitting(true)).joinWith,
    ).toBe(null);
  });

  it('disarms when the selection moves on', () => {
    const state = dataViewerReducer(
      dataViewerInitialState,
      dataViewerSetSplitting(true),
    );

    expect(state.splitting).toBe(true);
    expect(dataViewerReducer(state, selectFeature(null)).splitting).toBe(false);
  });

  // Reaching for a tool drops the selection without a `selectFeature`, and the
  // armed click would otherwise stay live with its toolbar gone.
  it.each([
    ['a tool opening', openTool('draw-points')],
    ['the panel closing', closeTool('import-file')],
  ])('disarms on %s', (_what, action) => {
    const state = dataViewerReducer(
      dataViewerInitialState,
      dataViewerSetSplitting(true),
    );

    expect(dataViewerReducer(state, action).splitting).toBe(false);
  });
});

describe('dataViewerReducer — joining', () => {
  const armed = (features: Feature[], featureIndex = 0) => ({
    ...loaded(features),
    splitting: false,
    joinWith: { featureIndex, mode: 'line' as const },
  });

  const joinWith = (other: number, target = 0) =>
    dataViewerJoinTracks({ target, other, mode: 'line', ends: {} });

  it('puts the join where the armed track was and takes the other away', () => {
    const next = dataViewerReducer(
      armed([track('a', [straight(3)]), track('b', [straight(3)])]),
      joinWith(1),
    );

    expect(next.trackGeojson?.features).toHaveLength(1);
    expect(next.trackGeojson?.features[0]?.properties?.['name']).toBe('a, b');

    // The edit makes it this browser's own copy, and disarms the mode.
    expect(next.trackUID).toBeNull();
    expect(next.renderTrackGeojson).toBeNull();
    expect(next.joinWith).toBeNull();
  });

  describe('a full elevation override', () => {
    const credits = [{ type: 'data' as const, name: 'DMR 5.0' }];

    const overridden = {
      ...dataViewerInitialState,
      trackGeojson: {
        type: 'FeatureCollection' as const,
        features: [track('a', [straight(3)])],
      },
      elevationDecision: 'all' as const,
      elevationAttributions: credits,
    };

    // The values are still the model's, so are their credits; a point added
    // without one is what "Update elevation" is then offered for.
    it('holds, credits and all, once a point is added', () => {
      const next = dataViewerReducer(
        overridden,
        dataViewerInsertVertex({
          index: 0,
          part: 0,
          vertex: 1,
          position: [17.05, 48],
        }),
      );

      expect(next.elevationDecision).toBe('all');

      expect(next.elevationAttributions).toEqual(credits);
    });
  });

  it('reopens the elevation decision, which was one track’s', () => {
    const next = dataViewerReducer(
      {
        ...armed([track('a', [straight(3)]), track('b', [straight(3)])]),
        elevationDecision: 'all',
        elevationAttributions: [{ type: 'data', name: 'DMR 5.0' }],
      },
      joinWith(1),
    );

    expect(next.elevationDecision).toBe('undecided');
    expect(next.elevationAttributions).toEqual([]);
  });

  it('moves an active track that came after the one joined in', () => {
    const next = dataViewerReducer(
      {
        ...armed(
          [
            track('a', [straight(3)]),
            track('b', [straight(3)]),
            track('c', [straight(3)]),
          ],
          0,
        ),
        activeTrackIndex: 2,
      },
      joinWith(1),
    );

    expect(next.activeTrackIndex).toBe(1);
    expect(next.trackGeojson?.features[1]?.properties?.['name']).toBe('c');
  });

  it('follows the join with an active track that was either half', () => {
    const next = dataViewerReducer(
      {
        ...armed([track('a', [straight(3)]), track('b', [straight(3)])], 1),
        activeTrackIndex: 1,
      },
      joinWith(0, 1),
    );

    expect(next.activeTrackIndex).toBe(0);
  });

  it('declines a track that is not a line, and its own track', () => {
    const point: Feature = {
      type: 'Feature',
      properties: {},
      geometry: { type: 'Point', coordinates: [0, 0] },
    };

    const state = armed([track('a', [straight(3)]), point]);

    expect(
      dataViewerReducer(state, joinWith(1)).trackGeojson?.features,
    ).toHaveLength(2);

    expect(
      dataViewerReducer(state, joinWith(0)).trackGeojson?.features,
    ).toHaveLength(2);
  });
});

describe('dataViewerReducer — drawing', () => {
  const draw = (...actions: Parameters<typeof dataViewerReducer>[1][]) =>
    actions.reduce(dataViewerReducer, dataViewerInitialState);

  const start = (type: 'line' | 'polygon') =>
    dataViewerDrawStart({
      type,
      position: [0, 0],
      index: 0,
      properties: {},
    });

  it('draws a line vertex by vertex into a new feature', () => {
    const state = draw(
      start('line'),
      dataViewerDrawAppend([1, 0]),
      dataViewerDrawAppend([1, 1]),
    );

    expect(state.drawing).toEqual({ index: 0, part: 0 });

    expect(state.trackGeojson?.features[0]?.geometry).toEqual({
      type: 'LineString',
      coordinates: [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
    });
  });

  it('keeps a polygon ring closed as it grows', () => {
    const state = draw(
      start('polygon'),
      dataViewerDrawAppend([1, 0]),
      dataViewerDrawAppend([1, 1]),
    );

    expect(state.trackGeojson?.features[0]?.geometry).toEqual({
      type: 'Polygon',
      coordinates: [
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
        ],
      ],
    });
  });

  it('drops a drawing that ended too short to be a line', () => {
    const state = draw(start('line'), dataViewerDrawStop());

    expect(state.drawing).toBeNull();

    expect(state.trackGeojson).toBeNull();
  });

  it('ends the drawing on a selection, keeping a finished line', () => {
    const state = draw(
      start('line'),
      dataViewerDrawAppend([1, 0]),
      selectFeature(null),
    );

    expect(state.drawing).toBeNull();

    expect(state.trackGeojson?.features).toHaveLength(1);
  });

  it('cuts a hole as a further ring of the polygon', () => {
    const state = draw(
      start('polygon'),
      dataViewerDrawAppend([4, 0]),
      dataViewerDrawAppend([4, 4]),
      dataViewerDrawStop(),
      dataViewerCutHole(0),
      dataViewerDrawStart({ ring: 0, position: [1, 1] }),
      dataViewerDrawAppend([2, 1]),
      dataViewerDrawAppend([2, 2]),
      dataViewerDrawStop(),
    );

    expect(
      (state.trackGeojson!.features[0]!.geometry as Polygon).coordinates,
    ).toHaveLength(2);
  });

  it('turns a polygon typed as a line into its open outline', () => {
    const state = draw(
      start('polygon'),
      dataViewerDrawAppend([1, 0]),
      dataViewerDrawAppend([1, 1]),
      dataViewerDrawStop(),
      dataViewerSetFeatureProperties([
        { index: 0, properties: { 'freemap:type': 'line' } },
      ]),
    );

    expect(state.trackGeojson?.features[0]?.geometry).toEqual({
      type: 'LineString',
      coordinates: [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
    });
  });

  it('draws on after a vertex deletion leaves a single one', () => {
    const state = draw(
      start('line'),
      dataViewerDrawAppend([1, 0]),
      dataViewerDeleteVertex({ index: 0, part: 0, vertex: 0 }),
      dataViewerDrawAppend([2, 0]),
    );

    expect(state.drawing).not.toBeNull();

    expect(state.trackGeojson?.features[0]?.geometry).toMatchObject({
      coordinates: [
        [1, 0],
        [2, 0],
      ],
    });
  });

  it('ends a hole being cut as another hole goes with its vertex', () => {
    const cutting = draw(
      start('polygon'),
      dataViewerDrawAppend([9, 0]),
      dataViewerDrawAppend([9, 9]),
      dataViewerDrawAppend([0, 9]),
      dataViewerDrawStop(),
      dataViewerDrawStart({ ring: 0, position: [1, 1] }),
      dataViewerDrawAppend([2, 1]),
      dataViewerDrawAppend([2, 2]),
      dataViewerDrawStop(),
      dataViewerDrawStart({ ring: 0, position: [5, 5] }),
    );

    const rings = (state: typeof cutting) =>
      (state.trackGeojson!.features[0]!.geometry as Polygon).coordinates;

    // An outer vertex to spare leaves the drawing be.
    const outer = dataViewerReducer(
      cutting,
      dataViewerDeleteVertex({ index: 0, part: 0, vertex: 3 }),
    );

    expect(outer.drawing).toEqual({ index: 0, part: 2 });

    expect(rings(outer)).toHaveLength(3);

    const hole = dataViewerReducer(
      cutting,
      dataViewerDeleteVertex({ index: 0, part: 1, vertex: 0 }),
    );

    expect(hole.drawing).toBeNull();

    expect(rings(hole)).toHaveLength(1);
  });

  it('leaves no lone vertex of a segment being drawn', () => {
    const gapped = draw(
      dataViewerAddFeatures({
        features: [
          {
            type: 'Feature',
            properties: {},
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
          },
        ],
      }),
      dataViewerDrawContinue({ index: 0, part: 1, vertex: 1 }),
      dataViewerDeleteVertex({ index: 0, part: 1, vertex: 1 }),
    );

    expect(gapped.drawing).toBeNull();

    expect(gapped.trackGeojson?.features[0]?.geometry).toEqual({
      type: 'LineString',
      coordinates: [
        [0, 0],
        [1, 0],
      ],
    });
  });

  it('ends the drawing with the deletion of its only vertex', () => {
    const state = draw(
      start('line'),
      dataViewerDeleteVertex({ index: 0, part: 0, vertex: 0 }),
    );

    expect(state.drawing).toBeNull();

    expect(state.trackGeojson).toBeNull();
  });

  it('deletes a vertex, and the line with its last but one', () => {
    const line = draw(
      start('line'),
      dataViewerDrawAppend([1, 0]),
      dataViewerDrawAppend([1, 1]),
      dataViewerDrawStop(),
    );

    const once = dataViewerReducer(
      line,
      dataViewerDeleteVertex({ index: 0, part: 0, vertex: 1 }),
    );

    expect(once.trackGeojson?.features[0]?.geometry).toMatchObject({
      coordinates: [
        [0, 0],
        [1, 1],
      ],
    });

    expect(
      dataViewerReducer(
        once,
        dataViewerDeleteVertex({ index: 0, part: 0, vertex: 0 }),
      ).trackGeojson,
    ).toBeNull();
  });

  const peak: Feature = {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Point', coordinates: [17, 48] },
  };

  it('takes an edit of the collection with nothing on the map yet', () => {
    expect(
      dataViewerReducer(dataViewerInitialState, dataViewerEditFeatures([peak]))
        .trackGeojson?.features,
    ).toEqual([peak]);
  });

  it('drops a line still being drawn from an edit built before it ended', () => {
    const drawing = draw(start('line'));

    const edited = dataViewerReducer(
      drawing,
      dataViewerEditFeatures([...drawing.trackGeojson!.features, peak]),
    );

    expect(edited.drawing).toBeNull();

    expect(edited.trackGeojson?.features).toEqual([peak]);
  });
});

describe('dataViewerReducer — breaking a polygon apart', () => {
  const outer = [
    [0, 0],
    [3, 0],
    [3, 3],
    [0, 0],
  ];

  const hole = [
    [1, 1],
    [2, 1],
    [2, 2],
    [1, 1],
  ];

  it('gives a polygon per ring, the holes wearing its style alone', () => {
    const next = dataViewerReducer(
      {
        ...dataViewerInitialState,
        trackGeojson: {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { name: 'Meadow', stroke: '#ff0000' },
              geometry: { type: 'Polygon', coordinates: [outer, hole] },
            },
          ],
        },
      },
      dataViewerExplodeTrack(0),
    );

    const [kept, detached] = next.trackGeojson!.features;

    expect(kept!.geometry).toEqual({ type: 'Polygon', coordinates: [outer] });

    expect(kept!.properties?.['name']).toBe('Meadow');

    expect(detached!.geometry).toEqual({
      type: 'Polygon',
      coordinates: [hole],
    });

    expect(detached!.properties?.['name']).toBeUndefined();
  });
});

describe('dataViewerReducer — continuing a gapped line', () => {
  const gapped = {
    ...dataViewerInitialState,
    trackGeojson: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'MultiLineString',
            coordinates: [
              [
                [17, 48],
                [17.1, 48],
              ],
              [
                [17.2, 48],
                [17.3, 48],
              ],
            ],
          },
        },
      ],
    } satisfies FeatureCollection,
  };

  const segments = (state: { trackGeojson: FeatureCollection | null }) =>
    (state.trackGeojson!.features[0]!.geometry as { coordinates: number[][][] })
      .coordinates;

  it('draws on from its end, on its last segment', () => {
    const next = dataViewerReducer(
      gapped,
      dataViewerDrawContinue({ index: 0, part: 1, vertex: 1 }),
    );

    expect(next.drawing).toEqual({ index: 0, part: 1 });

    expect(segments(next)).toEqual(segments(gapped));
  });

  it('draws on from its start, turned round with its gap', () => {
    const next = dataViewerReducer(
      gapped,
      dataViewerDrawContinue({ index: 0, part: 0, vertex: 0 }),
    );

    expect(next.drawing).toEqual({ index: 0, part: 1 });

    // The start is now the last segment's end, the gap kept.
    expect(segments(next)).toEqual([
      [
        [17.3, 48],
        [17.2, 48],
      ],
      [
        [17.1, 48],
        [17, 48],
      ],
    ]);
  });
});
