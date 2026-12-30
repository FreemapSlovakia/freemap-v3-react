import { configureStore } from '@reduxjs/toolkit';
import type { LineString, Position } from 'geojson';
import { act } from 'react';
import { Dropdown } from 'react-bootstrap';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dataViewerAddFeatures,
  dataViewerDrawContinue,
} from '../model/actions.js';
import { DATA_VIEWER_SOURCE, featureId } from '../model/dataViewerFeatures.js';
import { dataViewerReducer } from '../model/reducer.js';
import { DrawMenuItems } from './DrawMenuItems.js';
import { SelectedLineMenuItems } from './SelectedLineMenuItems.js';

vi.mock('../translations/useDataViewerMessages.js', () => ({
  useDataViewerMessages: () => ({
    drawMenu: {
      endLine: 'end',
      continueLine: 'continue',
      join: 'as line',
      insertPoint: 'insert',
    },
    join: { asSegments: 'as segments' },
  }),
}));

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
function show(lon: number, on?: number, drawing = false) {
  const store = configureStore({
    reducer: {
      trackViewer: dataViewerReducer,
      map: () => ({ zoom: 14 }),
      drawingSettings: () => ({ style: { width: 4 } }),
      main: () => ({ selection: { type: 'feature', id: 0 } }),
    },
    middleware: (get) =>
      get({ serializableCheck: false, immutableCheck: false }),
  });

  store.dispatch(
    dataViewerAddFeatures({
      features: [line([0, 0], [1, 0]), line([3, 0], [4, 0])],
    }),
  );

  if (drawing) {
    store.dispatch(dataViewerDrawContinue({ index: 0, part: 0, vertex: 1 }));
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
                : { source: DATA_VIEWER_SOURCE, id: featureId(on) }
            }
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
  it('continues the line from its nearer end', () => {
    const after = show(2);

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

    const before = show(-1);

    act(() => before.items[0]!.click());

    expect(before.geometries()[0]).toMatchObject({
      coordinates: [
        [1, 0],
        [0, 0],
        [-1, 0],
      ],
    });
  });

  it('continues beside the line from another world copy', () => {
    const copy = show(362);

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
    const drawn = show(3.2, 1, true);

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

    const selected = show(3.8, 1);

    act(() => selected.items[0]!.click());

    expect(selected.geometries()).toMatchObject(joined);

    const drawn = show(3.8, 1, true);

    act(() => drawn.items[1]!.click());

    expect(drawn.geometries()).toMatchObject(joined);
  });

  it('offers nothing on the selected line itself', () => {
    expect(show(0.5, 0).items).toHaveLength(0);
  });
});
