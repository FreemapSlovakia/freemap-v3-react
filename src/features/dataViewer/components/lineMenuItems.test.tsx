import { configureStore } from '@reduxjs/toolkit';
import type { LatLon } from '@shared/types/common.js';
import type { Feature, LineString, Position } from 'geojson';
import { act } from 'react';
import { Dropdown } from 'react-bootstrap';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dataViewerAddFeatures,
  dataViewerDrawAppend,
  dataViewerDrawContinue,
  dataViewerDrawStart,
} from '../model/actions.js';
import { DATA_VIEWER_SOURCE, featureId } from '../model/dataViewerFeatures.js';
import { dataViewerReducer } from '../model/reducer.js';
import { DrawMenuItems } from './DrawMenuItems.js';
import { SelectedLineMenuItems } from './SelectedLineMenuItems.js';

vi.mock('../translations/useDataViewerMessages.js', () => ({
  useDataViewerMessages: () => ({
    drawMenu: {
      endHere: 'end',
      continueHere: 'continue',
      join: 'as line',
      insertPoint: 'insert',
    },
    join: {
      action: 'join',
      asSegments: 'as segments',
      timesBroken: () => 'times broken',
    },
  }),
}));

const openModal = vi.hoisted(() => vi.fn());

vi.mock('@shared/components/ModalProvider.js', () => ({ openModal }));

vi.mock('@shared/trackMatomo.js', () => ({ trackMatomo: () => undefined }));

let host: HTMLElement;

let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

  host = document.body.appendChild(document.createElement('div'));

  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());

  host.remove();

  vi.unstubAllGlobals();
});

const line = (...coordinates: Position[]) => ({
  type: 'Feature' as const,
  properties: {},
  geometry: { type: 'LineString', coordinates } as LineString,
});

/** The menu with the first of two lines selected. */
function show(
  lon: number,
  on?: number,
  drawing = false,
  /** The selected vertex, rather than the whole line. */
  vertex?: number,
  /** Where the click was, the menu being snapped to `lon`. */
  clicked?: LatLon,
  /** The features, or the corners of a polygon being drawn. */
  data: Feature[] | Position[] = [line([0, 0], [1, 0]), line([3, 0], [4, 0])],
) {
  const store = configureStore({
    reducer: {
      trackViewer: dataViewerReducer,
      map: () => ({ zoom: 14 }),
      drawingSettings: () => ({ snapping: true }),
      elevationChart: () => ({ target: null }),
      trackViewerSettings: () => ({ style: { width: 4 } }),
      main: () => ({
        selection:
          vertex === undefined
            ? { type: 'feature', id: 0 }
            : { type: 'vertex', id: 0, part: 0, vertex },
      }),
    },
    middleware: (get) =>
      get({ serializableCheck: false, immutableCheck: false }),
  });

  const [first, ...corners] = data;

  if (Array.isArray(first)) {
    store.dispatch(
      dataViewerDrawStart({
        type: 'polygon',
        position: first,
        index: 0,
        properties: {},
      }),
    );

    for (const corner of corners) {
      store.dispatch(dataViewerDrawAppend(corner as Position));
    }
  } else {
    store.dispatch(dataViewerAddFeatures({ features: data as Feature[] }));

    if (drawing) {
      store.dispatch(dataViewerDrawContinue({ index: 0, part: 0, vertex: 1 }));
    }
  }

  const Items = drawing ? DrawMenuItems : SelectedLineMenuItems;

  act(() =>
    root.render(
      <Provider store={store}>
        <Dropdown show>
          <Items
            at={{ lat: 0, lon }}
            feature={
              on === undefined
                ? undefined
                : {
                    source: DATA_VIEWER_SOURCE,
                    id: featureId(on),
                    ...(clicked && { clicked }),
                  }
            }
            takesClick={false}
            onAct={() => undefined}
          />
        </Dropdown>
      </Provider>,
    ),
  );

  return {
    items: [...host.querySelectorAll('button')],
    geometries: () =>
      store
        .getState()
        .trackViewer.trackGeojson!.features.map((f) => f.geometry),
    drawing: () => store.getState().trackViewer.drawing,
  };
}

describe('line menu items', () => {
  it('goes on from the selected end point, though the other is nearer', () => {
    const on = show(2, undefined, false, 0);

    act(() => on.items[0]!.click());

    expect(on.geometries()[0]).toMatchObject({
      coordinates: [
        [1, 0],
        [0, 0],
        [2, 0],
      ],
    });

    const joined = show(3, 1, false, 0);

    act(() => joined.items[0]!.click());

    expect(joined.geometries()[0]).toMatchObject({
      coordinates: [
        [1, 0],
        [0, 0],
        [3, 0],
        [4, 0],
      ],
    });
  });

  it('continues only from a selected end point', () => {
    expect(show(2).items).toEqual([]);

    const after = show(2, undefined, false, 1);

    expect(after.items.map((i) => i.textContent)).toEqual(['continue']);

    act(() => after.items[0]!.click());

    expect(after.geometries()[0]).toMatchObject({
      coordinates: [
        [0, 0],
        [1, 0],
        [2, 0],
      ],
    });

    expect(after.drawing()).toEqual({ index: 0, part: 0 });
  });

  it('is not snapped to the polygon being drawn', () => {
    const corners = [
      [0, 0],
      [1, 0],
      [1, 1],
    ];

    const drawn = show(
      0.5,
      0,
      true,
      undefined,
      { lat: -0.1, lon: 0.4 },
      corners,
    );

    act(() => drawn.items[1]!.click());

    expect(drawn.geometries()[0]).toMatchObject({
      coordinates: [[...corners, [0.4, -0.1], corners[0]!]],
    });
  });

  it('adds no second point on a corner of the polygon being drawn', () => {
    const corners = [
      [0, 0],
      [1, 0],
      [1, 1],
    ];

    const drawn = show(1, 0, true, undefined, { lat: 0, lon: 1 }, corners);

    // Only to end it.
    expect(drawn.items).toHaveLength(1);

    act(() => drawn.items[0]!.click());

    expect(drawn.geometries()[0]).toMatchObject({
      coordinates: [[...corners, corners[0]!]],
    });
  });

  it('is snapped to the line being drawn too', () => {
    const clicked = { lat: 0.1, lon: 0.4 };

    const drawn = show(0.5, 0, true, undefined, clicked);

    expect(drawn.items.map((i) => i.textContent)).toEqual([
      'insert',
      'continue',
      'end',
    ]);

    act(() => drawn.items[1]!.click());

    expect(drawn.geometries()[0]).toMatchObject({
      coordinates: [
        [0, 0],
        [1, 0],
        [0.5, 0],
      ],
    });
  });

  it('continues beside the line from another world copy', () => {
    const copy = show(362, undefined, false, 1);

    act(() => copy.items[0]!.click());

    expect(copy.geometries()[0]).toMatchObject({
      coordinates: [
        [0, 0],
        [1, 0],
        [2, 0],
      ],
    });
  });

  it('joins with the line under the pointer, either way', () => {
    const asLine = show(3, 1);

    expect(asLine.items.map((i) => i.textContent)).toEqual([
      'as line',
      'as segments',
    ]);

    act(() => asLine.items[0]!.click());

    expect(asLine.geometries()).toMatchObject([
      {
        type: 'LineString',
        coordinates: [
          [0, 0],
          [1, 0],
          [3, 0],
          [4, 0],
        ],
      },
    ]);

    const asSegments = show(3, 1);

    act(() => asSegments.items[1]!.click());

    expect(asSegments.geometries()).toMatchObject([
      { type: 'MultiLineString' },
    ]);
  });

  it('joins the line being drawn and ends the drawing', () => {
    const drawn = show(3, 1, true);

    expect(drawn.items.map((i) => i.textContent)).toEqual([
      'continue',
      'as line',
      'end',
    ]);

    act(() => drawn.items[1]!.click());

    expect(drawn.drawing()).toBeNull();

    expect(drawn.geometries()).toMatchObject([
      {
        type: 'LineString',
        coordinates: [
          [0, 0],
          [1, 0],
          [3, 0],
          [4, 0],
        ],
      },
    ]);
  });

  it('inserts a point into the line being drawn, only on the line', () => {
    const drawn = show(0.5, 0, true);

    expect(drawn.items.map((i) => i.textContent)).toEqual([
      'insert',
      'continue',
      'end',
    ]);

    act(() => drawn.items[0]!.click());

    expect(drawn.geometries()[0]).toMatchObject({
      coordinates: [
        [0, 0],
        [0.5, 0],
        [1, 0],
      ],
    });

    expect(drawn.drawing()).toEqual({ index: 0, part: 0 });

    // On a vertex, though not on its handle.
    expect(show(0, 0, true).items[0]!.textContent).toBe('continue');
  });

  it('meets the end of the other line the menu was opened by', () => {
    const joined = [
      {
        type: 'LineString',
        coordinates: [
          [0, 0],
          [1, 0],
          [4, 0],
          [3, 0],
        ],
      },
    ];

    const selected = show(4, 1);

    act(() => selected.items[0]!.click());

    expect(selected.geometries()).toMatchObject(joined);

    const drawn = show(4, 1, true);

    act(() => drawn.items[1]!.click());

    expect(drawn.geometries()).toMatchObject(joined);
  });

  it('joins only at an end of the other line, on any world copy', () => {
    const names = (...args: Parameters<typeof show>) =>
      show(...args).items.map((i) => i.textContent);

    expect(names(3.5, 1)).toEqual([]);

    expect(names(3.5, 1, false, 1)).toEqual(['continue']);

    expect(names(3.5, 1, true)).toEqual(['continue', 'end']);

    expect(names(363, 1)).toEqual(['as line', 'as segments']);
  });

  it('meets recorded tracks too at the end clicked', async () => {
    const timed = (from: number, ...times: string[]) => ({
      ...line([from, 0], [from + 1, 0]),
      properties: { coordinateProperties: { times } },
    });

    const tracks = [
      timed(0, '2026-01-02T00:00:00Z', '2026-01-02T01:00:00Z'),
      timed(3, '2026-01-01T00:00:00Z', '2026-01-01T01:00:00Z'),
    ];

    const after = {
      coordinates: [
        [0, 0],
        [1, 0],
        [3, 0],
        [4, 0],
      ],
    };

    // The times would go back, so it asks.
    openModal.mockResolvedValueOnce({ result: 'cancel' });

    const refused = show(3, 1, false, undefined, undefined, tracks);

    await act(async () => refused.items[0]!.click());

    expect(refused.geometries()).toHaveLength(2);

    openModal.mockResolvedValueOnce({ result: 'confirm' });

    const joined = show(3, 1, false, undefined, undefined, tracks);

    await act(async () => joined.items[0]!.click());

    expect(joined.geometries()).toMatchObject([after]);

    expect(openModal).toHaveBeenCalledTimes(2);
  });

  it('offers nothing on the selected line itself', () => {
    expect(show(0.5, 0).items).toHaveLength(0);
  });
});
