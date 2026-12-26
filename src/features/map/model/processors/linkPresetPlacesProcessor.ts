import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import { mapsLoaded } from '@features/myMaps/model/actions.js';
import { mapRefocus, mapStackForget } from '../actions.js';
import {
  isLinkPreset,
  type MapPreset,
  presetIdOf,
  presetItem,
} from '../mapPreset.js';

// What tells one preset from another whose id it reuses; its opacity and the
// setups change by Back or by editing.
const identity = ({ name, layers }: MapPreset) =>
  JSON.stringify([name, layers.map(({ type }) => type).toSorted()]);

/**
 * Another link or saved map reuses the ids of the last one's presets, which
 * mustn't take over the places the user gave those among the features.
 */
export const linkPresetPlacesProcessor: Processor<
  typeof mapRefocus | typeof mapsLoaded
> = {
  actionCreator: [mapRefocus, mapsLoaded],
  handle({ prevState, getState, dispatch }) {
    const { map, mapFeaturesSettings } = getState();

    const before = prevState.map.linkPresets;

    if (map.linkPresets === before) {
      return;
    }

    const kept = new Set(
      map.linkPresets
        .filter((preset) => {
          const old = before.find(({ id }) => id === preset.id);

          return old && identity(old) === identity(preset);
        })
        .map(({ id }) => presetItem(id)),
    );

    const gone = mapFeaturesSettings.order.filter((item) => {
      const id = presetIdOf(item);

      return id !== undefined && isLinkPreset(id) && !kept.has(item);
    });

    if (gone.length) {
      dispatch(mapStackForget(gone));
    }
  },
};
