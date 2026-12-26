import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import {
  overlayStackSelector,
  presetKindsSelector,
} from '@features/mapLibrary/model/selectors.js';
import { isStackedFeature } from '@features/mapSettings/mapFeatureIds.js';
import { mapPresetToggle, mapRefocus, mapToggleLayer } from '../actions.js';
import { presetIdOf, presetItem } from '../mapPreset.js';
import { layerKindsSelector } from '../selectors.js';

/**
 * Moves an overlay or a preset just turned on from the top to its own place
 * among those on: where the user put it over a feature, else under all such
 * maps, an overlay by its default `zIndex`. The reducer can't read that, the
 * library maps' bodies living in their own slice.
 */
export const overlayPlacementProcessor: Processor<
  typeof mapToggleLayer | typeof mapPresetToggle
> = {
  actionCreator: [mapToggleLayer, mapPresetToggle],
  handle({ action, prevState, getState, dispatch }) {
    const state = getState();

    const { layers } = state.map;

    const item = mapPresetToggle.match(action)
      ? presetItem(action.payload.id)
      : action.payload.type;

    const isBase = (other: string) => {
      const id = presetIdOf(other);

      return (
        (id === undefined
          ? layerKindsSelector(state).get(other)
          : presetKindsSelector(state)[id]) === 'base'
      );
    };

    if (
      prevState.map.layers.includes(item) ||
      !layers.includes(item) ||
      isBase(item) ||
      isStackedFeature(item)
    ) {
      return;
    }

    const { order } = state.mapFeaturesSettings;

    // Top first, the new one slotted in by its z-index among the others; a
    // preset, or an overlay whose body is still loading, isn't there.
    const stack = overlayStackSelector({
      ...state,
      map: { ...state.map, layers: prevState.map.layers },
    });

    const above = new Set(
      order.includes(item)
        ? order.slice(0, order.indexOf(item))
        : [...stack.slice(0, Math.max(0, stack.indexOf(item))), ...order],
    );

    // Bottom first, so the lowest of those above it; it goes right under. The
    // base may have kept a place from when it was an overlay.
    const under = layers.find(
      (other) => above.has(other) && !isStackedFeature(other) && !isBase(other),
    );

    if (under === undefined) {
      return;
    }

    const rest = layers.filter((other) => other !== item);

    dispatch(
      mapRefocus({ layers: rest.toSpliced(rest.indexOf(under), 0, item) }),
    );
  },
};
