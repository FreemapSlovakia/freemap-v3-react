import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import type { SearchResult } from './actions.js';
import { searchFeatures } from './searchFeatures.js';

const options = {
  osmMapping: {
    osmTagToNameMapping: {
      highway: { path: 'Path' },
      natural: { peak: 'Peak' },
    },
    colorNames: {},
  },
  language: 'en',
  markerType: 'pin' as const,
  color: '#3388ff',
  placeIcon: createElement('svg'),
  sourceName: () => 'Place',
};

const path: SearchResult = {
  source: 'nominatim-forward',
  id: { type: 'osm', elementType: 'way', id: 7 },
  geojson: {
    type: 'Feature',
    properties: { highway: 'path', name: 'Hrebeňovka' },
    geometry: {
      type: 'LineString',
      coordinates: [
        [19, 48],
        [19, 49],
      ],
    },
  },
};

const peak: SearchResult = {
  source: 'nominatim-forward',
  id: { type: 'osm', elementType: 'node', id: 1 },
  geojson: {
    type: 'Feature',
    properties: { natural: 'peak' },
    geometry: { type: 'Point', coordinates: [19.6, 48.9] },
  },
};

describe('searchFeatures', () => {
  it('draws a line with its label at its middle, under one id', () => {
    const features = searchFeatures(
      [{ result: path, selected: true, active: true, labelMode: 'permanent' }],
      options,
    ).features;

    expect(features.map((f) => f.geometry.type)).toEqual([
      'LineString',
      'Point',
    ]);

    expect(features[0]?.properties).toEqual({
      id: 'osm:way:7',
      shape: 'none',
      active: true,
      over: true,
    });

    expect(features[1]?.properties).toMatchObject({
      id: 'osm:way:7',
      shape: 'none',
      labelMode: 'permanent',
      labelName: 'Hrebeňovka',
      labelText: ' Path',
      selected: true,
    });

    expect(features[1]?.properties.icon).toBeUndefined();

    const [lon, lat] =
      features[1]?.geometry.type === 'Point'
        ? features[1].geometry.coordinates
        : [];

    expect(lon).toBeCloseTo(19);

    expect(lat).toBeCloseTo(48.5, 1);
  });

  it('marks a point with its kind as the label', () => {
    const [feature] = searchFeatures(
      [{ result: peak, selected: false, active: false, labelMode: 'hover' }],
      options,
    ).features;

    expect(feature?.properties).toMatchObject({
      id: 'osm:node:1',
      shape: 'pin',
      labelMode: 'hover',
      labelName: '',
      labelText: 'Peak',
    });

    expect(feature?.properties.icon).toMatch(/^fm-marker:/);
  });

  it('prefixes the ids it is asked to', () => {
    const [feature] = searchFeatures(
      [{ result: peak, selected: false, active: false }],
      { ...options, idPrefix: 'hover:' },
    ).features;

    expect(feature?.properties.id).toBe('hover:osm:node:1');

    expect(feature?.properties.labelMode).toBeUndefined();
  });
});

describe('searchFeatures labels', () => {
  const mixed: SearchResult = {
    source: 'nominatim-forward',
    id: { type: 'osm', elementType: 'relation', id: 9 },
    geojson: {
      type: 'Feature',
      properties: { name: 'Mixed' },
      geometry: {
        type: 'GeometryCollection',
        geometries: [
          { type: 'Point', coordinates: [19, 48] },
          { type: 'Point', coordinates: [19.1, 48] },
          { type: 'LineString', coordinates: [] },
          {
            type: 'LineString',
            coordinates: [
              [19, 48],
              [19, 49],
            ],
          },
        ],
      },
    },
  };

  it('labels a feature once, on its first marker', () => {
    const features = searchFeatures(
      [
        {
          result: mixed,
          selected: false,
          active: false,
          labelMode: 'permanent',
        },
      ],
      options,
    ).features;

    expect(
      features.filter((f) => f.properties.labelMode).map((f) => f.geometry),
    ).toEqual([{ type: 'Point', coordinates: [19, 48] }]);
  });

  it('skips a line without coordinates', () => {
    const line: SearchResult = {
      ...mixed,
      geojson: {
        type: 'Feature',
        properties: { name: 'Empty' },
        geometry: {
          type: 'MultiLineString',
          coordinates: [
            [],
            [
              [19, 48],
              [19, 49],
            ],
          ],
        },
      },
    };

    expect(() =>
      searchFeatures(
        [
          {
            result: line,
            selected: false,
            active: false,
            labelMode: 'permanent',
          },
        ],
        options,
      ),
    ).not.toThrow();
  });
});
