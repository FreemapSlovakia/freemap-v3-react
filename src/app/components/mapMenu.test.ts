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
import { menuSections, menuTargetOf, onShape } from './mapMenu.js';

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

describe('onShape', () => {
  const at = { lat: 1, lon: 1 };

  it.each([
    ['an area', { source: DATA_VIEWER_SOURCE, id: featureId(0) }, true],
    [
      'a line',
      { source: DATA_VIEWER_SOURCE, id: featureId(0), at, onLine: true },
      true,
    ],
    ['a marker', { source: DATA_VIEWER_SOURCE, id: featureId(0), at }, false],
    [
      'a vertex',
      {
        source: VERTEX_HANDLES_SOURCE,
        id: handleId({ kind: 'v', ...vertex }),
        at,
      },
      false,
    ],
    [
      'a midpoint',
      {
        source: VERTEX_HANDLES_SOURCE,
        id: handleId({ kind: 'm', ...vertex }),
        at,
      },
      true,
    ],
    ['another feature', { source: 'fm-events', id: 'x' }, false],
    ['nothing', undefined, false],
  ])('%s', (_, feature, expected) => {
    expect(onShape(feature, menuTargetOf(feature))).toBe(expected);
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
    ['planner-idle', 'map', ['selected-shape', 'plan', ...brief]],
    ['planner-idle', 'vertex', ['selected-shape', 'loaded', 'plan', ...brief]],
    ['planner-idle', 'route', ['selected-shape', 'route', 'plan', ...brief]],
    ['planner-idle', 'route-point', ['plan']],
    ['free', 'map', ['selected-shape', ...place]],
    ['free', 'vertex', ['selected-shape', 'loaded', ...place]],
    ['free', 'loaded', ['selected-shape', 'loaded', ...place]],
    ['free', 'route', ['selected-shape', 'route', ...place]],
    ['free', 'route-point', ['selected-shape', 'route', ...place]],
    ['free', 'result', ['selected-shape', 'result', ...place]],
    ['free', 'object', ['selected-shape', 'object', ...place]],
    ['free', 'device', ['selected-shape', 'device', ...place]],
    ['embedded', 'loaded', ['place']],
  ] as const)('%s on %s', (mode, target, sections) => {
    expect(menuSections(mode, target)).toEqual(sections);
  });

  it('leaves the views out on a shape', () => {
    expect(menuSections('free', 'loaded', true)).toEqual([
      'selected-shape',
      'loaded',
      'place-shape',
      'open-in',
    ]);
  });
});
