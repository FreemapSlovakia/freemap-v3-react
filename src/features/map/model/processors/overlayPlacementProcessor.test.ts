import type { RootState } from '@app/store/store.js';
import { mapLibraryInitialState } from '@features/mapLibrary/model/reducer.js';
import { expect, it, vi } from 'vitest';
import { mapPresetToggle, mapRefocus, mapToggleLayer } from '../actions.js';
import { mapInitialState } from '../reducer.js';
import { overlayPlacementProcessor } from './overlayPlacementProcessor.js';

const custom = (type: string, zIndex: number) => ({
  type,
  name: type,
  layer: 'overlay' as const,
  technology: 'tile' as const,
  url: 'https://example.org/{z}/{x}/{y}',
  zIndex,
});

function placed(
  before: string[],
  action: ReturnType<typeof mapToggleLayer | typeof mapPresetToggle>,
  item: string,
  order: string[],
) {
  const withLayers = (layers: string[]) =>
    ({
      mapLibrary: mapLibraryInitialState,
      mapFeaturesSettings: { order },
      map: {
        ...mapInitialState,
        layers,
        customLayers: [custom(':a', 5), custom(':b', 2), custom(':c', 3)],
        presets: [{ id: 'p', name: 'P', layers: [{ type: ':a', setup: {} }] }],
      },
    }) as unknown as RootState;

  const dispatch = vi.fn();

  overlayPlacementProcessor.handle?.({
    action,
    prevState: withLayers(before),
    getState: () => withLayers([...before, item]),
    dispatch,
    toastError: vi.fn(),
  });

  return dispatch.mock.calls[0]?.[0];
}

const toggle = (type: string) => mapToggleLayer({ type });

it('puts an overlay by its default z-index', () => {
  expect(placed(['X', ':b', ':a'], toggle(':c'), ':c', ['route', 'I'])).toEqual(
    mapRefocus({ layers: ['X', ':b', ':c', ':a'] }),
  );
});

it('puts an overlay under those the user put over a feature', () => {
  expect(placed(['X', ':b'], toggle(':a'), ':a', [':b', 'route', 'I'])).toEqual(
    mapRefocus({ layers: ['X', ':a', ':b'] }),
  );
});

it('puts one back where it was over a feature', () => {
  expect(
    placed(['X', ':a', ':b'], toggle(':c'), ':c', [':b', 'route', ':c', 'I']),
  ).toEqual(mapRefocus({ layers: ['X', ':a', ':c', ':b'] }));
});

it('puts a preset over the other maps, but under those over a feature', () => {
  expect(
    placed(['X', ':a', ':b'], mapPresetToggle({ id: 'p' }), '@p', [
      ':b',
      'route',
      'I',
    ]),
  ).toEqual(mapRefocus({ layers: ['X', ':a', '@p', ':b'] }));
});

it('ignores a place the base map has from when it was an overlay', () => {
  expect(
    placed(['X', ':b'], toggle(':a'), ':a', ['X', 'route', 'I']),
  ).toBeUndefined();
});
