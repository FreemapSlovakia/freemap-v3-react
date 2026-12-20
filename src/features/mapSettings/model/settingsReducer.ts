import { createReducer } from '@reduxjs/toolkit';
import z from 'zod';
import { MAP_FEATURE_IDS, type MapFeatureId } from '../mapFeatureIds.js';
import { mapFeatureMove } from './actions.js';

export interface MapFeaturesSettingsState {
  /** Every feature, top first, as the panel lists them and the map stacks them. */
  order: MapFeatureId[];
}

export const mapFeaturesSettingsInitialState: MapFeaturesSettingsState = {
  order: [...MAP_FEATURE_IDS],
};

/** A saved order, with the features it doesn't know at their default places. */
export const MapFeatureOrderSchema = z
  .array(z.string())
  .transform((saved): MapFeatureId[] => {
    const order = [...new Set(saved)].filter((id): id is MapFeatureId =>
      (MAP_FEATURE_IDS as readonly string[]).includes(id),
    );

    for (const [i, id] of MAP_FEATURE_IDS.entries()) {
      if (!order.includes(id)) {
        order.splice(i, 0, id);
      }
    }

    return order;
  });

export const mapFeaturesSettingsReducer = createReducer(
  mapFeaturesSettingsInitialState,
  (builder) =>
    builder.addCase(mapFeatureMove, (state, { payload: { id, to } }) => {
      const at = state.order.indexOf(to);

      state.order = state.order.filter((other) => other !== id);

      state.order.splice(at, 0, id);
    }),
);
