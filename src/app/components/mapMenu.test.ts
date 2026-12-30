import {
  DATA_VIEWER_SOURCE,
  featureId,
} from '@features/dataViewer/model/dataViewerFeatures.js';
import {
  handleId,
  VERTEX_HANDLES_SOURCE,
} from '@features/dataViewer/vertexHandle.js';
import { OBJECTS_SOURCE } from '@features/objects/model/objectFeatures.js';
import {
  ROUTE_LINES_SOURCE,
  ROUTE_POINTS_SOURCE,
} from '@features/routePlanner/mapSources.js';
import { SEARCH_SOURCE } from '@features/search/model/searchFeatures.js';
import { TRACKING_SOURCE } from '@features/tracking/mapSources.js';
import { describe, expect, it } from 'vitest';
import { menuSections, menuTargetOf } from './mapMenu.js';

const vertex = { index: 0, part: 0, vertex: 1 };

describe('menuTargetOf', () => {
  it.each([
    [VERTEX_HANDLES_SOURCE, handleId({ kind: 'v', ...vertex }), 'vertex'],
    [VERTEX_HANDLES_SOURCE, handleId({ kind: 'm', ...vertex }), 'loaded'],
    [DATA_VIEWER_SOURCE, featureId(0), 'loaded'],
    [DATA_VIEWER_SOURCE, featureId(0, 1), 'loaded'],
    [ROUTE_POINTS_SOURCE, '0', 'route-point'],
    [ROUTE_LINES_SOURCE, '0/1', 'route'],
    [SEARCH_SOURCE, 'x', 'result'],
    [TRACKING_SOURCE, 'abc#line', 'device'],
    [OBJECTS_SOURCE, 'x', 'object'],
    ['fm-events', 'x', 'map'],
  ])('%s %s is %s', (source, id, target) => {
    expect(menuTargetOf({ source, id })).toBe(target);
  });

  it('is the map where nothing is', () => {
    expect(menuTargetOf(undefined)).toBe('map');
  });
});

describe('menuSections', () => {
  const place = ['place', 'open-in'];

  const brief = ['place-brief', 'open-in'];

  it.each([
    ['drawing', 'map', ['draw', ...brief]],
    ['drawing', 'loaded', ['draw', ...brief]],
    ['drawing', 'route-point', ['draw', ...brief]],
    ['drawing', 'vertex', ['draw']],
    ['planning', 'map', ['plan', ...brief]],
    ['planning', 'route', ['plan', ...brief]],
    ['planning', 'vertex', ['plan', ...brief]],
    ['planning', 'route-point', ['plan']],
    ['free', 'map', ['selected-line', ...place]],
    ['free', 'vertex', ['selected-line', 'loaded', ...place]],
    ['free', 'loaded', ['selected-line', 'loaded', ...place]],
    ['free', 'route', ['selected-line', 'route', ...place]],
    ['free', 'route-point', ['selected-line', 'route', ...place]],
    ['free', 'result', ['selected-line', 'result', ...place]],
    ['free', 'object', ['selected-line', 'object', ...place]],
    ['free', 'device', ['selected-line', 'device', ...place]],
    ['embedded', 'loaded', ['place']],
  ] as const)('%s on %s', (mode, target, sections) => {
    expect(menuSections(mode, target)).toEqual(sections);
  });
});
