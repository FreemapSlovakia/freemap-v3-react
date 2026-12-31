import { deleteFeature } from '@app/store/actions.js';
import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { Dropdown } from 'react-bootstrap';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, expect, it, vi } from 'vitest';
import { ROUTE_LINES_SOURCE, ROUTE_POINTS_SOURCE } from '../mapSources.js';
import {
  type RoutePoint,
  routeKey,
  routePlannerSetActiveAlternativeIndex,
} from '../model/actions.js';
import { routePlannerInitialState } from '../model/reducer.js';
import { RouteFeatureMenuItems } from './RouteFeatureMenuItems.js';

type Props = { submenu: string; transport?: string };

vi.mock('../translations/useRoutePlannerMessages.js', () => ({
  useRoutePlannerMessages: () => undefined,
}));

vi.mock('../hooks/useRouteToDrawing.js', () => ({
  useRouteToDrawing: () => () => Promise.resolve(),
}));

vi.mock('./ShapingMenuItem.js', () => ({ ShapingMenuItem: () => null }));

vi.mock('./ChangeTransportItem.js', () => ({
  ChangeTransportItem: ({ submenu, transport = 'mixed' }: Props) => (
    <i>{`${submenu}: ${transport}`}</i>
  ),
}));

vi.mock('@shared/trackMatomo.js', () => ({ trackMatomo: () => undefined }));

afterEach(() => vi.unstubAllGlobals());

/** The items on this map feature, and the actions of picking the first one. */
function open(
  source: string,
  id: string,
  alternatives: object[] = [{}, {}],
  points: object[] = [{}, {}],
  stale = false,
) {
  const route = {
    ...routePlannerInitialState,
    points: points.map(
      (point, i): RoutePoint => ({ lat: i, lon: i, ...point }),
    ),
    mode: 'route' as const,
    transportType: 'hiking' as const,
  };

  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

  const types: string[] = [];

  const store = configureStore({
    reducer: (
      state = {
        routePlanner: {
          ...route,
          activeAlternativeIndex: 0,
          alternatives,
          resultKey: stale ? 'other' : routeKey(route),
        },
        elevationChart: { target: null },
      },
      action: { type: string },
    ) => {
      types.push(action.type);

      return state;
    },
  });

  const host = document.body.appendChild(document.createElement('div'));

  const root = createRoot(host);

  act(() =>
    root.render(
      <Provider store={store}>
        <Dropdown show>
          <RouteFeatureMenuItems
            feature={{ source, id }}
            onAct={() => undefined}
          />
        </Dropdown>
      </Provider>,
    ),
  );

  const items = host.querySelectorAll('button');

  const transports = [...host.querySelectorAll('i')].map(
    (item) => item.textContent,
  );

  act(() => items[0]!.click());

  act(() => root.unmount());

  host.remove();

  return { types, count: items.length, transports };
}

it('activates only another alternative, or its elevation line is dropped', () => {
  const { type } = routePlannerSetActiveAlternativeIndex;

  expect(open(ROUTE_LINES_SOURCE, '0/0').types).not.toContain(type);

  expect(open(ROUTE_LINES_SOURCE, '1/0').types).toContain(type);
});

it('offers on a point only what acts on the point', () => {
  const onPoint = open(ROUTE_POINTS_SOURCE, '1');

  expect(onPoint.count).toBe(1);

  expect(onPoint.transports).toEqual([]);

  expect(onPoint.types).toContain(deleteFeature.type);
});

it('offers the transport of the segment too, where there are more', () => {
  const on = (id: string, points: object[]) =>
    open(ROUTE_LINES_SOURCE, id, [{}], points).transports;

  expect(on('0/0', [{}, {}])).toEqual(['routeTransport: hiking']);

  const mixed = [{ transport: 'bike' }, {}, {}];

  expect(on('0/0', mixed)).toEqual([
    'segmentTransport: bike',
    'routeTransport: mixed',
  ]);

  // Drawn for other points, its legs may be others.
  expect(open(ROUTE_LINES_SOURCE, '0/0', [{}], mixed, true).transports).toEqual(
    ['routeTransport: mixed'],
  );

  // The legs around a shaping point are one segment.
  expect(on('0/1', [{}, { shaping: true }, {}])).toEqual([
    'routeTransport: hiking',
  ]);
});
