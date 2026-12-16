const SIZE = 512;

/** The quarter of a premium zoom's tiles that the server gives anyone. */
export const isTeaserTile = (x: number, y: number): boolean =>
  (x + y * 2) % 4 === 0;

// Mid-grey, as it shows on a light map and a dark one, unlike white.
const HAZE = '#80808040';

/**
 * A premium zoom's tile for anyone without premium: part `x`, `y` of the
 * `parts` × `parts` a free tile `image` splits into, enlarged; hazed and under
 * `text` if given, so the teaser quarter stands out. `masked`: only where the
 * image has data, as for a detail over another layer.
 */
export function lockedTile(
  image: ImageBitmap,
  { x, y, parts }: { x: number; y: number; parts: number },
  text: string | undefined,
  masked: boolean,
): ImageBitmap {
  const canvas = new OffscreenCanvas(SIZE, SIZE);

  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('no context');
  }

  ctx.imageSmoothingQuality = 'high';

  // The whole image, clipped: cut to its part first, it would be smoothed
  // without its neighbours, leaving seams.
  ctx.drawImage(image, -x * SIZE, -y * SIZE, parts * SIZE, parts * SIZE);

  if (text !== undefined) {
    if (masked) {
      ctx.globalCompositeOperation = 'source-atop';
    }

    drawMarks(ctx, text);
  }

  return canvas.transferToImageBitmap();
}

/** A locked tile's haze and text alone, for a `size` px tile. */
export function lockedMarks(text: string, size: number): OffscreenCanvas {
  const canvas = new OffscreenCanvas(size, size);

  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('no context');
  }

  ctx.scale(size / SIZE, size / SIZE);

  drawMarks(ctx, text);

  return canvas;
}

/** The haze, and the text in the tile's middle, turned 45°. */
function drawMarks(ctx: OffscreenCanvasRenderingContext2D, text: string) {
  ctx.fillStyle = HAZE;

  ctx.fillRect(0, 0, SIZE, SIZE);

  ctx.translate(SIZE / 2, SIZE / 2);

  ctx.rotate(Math.PI / 4);

  // 1.2em of a 256 px tile, at twice the size; wrapped at 200 px.
  const fontSize = 38;

  ctx.font = `${fontSize}px system-ui, sans-serif`;

  ctx.fillStyle = '#0d6efd';

  ctx.strokeStyle = '#ffffffcc';

  ctx.lineWidth = 8;

  ctx.lineJoin = 'round';

  ctx.textAlign = 'center';

  ctx.textBaseline = 'middle';

  const lines = wrap(ctx, text, 400).map(
    (line, i, { length }) =>
      [line, 0, (i - (length - 1) / 2) * fontSize * 1.2] as const,
  );

  // Every halo under every line.
  for (const line of lines) {
    ctx.strokeText(...line);
  }

  for (const line of lines) {
    ctx.fillText(...line);
  }
}

function wrap(
  ctx: OffscreenCanvasRenderingContext2D,
  text: string,
  max: number,
) {
  const lines: string[] = [];

  let line = '';

  // Not at a non-breaking space, which `\s` takes in.
  for (const word of text.split(/ +/)) {
    const next = line ? `${line} ${word}` : word;

    if (line && ctx.measureText(next).width > max) {
      lines.push(line);

      line = word;
    } else {
      line = next;
    }
  }

  if (line) {
    lines.push(line);
  }

  return lines;
}
