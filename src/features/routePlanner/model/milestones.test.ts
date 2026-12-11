import { describe, expect, it } from 'vitest';
import { routeMilestones } from './milestones.js';
import { alternative } from './routeFixtures.js';

// About 5.6 km due east along the equator.
const route = alternative([
  [0, 0],
  [0.05, 0],
]);

describe('routeMilestones', () => {
  it('marks every kilometre when zoomed in', () => {
    expect(
      routeMilestones(route, 'abs', 14).map(
        ({ properties }) => properties.label,
      ),
    ).toEqual([1, 2, 3, 4, 5]);
  });

  it('spaces percentages by how long the route is on screen', () => {
    expect(
      routeMilestones(route, 'rel', 3).map(
        ({ properties }) => properties.label,
      ),
    ).toEqual([50]);
  });

  it('marks nothing when off or without a route', () => {
    expect(routeMilestones(route, false, 14)).toEqual([]);

    expect(routeMilestones(undefined, 'abs', 14)).toEqual([]);
  });
});
