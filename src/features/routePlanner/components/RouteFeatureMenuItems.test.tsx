import { deleteFeature } from '@app/store/actions.js';
import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { Dropdown } from 'react-bootstrap';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, expect, it, vi } from 'vitest';
import { ROUTE_LINES_SOURCE, ROUTE_POINTS_SOURCE } from '../mapSources.js';
import { routePlannerSetActiveAlternativeIndex } from '../model/actions.js';
import { RouteFeatureMenuItems } from './RouteFeatureMenuItems.js';

vi.mock('../translations/useRoutePlannerMessages.js', () => ({
  useRoutePlannerMessages: () => undefined,
}));

vi.mock('../hooks/useRouteToDrawing.js', () => ({
  useRouteToDrawing: () => () => Promise.resolve(),
}));

vi.mock('./ShapingMenuItem.js', () => ({ ShapingMenuItem: () => null }));

vi.mock('@shared/trackMatomo.js', () => ({ trackMatomo: () => undefined }));

afterEach(() => vi.unstubAllGlobals());

/** The items on this map feature, and the actions of picking the first one. */
function open(source: string, id: string, alternatives: object[] = [{}, {}]) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

  const types: string[] = [];

  const store = configureStore({
    reducer: (
      state = {
        routePlanner: { activeAlternativeIndex: 0, alternatives },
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

  act(() => items[0]!.click());

  act(() => root.unmount());

  host.remove();

  return { types, count: items.length };
}

it('activates only another alternative, or its elevation line is dropped', () => {
  const { type } = routePlannerSetActiveAlternativeIndex;

  expect(open(ROUTE_LINES_SOURCE, '0/0').types).not.toContain(type);

  expect(open(ROUTE_LINES_SOURCE, '1/0').types).toContain(type);
});

it('offers what acts on the route on its point too, where there is one', () => {
  expect(open(ROUTE_LINES_SOURCE, '0/0').count).toBe(3);

  const onPoint = open(ROUTE_POINTS_SOURCE, '1');

  expect(onPoint.count).toBe(4);

  expect(onPoint.types).toContain(deleteFeature.type);

  expect(open(ROUTE_POINTS_SOURCE, '0', []).count).toBe(1);
});
