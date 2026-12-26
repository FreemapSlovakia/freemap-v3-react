import {
  mapFeatureSetOpacity,
  mapNamedMapCreate,
  mapPresetSave,
  mapReplaceLayer,
  mapStackForget,
  mapStackReorder,
} from '@features/map/model/actions.js';
import { presetItem } from '@features/map/model/mapPreset.js';
import { createReducer } from '@reduxjs/toolkit';
import z from 'zod';
import { MIN_FEATURE_OPACITY } from '../featureOpacity.js';
import {
  isStackedFeature,
  STACKED_FEATURE_IDS,
  type StackedFeatureId,
} from '../mapFeatureIds.js';

export interface MapFeaturesSettingsState {
  /**
   * Every feature, top first, and among them the overlays (by their items in
   * `map.layers`) put over any; see `mergeFeatures`. One turned off stays, to
   * come back to its place.
   */
  order: string[];
  /** Below 1, by feature; the photos' is their map's setup. */
  opacity: Partial<Record<Exclude<StackedFeatureId, 'I'>, number>>;
}

export const mapFeaturesSettingsInitialState: MapFeaturesSettingsState = {
  order: [...STACKED_FEATURE_IDS],
  opacity: {},
};

export const FeatureOpacitiesSchema = z.partialRecord(
  z.enum(STACKED_FEATURE_IDS).exclude(['I']),
  z.number().min(MIN_FEATURE_OPACITY).max(1),
);

/** A saved order, with the features it lacks at their default places. */
export const MapFeatureOrderSchema = z
  .array(z.string())
  .transform((saved): string[] => {
    const order = [...new Set(saved)];

    for (const [i, id] of STACKED_FEATURE_IDS.entries()) {
      if (!order.includes(id)) {
        order.splice(i, 0, id);
      }
    }

    return order;
  });

/** An item of `map.layers` is another now, at its place unless it has its own. */
function rename(state: MapFeaturesSettingsState, from: string, to: string) {
  if (from !== to) {
    state.order = state.order.includes(to)
      ? state.order.filter((item) => item !== from)
      : state.order.map((item) => (item === from ? to : item));
  }
}

export const mapFeaturesSettingsReducer = createReducer(
  mapFeaturesSettingsInitialState,
  (builder) =>
    builder
      .addCase(mapStackReorder, (state, { payload: stack }) => {
        // The maps under every feature are where they are by default.
        const order = stack.slice(0, stack.findLastIndex(isStackedFeature) + 1);

        // Each turned off one back over what it was over.
        for (const [i, item] of [...state.order.entries()].reverse()) {
          if (!stack.includes(item)) {
            const next = state.order
              .slice(i + 1)
              .find((other) => order.includes(other));

            if (next !== undefined) {
              order.splice(order.indexOf(next), 0, item);
            }
          }
        }

        state.order = order;
      })
      .addCase(mapReplaceLayer, (state, { payload: { from, to } }) => {
        rename(state, from, to);
      })
      .addCase(mapNamedMapCreate, (state, { payload: { def, from } }) => {
        if (from.preset === undefined) {
          rename(state, from.type, def.type);
        }
      })
      .addCase(
        mapPresetSave,
        (state, { payload: { preset, replacing, onMap } }) => {
          const item = presetItem(preset.id);

          if (replacing !== undefined) {
            rename(state, presetItem(replacing), item);
          } else if (onMap && !state.order.includes(item)) {
            // Over what all the maps it stands for were over.
            const places = preset.layers.map(({ type }) =>
              state.order.indexOf(type),
            );

            if (places.length && !places.includes(-1)) {
              state.order.splice(Math.max(...places), 0, item);
            }
          }
        },
      )
      .addCase(mapStackForget, (state, { payload: items }) => {
        state.order = state.order.filter((item) => !items.includes(item));
      })
      .addCase(mapFeatureSetOpacity, (state, { payload: { id, opacity } }) => {
        if (opacity < 1) {
          state.opacity[id] = opacity;
        } else {
          delete state.opacity[id];
        }
      }),
);
