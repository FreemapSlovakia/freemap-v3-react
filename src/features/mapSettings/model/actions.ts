import { createAction } from '@reduxjs/toolkit';
import type { MapFeatureId } from '../mapFeatureIds.js';

/** Opens the Map layers panel, or closes it, as its toolbar button does. */
export const mapLayersPanelToggle = createAction('MAP_LAYERS_PANEL_TOGGLE');

/** Puts a feature's row, and so what it draws, in the place of another's. */
export const mapFeatureMove = createAction<{
  id: MapFeatureId;
  to: MapFeatureId;
}>('MAP_FEATURE_MOVE');
