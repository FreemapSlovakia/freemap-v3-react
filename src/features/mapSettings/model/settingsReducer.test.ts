import {
  mapPresetSave,
  mapReplaceLayer,
  mapStackReorder,
} from '@features/map/model/actions.js';
import { describe, expect, it } from 'vitest';
import { STACKED_FEATURE_IDS } from '../mapFeatureIds.js';
import {
  MapFeatureOrderSchema,
  mapFeaturesSettingsInitialState,
  mapFeaturesSettingsReducer,
} from './settingsReducer.js';

describe('mapStackReorder', () => {
  it('keeps the maps over a feature, not those under every one', () => {
    expect(
      mapFeaturesSettingsReducer(
        { ...mapFeaturesSettingsInitialState, order: ['data', 'route', 'I'] },
        mapStackReorder(['data', 't', 'route', 'I', 'h']),
      ).order,
    ).toEqual(['data', 't', 'route', 'I']);
  });

  it('keeps a map turned off over what it was over', () => {
    expect(
      mapFeaturesSettingsReducer(
        {
          ...mapFeaturesSettingsInitialState,
          order: ['data', 'off', 't', 'route', 'I'],
        },
        mapStackReorder(['route', 'data', 'I', 't']),
      ).order,
    ).toEqual(['off', 'route', 'data', 'I']);
  });
});

describe('the maps put over a feature', () => {
  it('hands the place on to the map replacing one', () => {
    expect(
      mapFeaturesSettingsReducer(
        { ...mapFeaturesSettingsInitialState, order: ['t', 'route', 'I'] },
        mapReplaceLayer({ from: 't', to: 'u' }),
      ).order,
    ).toEqual(['u', 'route', 'I']);
  });

  it('leaves the map replacing one at a place of its own', () => {
    expect(
      mapFeaturesSettingsReducer(
        { ...mapFeaturesSettingsInitialState, order: ['u', 'route', 't', 'I'] },
        mapReplaceLayer({ from: 't', to: 'u' }),
      ).order,
    ).toEqual(['u', 'route', 'I']);
  });

  it('puts a preset of the maps on the map over what all of them were over', () => {
    const save = (types: string[]) =>
      mapFeaturesSettingsReducer(
        {
          ...mapFeaturesSettingsInitialState,
          order: ['t', 'data', 'u', 'route', 'I'],
        },
        mapPresetSave({
          preset: {
            id: 'p',
            name: 'P',
            layers: types.map((type) => ({ type, setup: {} })),
          },
          settings: {},
          onMap: true,
        }),
      ).order;

    expect(save(['u', 't'])).toEqual(['t', 'data', '@p', 'u', 'route', 'I']);

    expect(save(['t', 'under'])).not.toContain('@p');
  });
});

describe('MapFeatureOrderSchema', () => {
  it('keeps the saved order, adding the features it lacks', () => {
    const order = MapFeatureOrderSchema.parse([
      'route',
      't',
      'data',
      'route',
      'search',
    ]);

    expect(
      order.filter((id) => ['route', 't', 'data', 'search'].includes(id)),
    ).toEqual(['route', 't', 'data', 'search']);

    expect(order.toSorted()).toEqual([...STACKED_FEATURE_IDS, 't'].toSorted());
  });

  it('puts the feature layers around an order of the tools’ features alone', () => {
    const saved = [
      'route',
      'gps-recorder',
      'search',
      'objects',
      'tracking',
      'data',
      'changesets',
    ];

    expect(MapFeatureOrderSchema.parse(saved)).toEqual([
      'n',
      'w',
      ...saved,
      'A',
      'I',
    ]);
  });
});
