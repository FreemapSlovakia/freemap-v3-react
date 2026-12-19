import type { ElevationTile } from '@shared/elevationTile.js';

const SIDE = 256;

/** Which of the `parts` × `parts` a tile splits into, and its border. */
export type ElevationPart = {
  x: number;
  y: number;
  parts: number;
  border: number;
};

// Per output pixel, the first of the four cells it blends and their weights: a
// cubic B-spline, whose slope has no kinks for the shading to show.
function blend(part: number, parts: number, border: number, from: number) {
  return Array.from({ length: SIDE + 2 * border }, (_, i) => {
    const at = (part * SIDE + i - border + 0.5) / parts - 0.5 + from;

    const cell = Math.floor(at);

    const t = at - cell;

    return {
      first: cell - 1,
      nearest: Math.round(at),
      weights: [
        (1 - t) ** 3 / 6,
        (3 * t ** 3 - 6 * t ** 2 + 4) / 6,
        (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6,
        t ** 3 / 6,
      ] as const,
    };
  });
}

/**
 * One part of an elevation tile, smoothly enlarged to a whole tile. Beside no
 * data (`NaN`) it takes the nearest cell.
 */
export function enlargeElevation(
  { heights, side, border: from }: ElevationTile,
  { x, y, parts, border }: ElevationPart,
): ElevationTile {
  const clamp = (v: number) => Math.max(0, Math.min(side - 1, v));

  const columns = blend(x, parts, border, from);

  const rows = blend(y, parts, border, from);

  const outSide = SIDE + 2 * border;

  // Each source row blended across once, as it is needed.
  const across = new Map<number, Float32Array>();

  const rowAcross = (row: number) => {
    let out = across.get(row);

    if (!out) {
      out = new Float32Array(outSide);

      for (const [i, { first, weights }] of columns.entries()) {
        for (let k = 0; k < 4; k++) {
          out[i]! += weights[k]! * heights[row * side + clamp(first + k)]!;
        }
      }

      across.set(row, out);
    }

    return out;
  };

  const result = new Float32Array(outSide * outSide);

  for (const [j, { first, nearest, weights }] of rows.entries()) {
    const four = [0, 1, 2, 3].map((k) => rowAcross(clamp(first + k)));

    for (let i = 0; i < outSide; i++) {
      const height =
        weights[0] * four[0]![i]! +
        weights[1] * four[1]![i]! +
        weights[2] * four[2]![i]! +
        weights[3] * four[3]![i]!;

      result[j * outSide + i] = Number.isNaN(height)
        ? heights[clamp(nearest) * side + clamp(columns[i]!.nearest)]!
        : height;
    }
  }

  return { heights: result, side: outSide, border };
}
