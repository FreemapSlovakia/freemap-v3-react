import { describe, expect, it } from 'vitest';
import type { DiffElement } from '../model/changesetDiff.js';
import { changesetDiffFeatures } from './MaplibreChangesetDiffResult.js';

const version = (coords: [number, number][], tags = {}) => ({
  version: 1,
  tags,
  coords,
  members: [],
});

const moved: DiffElement = {
  type: 'node',
  id: 1,
  action: 'modify',
  old: version([[48, 17]], { amenity: 'bench' }),
  new: version([[48.001, 17.001]], { amenity: 'bench' }),
};

const vertex: DiffElement = {
  type: 'node',
  id: 2,
  action: 'create',
  old: null,
  new: version([[48, 17]]),
};

const deleted: DiffElement = {
  type: 'way',
  id: 3,
  action: 'delete',
  old: version([
    [48, 17],
    [48.1, 17.1],
  ]),
  new: null,
};

describe('changesetDiffFeatures', () => {
  it('draws a moved node where it was and where it is, under one id', () => {
    const features = changesetDiffFeatures([moved]).features;

    expect(features.map((f) => f.properties)).toMatchObject([
      { id: 'node/1', old: true, radius: 5 },
      { id: 'node/1', color: '#e08a00', radius: 6 },
    ]);

    expect(features[0]?.geometry).toEqual({
      type: 'Point',
      coordinates: [17, 48],
    });
  });

  it("leaves out a created way's untagged vertex", () => {
    expect(changesetDiffFeatures([vertex]).features).toEqual([]);
  });

  it('marks a deleted way, drawn as it was', () => {
    const [feature] = changesetDiffFeatures([deleted]).features;

    expect(feature?.properties).toMatchObject({
      id: 'way/3',
      deleted: true,
      color: '#d00000',
    });

    expect(feature?.geometry.type).toBe('LineString');
  });
});
