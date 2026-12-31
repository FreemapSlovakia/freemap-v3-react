import { describe, expect, it } from 'vitest';
import {
  ABOVE_POINT,
  placeTooltip,
  type TooltipPlacement,
  tooltipOffset,
} from './tooltipPlacement.js';

const size = { width: 130, height: 40 };

const gap = 10;

/** For a segment drawn from 500, 500 by this much. */
const place = (dx: number, dy: number, current = ABOVE_POINT) =>
  placeTooltip(current, {
    at: { x: 500 + dx / 2, y: 500 + dy / 2 },
    size,
    gap,
    cursor: { x: 500 + dx, y: 500 + dy },
    line: [
      { x: 500, y: 500 },
      { x: 500 + dx, y: 500 + dy },
    ],
    view: { width: 1000, height: 1000 },
  });

/** Whether it covers this place. */
const covers = (
  placement: TooltipPlacement,
  at: { x: number; y: number },
  { x, y }: { x: number; y: number },
) => {
  const offset = tooltipOffset(placement, size, gap);

  const left = at.x + offset.x;

  const top = at.y + offset.y;

  return (
    x >= left && x <= left + size.width && y >= top && y <= top + size.height
  );
};

describe('placeTooltip', () => {
  it('stays above a long level segment', () => {
    expect(place(300, 0)).toEqual(ABOVE_POINT);
  });

  it('goes beside a steep one', () => {
    expect(['left', 'right']).toContain(place(0, -300).side);
  });

  it('covers neither the cursor nor the start of a short one', () => {
    for (let angle = 0; angle < 360; angle += 15) {
      const dx = 60 * Math.cos((angle * Math.PI) / 180);

      const dy = 60 * Math.sin((angle * Math.PI) / 180);

      const placement = place(dx, dy);

      const at = { x: dx / 2, y: dy / 2 };

      expect(covers(placement, at, { x: 0, y: 0 }), `${angle}`).toBe(false);

      expect(covers(placement, at, { x: dx, y: dy }), `${angle}`).toBe(false);
    }
  });

  it('stays where it is while no place is much better', () => {
    const below = { side: 'bottom', shift: 0 } as const;

    expect(place(300, 0, below)).toEqual(below);
  });

  it('stays within the view', () => {
    expect(
      placeTooltip(ABOVE_POINT, {
        at: { x: 500, y: 20 },
        size,
        gap,
        cursor: { x: 800, y: 20 },
        line: [],
        view: { width: 1000, height: 1000 },
      }).side,
    ).toBe('bottom');
  });
});
