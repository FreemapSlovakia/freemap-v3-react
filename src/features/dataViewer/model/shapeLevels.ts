import type { Position } from 'geojson';
import type { LineEntry, PolygonEntry } from './renderEntries.js';

/** Each is a fill, a halo and a line layer; what would go higher shares the last. */
export const SHAPE_LEVELS = 8;

/** Past so many, comparing each with each would slow down every edit. */
const MAX_SHAPES = 3000;

type Shape = {
  box: [number, number, number, number];
  /** Has a fill, or a halo, to cover what is under it. */
  filled: boolean;
  /** Drawn over its level's plain lines. */
  colorized: boolean;
};

const overlap = ({ box: a }: Shape, { box: b }: Shape) =>
  a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];

/**
 * The level each line or area is drawn at, by feature index; 0 is left out. One
 * draws fills, the selected halo, strokes, then colorized lines; a shape this
 * would put under an earlier one it overlaps goes a level higher.
 */
export function shapeLevels(
  lines: readonly LineEntry[],
  polygons: readonly PolygonEntry[],
  selectedIndex: number | undefined,
  colorized: ReadonlySet<number> = new Set(),
): Map<number, number> {
  const levels = new Map<number, number>();

  const shapes = new Map<number, Shape>();

  const add = (index: number, coords: Position[], filled: boolean) => {
    let shape = shapes.get(index);

    if (!shape) {
      shape = {
        box: [Infinity, Infinity, -Infinity, -Infinity],
        filled: false,
        colorized: colorized.has(index),
      };

      shapes.set(index, shape);
    }

    // A colorized area's fill isn't drawn.
    shape.filled ||= filled && !shape.colorized;

    const { box } = shape;

    for (const [x, y] of coords) {
      box[0] = Math.min(box[0], x!);
      box[1] = Math.min(box[1], y!);
      box[2] = Math.max(box[2], x!);
      box[3] = Math.max(box[3], y!);
    }
  };

  for (const { featureIndex, coords, style } of lines) {
    add(
      featureIndex,
      coords,
      style.type === 'polygon' && style.fillOpacity > 0,
    );
  }

  for (const { featureIndex, rings, style } of polygons) {
    add(featureIndex, rings[0] ?? [], style.fillOpacity > 0);
  }

  const selected =
    selectedIndex === undefined ? undefined : shapes.get(selectedIndex);

  if (shapes.size > MAX_SHAPES) {
    // Over all the others, as its place among them isn't known.
    return selected ? levels.set(selectedIndex!, 1) : levels;
  }

  if (selected && !selected.colorized) {
    selected.filled = true;
  }

  if (![...shapes.values()].some((s) => s.filled || s.colorized)) {
    return levels;
  }

  const placed: { shape: Shape; level: number }[] = [];

  for (const [index, shape] of [...shapes].sort(([a], [b]) => a - b)) {
    let level = 0;

    for (const other of placed) {
      const over = shape.filled || (other.shape.colorized && !shape.colorized);

      const least = other.level + (over ? 1 : 0);

      if (least > level && overlap(shape, other.shape)) {
        level = least;
      }
    }

    level = Math.min(level, SHAPE_LEVELS - 1);

    placed.push({ shape, level });

    if (level > 0) {
      levels.set(index, level);
    }
  }

  return levels;
}
