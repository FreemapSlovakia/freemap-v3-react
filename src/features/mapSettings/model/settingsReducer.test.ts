import { describe, expect, it } from 'vitest';
import { MAP_FEATURE_IDS } from '../mapFeatureIds.js';
import { mapFeatureMove } from './actions.js';
import {
  MapFeatureOrderSchema,
  mapFeaturesSettingsInitialState,
  mapFeaturesSettingsReducer,
} from './settingsReducer.js';

describe('mapFeatureMove', () => {
  it('puts a feature in the place of another, either way', () => {
    const up = mapFeaturesSettingsReducer(
      mapFeaturesSettingsInitialState,
      mapFeatureMove({ id: 'route', to: 'tracking' }),
    );

    expect(up.order).toEqual([
      'search',
      'objects',
      'gps-recorder',
      'route',
      'tracking',
      'data',
      'changesets',
    ]);

    expect(
      mapFeaturesSettingsReducer(
        up,
        mapFeatureMove({ id: 'route', to: 'data' }),
      ).order,
    ).toEqual(MAP_FEATURE_IDS);
  });
});

describe('MapFeatureOrderSchema', () => {
  it('keeps the saved order, adding what it lacks and dropping the unknown', () => {
    const order = MapFeatureOrderSchema.parse([
      'route',
      'gone',
      'data',
      'route',
      'search',
    ]);

    expect(
      order.filter((id) => ['route', 'data', 'search'].includes(id)),
    ).toEqual(['route', 'data', 'search']);

    expect(order.toSorted()).toEqual(MAP_FEATURE_IDS.toSorted());
  });
});
