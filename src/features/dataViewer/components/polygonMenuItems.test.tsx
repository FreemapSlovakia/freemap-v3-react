import { configureStore } from '@reduxjs/toolkit';
import type { LatLon } from '@shared/types/common.js';
import type { Feature, Position } from 'geojson';
import { act } from 'react';
import { Dropdown } from 'react-bootstrap';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dataViewerAddFeatures } from '../model/actions.js';
import { DATA_VIEWER_SOURCE, featureId } from '../model/dataViewerFeatures.js';
import { dataViewerReducer } from '../model/reducer.js';
import { LoadedFeatureMenuItems } from './LoadedFeatureMenuItems.js';

vi.mock('../translations/useDataViewerMessages.js', () => ({
  useDataViewerMessages: () => ({
    drawMenu: {
      cutHole: 'cut hole',
      detach: 'detach',
    },
    breakApart: 'break apart',
    vertex: { menuItem: 'point data' },
    duplicate: 'duplicate',
    move: { action: 'move' },
  }),
}));

vi.mock('@features/drawing/translations/useDrawingMessages.js', () => ({
  useDrawingMessages: () => ({
    makeHole: 'make hole',
    modify: 'properties',
    continue: 'continue',
  }),
}));

vi.mock('@features/l10n/l10nInjector.js', async (original) => ({
  ...(await original<object>()),
  useMessages: () => ({ general: { delete: 'delete' } }),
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

const square = (from: number, to: number): Position[] => [
  [from, from],
  [to, from],
  [to, to],
  [from, to],
  [from, from],
];

const polygon = (...coordinates: Position[][]): Feature => ({
  type: 'Feature',
  properties: {},
  geometry: { type: 'Polygon', coordinates },
});

const OUTER = square(0, 10);

const INNER = square(2, 4);

function show(
  features: Feature[],
  id: string,
  lon = 6,
  /** Where the click was, the menu being snapped to the outline. */
  clicked?: LatLon,
) {
  const store = configureStore({
    reducer: {
      trackViewer: dataViewerReducer,
      map: () => ({ zoom: 14 }),
      elevationChart: () => ({ target: null }),
      trackViewerSettings: () => ({ style: { width: 4 } }),
    },
    middleware: (get) =>
      get({ serializableCheck: false, immutableCheck: false }),
  });

  store.dispatch(dataViewerAddFeatures({ features }));

  act(() =>
    root.render(
      <Provider store={store}>
        <Dropdown show>
          <LoadedFeatureMenuItems
            at={{ lat: 6, lon }}
            feature={{
              source: DATA_VIEWER_SOURCE,
              id,
              ...(clicked && { clicked, onLine: true }),
            }}
            onAct={() => undefined}
          />
        </Dropdown>
      </Provider>,
    ),
  );

  const items = [...host.querySelectorAll('button')];

  return {
    names: items.map((item) => item.textContent),
    click: (name: string) =>
      act(() => items.find((item) => item.textContent === name)!.click()),
    state: () => store.getState().trackViewer,
    rings: () =>
      store
        .getState()
        .trackViewer.trackGeojson!.features.map((f) =>
          f.geometry.type === 'Polygon' ? f.geometry.coordinates : null,
        ),
  };
}

describe('polygon menu items', () => {
  it('starts a hole at the place, on the polygon’s own world copy', () => {
    const menu = show([polygon(OUTER)], featureId(0), 366);

    expect(menu.names).toEqual([
      'properties',
      'duplicate',
      'move',
      'cut hole',
      'delete',
    ]);

    menu.click('cut hole');

    expect(menu.state().drawing).toEqual({ index: 0, part: 1 });

    expect(menu.rings()[0]?.[1]?.[0]).toEqual([6, 6]);
  });

  it('starts a hole off the outline, and only inside', () => {
    const at = (lon: number, rings = [OUTER]) =>
      show([polygon(...rings)], featureId(0), 10, { lat: 6, lon });

    const inside = at(9.9);

    inside.click('cut hole');

    expect(inside.rings()[0]?.[1]?.[0]).toEqual([9.9, 6]);

    expect(at(10.1).names).not.toContain('cut hole');

    // In a hole already.
    expect(at(6, [OUTER, square(5, 7)]).names).not.toContain('cut hole');
  });

  it('makes an enclosed polygon a hole of the enclosing one', () => {
    const features = [polygon(OUTER), polygon(INNER)];

    expect(show(features, featureId(0)).names).not.toContain('make hole');

    const menu = show(features, featureId(1));

    menu.click('make hole');

    expect(menu.rings()).toEqual([[OUTER, INNER]]);
  });

  it('breaks a polygon with holes apart', () => {
    const menu = show([polygon(OUTER, INNER)], featureId(0));

    expect(menu.names).toEqual([
      'properties',
      'duplicate',
      'move',
      'cut hole',
      'break apart',
      'delete',
    ]);

    menu.click('break apart');

    expect(menu.rings()).toEqual([[OUTER], [INNER]]);
  });

  it('on a hole acts on the hole alone', () => {
    const menu = show([polygon(OUTER, INNER)], featureId(0, 1));

    expect(menu.names).toEqual(['detach', 'delete']);

    menu.click('detach');

    expect(menu.rings()).toEqual([[OUTER], [INNER]]);
  });
});
