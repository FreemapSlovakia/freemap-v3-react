import { routePlannerReducer } from '@features/routePlanner/model/reducer.js';
import { configureStore } from '@reduxjs/toolkit';
import { transportTypeDefs } from '@shared/transportTypeDefs.js';
import { act } from 'react';
import { Dropdown } from 'react-bootstrap';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type RoutingMode,
  routePlannerSetFinish,
  routePlannerSetMode,
  routePlannerSetStart,
} from '../model/actions.js';
import { RoutePlanMenuItems } from './RoutePlanMenuItems.js';
import { RouteTransportSubmenu } from './RouteTransportSubmenu.js';

vi.mock('../translations/useRoutePlannerMessages.js', () => ({
  useRoutePlannerMessages: () => ({
    transportType: { car: 'car' },
    menu: {
      addPoint: 'add',
      addPointBy: 'add by',
      straightLine: 'straight',
      end: 'end',
      setStart: 'start',
      deletePoint: 'delete',
    },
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

function show(
  premium: boolean,
  point?: number,
  mode: RoutingMode = 'route',
  Items:
    | typeof RoutePlanMenuItems
    | typeof RouteTransportSubmenu = RoutePlanMenuItems,
) {
  const user = premium
    ? { premiumExpiration: new Date(Date.now() + 1e9) }
    : null;

  const store = configureStore({
    reducer: { routePlanner: routePlannerReducer, auth: () => ({ user }) },
    middleware: (get) =>
      get({ serializableCheck: false, immutableCheck: false }),
  });

  store.dispatch(routePlannerSetStart({ lat: 1, lon: 1 }));

  store.dispatch(routePlannerSetFinish({ lat: 2, lon: 2 }));

  store.dispatch(routePlannerSetMode(mode));

  act(() =>
    root.render(
      <Provider store={store}>
        <Dropdown.Menu show>
          <Items
            at={{ lat: 3, lon: 3 }}
            point={point}
            onAct={() => undefined}
          />
        </Dropdown.Menu>
      </Provider>,
    ),
  );

  const items = [...host.querySelectorAll('button')];

  return { store, items, labels: items.map((item) => item.textContent) };
}

describe('RoutePlanMenuItems', () => {
  it('offers a straight line and the transport with premium only', () => {
    expect(show(false).labels).toEqual(['add', 'end']);

    expect(show(true).labels).toEqual(['add', 'straight⇧', 'add by', 'end']);
  });

  it('adds a straight leg to the very place of a point', () => {
    const { store, items } = show(true, 0);

    act(() => items[1]!.click());

    expect(store.getState().routePlanner.points).toMatchObject([
      { lat: 1, lon: 1 },
      { lat: 2, lon: 2, transport: 'manual' },
      { lat: 1, lon: 1 },
    ]);
  });

  it('offers only to move the start where there is nothing else', () => {
    expect(show(true, undefined, 'isochrone').labels).toEqual(['start']);
  });

  it('adds a point by the transport picked, leaving the legs before', () => {
    const { store, items } = show(true, 0, 'route', RouteTransportSubmenu);

    act(() => items.find((item) => item.title === 'car')!.click());

    const { points, transportType } = store.getState().routePlanner;

    expect(transportTypeDefs[transportType].msgKey).toBe('car');

    expect(points).toMatchObject([
      { lat: 1, lon: 1, transport: 'hiking' },
      { lat: 2, lon: 2 },
      { lat: 1, lon: 1 },
    ]);

    expect(points[1]?.transport).toBeUndefined();
  });

  it('ends the route at a point, and at the finish without another', () => {
    const over = show(true, 0);

    act(() => over.items.find((i) => i.textContent === 'end')!.click());

    expect(over.store.getState().routePlanner.points).toHaveLength(3);

    expect(over.store.getState().routePlanner.pickMode).toBeNull();

    const finish = show(true, 1);

    act(() => finish.items[0]!.click());

    expect(finish.store.getState().routePlanner.points).toHaveLength(2);

    expect(finish.store.getState().routePlanner.pickMode).toBeNull();

    expect(
      [...host.querySelectorAll('button')].map((i) => i.textContent),
    ).toEqual(['delete']);
  });

  it('offers no leg from the finish to itself', () => {
    expect(show(true, 1).labels).toEqual(['end', 'delete']);
  });
});
