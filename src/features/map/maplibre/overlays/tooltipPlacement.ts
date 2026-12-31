import type { Point } from '../../mapController.js';

export type TooltipPlacement = {
  side: 'top' | 'bottom' | 'right' | 'left';
  /** Which part of its edge is at the point: the middle, or near an end. */
  shift: -1 | 0 | 1;
};

export const ABOVE_POINT: TooltipPlacement = { side: 'top', shift: 0 };

/** In the order of preference. */
const PLACEMENTS: TooltipPlacement[] = [
  ABOVE_POINT,
  { side: 'bottom', shift: 0 },
  { side: 'right', shift: 0 },
  { side: 'left', shift: 0 },
  ...(['top', 'bottom', 'right', 'left'] as const).flatMap((side) =>
    ([1, -1] as const).map((shift) => ({ side, shift })),
  ),
];

/** The nearest the arrow's middle gets to a corner. */
const CORNER = 12;

type Size = { width: number; height: number };

type Box = { x1: number; y1: number; x2: number; y2: number };

/** What the drawing cursor covers, about its tip. */
const CURSOR: Box = { x1: -6, y1: -26, x2: 26, y2: 6 };

/** Around a vertex's handle. */
const LINE_MARGIN = 8;

/** Of each square pixel of the cursor, so that grazing it is still fine. */
const CURSOR_WEIGHT = 0.25;

/** A covered vertex counts as this many pixels of the line. */
const VERTEX_WEIGHT = 50;

/** By how many covered pixels another place must be better to move there. */
const STICKINESS = 15;

/** The top left corner of a tooltip whose edge is `gap` pixels off its point. */
export function tooltipOffset(
  { side, shift }: TooltipPlacement,
  { width, height }: Size,
  gap: number,
): Point {
  const x = -width / 2 + shift * Math.max(0, width / 2 - CORNER);

  const y = -height / 2 + shift * Math.max(0, height / 2 - CORNER);

  switch (side) {
    case 'top':
      return { x, y: -height - gap };
    case 'bottom':
      return { x, y: gap };
    case 'right':
      return { x: gap, y };
    case 'left':
      return { x: -width - gap, y };
  }
}

const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1)) *
  Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1));

/** How much of the segment is in the box. */
function lengthIn({ x1, y1, x2, y2 }: Box, a: Point, b: Point): number {
  const dx = b.x - a.x;

  const dy = b.y - a.y;

  let from = 0;

  let to = 1;

  for (const [d, start, min, max] of [
    [dx, a.x, x1, x2],
    [dy, a.y, y1, y2],
  ] as const) {
    if (d === 0) {
      if (start < min || start > max) {
        return 0;
      }

      continue;
    }

    const s = (min - start) / d;

    const e = (max - start) / d;

    from = Math.max(from, Math.min(s, e));

    to = Math.min(to, Math.max(s, e));
  }

  return Math.max(0, to - from) * Math.hypot(dx, dy);
}

/**
 * Where by the point `at` a tooltip is the least in the way: within
 * the view first, then over as little of the cursor and the line as it can.
 * All in pixels of the view.
 */
export function placeTooltip(
  current: TooltipPlacement,
  {
    at,
    size,
    gap,
    cursor,
    line,
    view,
  }: {
    at: Point;
    size: Size;
    gap: number;
    cursor: Point;
    line: Point[];
    view: Size;
  },
): TooltipPlacement {
  const cursorBox = {
    x1: cursor.x + CURSOR.x1,
    y1: cursor.y + CURSOR.y1,
    x2: cursor.x + CURSOR.x2,
    y2: cursor.y + CURSOR.y2,
  };

  const covered = (placement: TooltipPlacement) => {
    const offset = tooltipOffset(placement, size, gap);

    const x1 = at.x + offset.x;

    const y1 = at.y + offset.y;

    const box = { x1, y1, x2: x1 + size.width, y2: y1 + size.height };

    const near = {
      x1: x1 - LINE_MARGIN,
      y1: y1 - LINE_MARGIN,
      x2: box.x2 + LINE_MARGIN,
      y2: box.y2 + LINE_MARGIN,
    };

    const outside =
      size.width * size.height -
      overlap(box, { x1: 0, y1: 0, x2: view.width, y2: view.height });

    let length = 0;

    for (let i = 1; i < line.length; i++) {
      length += lengthIn(near, line[i - 1]!, line[i]!);
    }

    for (const { x, y } of line) {
      if (x > near.x1 && x < near.x2 && y > near.y1 && y < near.y2) {
        length += VERTEX_WEIGHT;
      }
    }

    return 10 * outside + CURSOR_WEIGHT * overlap(box, cursorBox) + length;
  };

  let best = current;

  let least = covered(current) - STICKINESS;

  for (const placement of PLACEMENTS) {
    const cover = covered(placement);

    if (cover < least) {
      best = placement;

      least = cover;
    }
  }

  return best;
}
