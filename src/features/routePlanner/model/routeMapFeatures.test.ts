import { describe, expect, it } from 'vitest';
import { INACTIVE_ALTERNATIVE_COLOR, STEP_MODE_COLORS } from './routeColors.js';
import { alternative, step } from './routeFixtures.js';
import { routeLines } from './routeMapFeatures.js';

const twoLegs = {
  ...alternative([
    [0, 0],
    [1, 0],
  ]),
  legs: [
    {
      distance: 100,
      duration: 60,
      steps: [
        step([
          [0, 0],
          [1, 0],
        ]),
      ],
    },
    {
      distance: 100,
      duration: 60,
      steps: [
        { ...step([[1, 0]]), mode: 'foot' as const },
        {
          ...step([
            [1, 0],
            [2, 0],
          ]),
          mode: 'manual' as const,
        },
      ],
    },
  ],
};

describe('routeLines', () => {
  it("colors the active alternative's steps by mode, the others grey, the active on top", () => {
    const lines = routeLines([twoLegs, twoLegs], 1, undefined);

    expect(lines.map((line) => line.properties.color)).toEqual([
      INACTIVE_ALTERNATIVE_COLOR,
      INACTIVE_ALTERNATIVE_COLOR,
      STEP_MODE_COLORS.foot,
      STEP_MODE_COLORS.manual,
    ]);

    expect(lines.map((line) => line.properties.order)).toEqual([0, 0, 1, 1]);
  });

  it('drops a step without a line and dots a manual one', () => {
    const lines = routeLines([twoLegs], 0, undefined);

    expect(lines.map((line) => line.properties.id)).toEqual(['0/0', '0/1']);

    expect(lines.map((line) => line.properties.dotted)).toEqual([false, true]);
  });

  it('selects the legs of the selected stretch, on the active alternative only', () => {
    const lines = routeLines([twoLegs, twoLegs], 0, [1, 1]);

    expect(
      lines.map((line) => `${line.properties.id}:${line.properties.selected}`),
    ).toEqual(['1/0:false', '1/1:false', '0/0:false', '0/1:true']);
  });
});
