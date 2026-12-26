import type { RootState } from '@app/store/store.js';
import { expect, it, vi } from 'vitest';
import { mapRefocus, mapStackForget } from '../actions.js';
import type { MapPreset } from '../mapPreset.js';
import { linkPresetPlacesProcessor } from './linkPresetPlacesProcessor.js';

const preset = (id: string, type: string, opacity?: number): MapPreset => ({
  id,
  name: 'P',
  layers: [{ type, setup: {} }],
  opacity,
});

function forgotten(before: MapPreset[], after: MapPreset[]) {
  const stateWith = (linkPresets: MapPreset[]) =>
    ({
      map: { linkPresets },
      mapFeaturesSettings: { order: ['@~1', '@mine', 'route', 'I'] },
    }) as unknown as RootState;

  const dispatch = vi.fn();

  linkPresetPlacesProcessor.handle?.({
    action: mapRefocus({ linkPresets: after }),
    prevState: stateWith(before),
    getState: () => stateWith(after),
    dispatch,
    toastError: vi.fn(),
  });

  return dispatch.mock.calls[0]?.[0];
}

it('keeps the place of a preset only set up differently', () => {
  expect(
    forgotten([preset('~1', 'a')], [preset('~1', 'a', 0.5)]),
  ).toBeUndefined();
});

it('forgets the place of one another takes the id of, or that is gone', () => {
  const forget = mapStackForget(['@~1']);

  expect(forgotten([preset('~1', 'a')], [preset('~1', 'b')])).toEqual(forget);

  expect(forgotten([preset('~1', 'a')], [])).toEqual(forget);
});
