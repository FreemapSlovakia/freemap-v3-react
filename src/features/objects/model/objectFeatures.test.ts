import { describe, expect, it } from 'vitest';
import type { ObjectsResult } from './actions.js';
import { objectFeatures } from './objectFeatures.js';

const peak: ObjectsResult = {
  id: { type: 'osm', elementType: 'node', id: 1 },
  coords: { lat: 48.9, lon: 19.6 },
  tags: { natural: 'peak', name: 'Chopok', ele: '2024' },
};

const spring: ObjectsResult = {
  id: { type: 'osm', elementType: 'node', id: 2 },
  coords: { lat: 48.8, lon: 19.5 },
  tags: { natural: 'spring', access: 'private' },
};

const options = {
  osmMapping: {
    osmTagToNameMapping: { natural: { peak: 'Peak', spring: 'Spring' } },
    colorNames: {},
  },
  language: 'en',
  markerType: 'pin' as const,
  color: '#ff0000',
  selectedId: null,
  labelVisibility: 'hover' as const,
  labelsZoomedIn: false,
  formatEle: (ele: number) => `${ele} m`,
};

describe('objectFeatures', () => {
  it('places each object with its id, image and label', () => {
    const [feature] = objectFeatures([peak], options).features;

    expect(feature?.geometry).toEqual({
      type: 'Point',
      coordinates: [19.6, 48.9],
    });

    expect(feature?.properties).toMatchObject({
      id: 'osm:node:1',
      shape: 'pin',
      labelMode: 'hover',
      labelName: 'Chopok',
      labelText: ' Peak\n2024 m',
    });

    expect(feature?.properties.icon).toMatch(/^fm-marker:/);
  });

  it('rings the selected one and shows its label', () => {
    const fc = objectFeatures([peak, spring], {
      ...options,
      labelVisibility: 'hover-selected',
      selectedId: spring.id,
    });

    const [first, second] = fc.features;

    expect(first?.properties.icon).not.toBe(second?.properties.icon);

    expect(second?.properties.icon).toContain('"halo"');

    expect(second?.properties.labelMode).toBe('permanent');

    expect(second?.properties.labelText).toBe('Spring');
  });

  it('pales a private one and leaves out a label nobody shows', () => {
    const [feature] = objectFeatures([spring], {
      ...options,
      labelVisibility: 'selected',
    }).features;

    expect(feature?.properties.icon).toContain('"poiOpacity":0.33');

    expect(feature?.properties).not.toHaveProperty('labelMode');
  });

  it('ranks a named label first, then the more specific kind', () => {
    const plain: ObjectsResult = { ...spring, tags: { natural: 'spring' } };

    const drinking: ObjectsResult = {
      ...spring,
      id: { type: 'osm', elementType: 'node', id: 3 },
      tags: { natural: 'spring', drinking_water: 'yes' },
    };

    const named: ObjectsResult = {
      ...plain,
      id: { type: 'osm', elementType: 'node', id: 4 },
      tags: { natural: 'spring', name: 'Studnička' },
    };

    const [p, d, n] = objectFeatures([plain, drinking, named], {
      ...options,
      osmMapping: {
        osmTagToNameMapping: {
          natural: {
            spring: {
              '*': 'Spring',
              drinking_water: { yes: 'Drinking water spring' },
            },
          },
        },
        colorNames: {},
      },
    }).features.map((f) => f.properties.labelPriority ?? 0);

    expect(d).toBeGreaterThan(p!);

    expect(n).toBeGreaterThan(d!);
  });

  it('gives a round marker its own shape', () => {
    const [feature] = objectFeatures([peak], {
      ...options,
      markerType: 'ring',
    }).features;

    expect(feature?.properties.shape).toBe('round');
  });
});
