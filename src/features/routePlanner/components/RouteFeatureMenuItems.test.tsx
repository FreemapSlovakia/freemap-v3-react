import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { Dropdown } from 'react-bootstrap';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, expect, it, vi } from 'vitest';
import { ROUTE_LINES_SOURCE } from '../mapSources.js';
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

/** The actions of opening the elevation profile on this alternative. */
function openProfile(alternative: number) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);

  const types: string[] = [];

  const store = configureStore({
    reducer: (
      state = {
        routePlanner: { activeAlternativeIndex: 0, alternatives: [{}, {}] },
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
            feature={{ source: ROUTE_LINES_SOURCE, id: `${alternative}/0` }}
            onAct={() => undefined}
          />
        </Dropdown>
      </Provider>,
    ),
  );

  act(() => host.querySelector('button')!.click());

  act(() => root.unmount());

  host.remove();

  return types;
}

it('activates only another alternative, or its elevation line is dropped', () => {
  const { type } = routePlannerSetActiveAlternativeIndex;

  expect(openProfile(0)).not.toContain(type);

  expect(openProfile(1)).toContain(type);
});
