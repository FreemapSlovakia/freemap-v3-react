import { configureStore, type Middleware } from '@reduxjs/toolkit';
import { metersPerPixel } from '@shared/geoutils.js';
import { project, unproject } from '@shared/webMercator.js';
import type { Feature, Geometry } from 'geojson';
import { act } from 'react';
import { Dropdown } from 'react-bootstrap';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dataViewerAddFeatures } from '../model/actions.js';
import { DATA_VIEWER_SOURCE, featureId } from '../model/dataViewerFeatures.js';
import { dataViewerReducer } from '../model/reducer.js';
import { handleId, VERTEX_HANDLES_SOURCE } from '../vertexHandle.js';
import { LoadedFeatureMenuItems } from './LoadedFeatureMenuItems.js';

vi.mock('../translations/useDataViewerMessages.js', () => ({
  useDataViewerMessages: () => ({
    drawMenu: {
      splitLine: 'split',
      deletePoint: 'delete point',
      deleteLine: 'delete line',
      deleteArea: 'delete area',
      cutHole: 'cut hole',
      deleteHole: 'delete hole',
    },
    breakApart: 'break apart',
  }),
}));

vi.mock('@features/drawing/translations/useDrawingMessages.js', () => ({
  useDrawingMessages: () => ({
    makeHole: 'make hole',
    detachHole: 'detach hole',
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

const LINE: Geometry = {
  type: 'LineString',
  coordinates: [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
};

const POLYGON: Geometry = {
  type: 'Polygon',
  coordinates: [
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
    ],
  ],
};

function show(
  geometry: Geometry,
  lon: number,
  vertex?: number,
  properties: Feature['properties'] = {},
  lat = 0,
) {
  const actions: { type: string; payload?: unknown }[] = [];

  const store = configureStore({
    reducer: {
      trackViewer: dataViewerReducer,
      map: () => ({ zoom: 14 }),
      drawingSettings: () => ({ style: { width: 4 } }),
    },
    middleware: (get) =>
      get({ serializableCheck: false, immutableCheck: false }).concat(
        (): ReturnType<Middleware> => (next) => (action) => {
          actions.push(action as (typeof actions)[number]);

          return next(action);
        },
      ),
  });

  store.dispatch(
    dataViewerAddFeatures({
      features: [{ type: 'Feature', properties, geometry }],
    }),
  );

  act(() =>
    root.render(
      <Provider store={store}>
        <Dropdown show>
          <LoadedFeatureMenuItems
            at={{ lat, lon }}
            feature={
              vertex === undefined
                ? { source: DATA_VIEWER_SOURCE, id: featureId(0) }
                : {
                    source: VERTEX_HANDLES_SOURCE,
                    id: handleId({ kind: 'v', index: 0, part: 0, vertex }),
                  }
            }
            onAct={() => undefined}
          />
        </Dropdown>
      </Provider>,
    ),
  );

  const items = [...host.querySelectorAll('button')];

  return {
    items,
    names: items.map((item) => item.textContent),
    lines: () =>
      store
        .getState()
        .trackViewer.trackGeojson!.features.map((f) =>
          f.geometry.type === 'LineString' ? f.geometry.coordinates : null,
        ),
    deleted: () =>
      actions.find(({ type }) => type === 'DELETE_FEATURE')?.payload,
  };
}

describe('LoadedFeatureMenuItems', () => {
  it('names what it deletes', () => {
    expect(show(LINE, 1, 1).names).toEqual([
      'split',
      'delete point',
      'delete line',
    ]);

    expect(show(LINE, 0, 0).names).toEqual(['delete point', 'delete line']);

    // Three vertices are the least a polygon can have.
    expect(show(POLYGON, 0, 0).names).toEqual(['delete area']);

    const point = show({ type: 'Point', coordinates: [0, 0] }, 0);

    expect(point.names).toEqual(['delete point']);
  });

  it('deletes the vertex, or the whole line', () => {
    const vertex = show(LINE, 1, 1);

    act(() => vertex.items[1]!.click());

    expect(vertex.deleted()).toEqual({
      type: 'vertex',
      id: 0,
      part: 0,
      vertex: 1,
    });

    const whole = show(LINE, 1, 1);

    act(() => whole.items[2]!.click());

    expect(whole.deleted()).toEqual({ type: 'feature', id: 0 });
  });

  it('splits between vertices at the place itself', () => {
    const between = show(LINE, 0.5);

    act(() => between.items[0]!.click());

    expect(between.lines()).toEqual([
      [
        [0, 0],
        [0.5, 0],
      ],
      [
        [0.5, 0],
        [1, 0],
        [2, 0],
      ],
    ]);
  });

  it('splits a recorded track only at its own vertices', () => {
    const recorded = show(LINE, 0.8, undefined, {
      coordinateProperties: {
        times: [
          '2026-01-01T10:00:00Z',
          '2026-01-01T11:00:00Z',
          '2026-01-01T12:00:00Z',
        ],
      },
    });

    act(() => recorded.items[0]!.click());

    expect(recorded.lines()).toEqual([
      [
        [0, 0],
        [1, 0],
      ],
      [
        [1, 0],
        [2, 0],
      ],
    ]);
  });

  it('gives the cut the elevation between its neighbours', () => {
    const climb = show(
      {
        type: 'LineString',
        coordinates: [
          [0, 0, 100],
          [1, 0, 200],
        ],
      },
      0.5,
    );

    act(() => climb.items[0]!.click());

    expect(climb.lines()).toEqual([
      [
        [0, 0, 100],
        [0.5, 0, 150],
      ],
      [
        [0.5, 0, 150],
        [1, 0, 200],
      ],
    ]);
  });

  it('finds the place on a long slanted segment as the map draws it', () => {
    // Half way in Mercator, some 24 px off half way in degrees at this zoom.
    const lat = unproject({
      x: 0,
      y: (project({ lat: 48, lon: 0 }).y + project({ lat: 49, lon: 0 }).y) / 2,
    }).lat;

    const long: Geometry = {
      type: 'LineString',
      coordinates: [
        [18, 48],
        [19, 49],
      ],
    };

    expect(show(long, 18.5, undefined, {}, lat).names).toContain('split');
  });

  it('reaches as far as a wide line is drawn', () => {
    const off = (13 * metersPerPixel(14, 0)) / 111_320;

    const names = (width: string) =>
      show(LINE, 0.5, undefined, { 'stroke-width': width }, off).names;

    expect(names('4')).not.toContain('split');

    expect(names('30')).toContain('split');
  });

  it('offers no split away from the line, as inside an area it draws', () => {
    const ring: Geometry = {
      type: 'LineString',
      coordinates: [
        [0, -1],
        [2, -1],
        [2, 1],
        [0, 1],
        [0, -1],
      ],
    };

    expect(show(ring, 1).names).not.toContain('split');
  });
});
