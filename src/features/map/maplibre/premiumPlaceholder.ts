const SIZE = 512;

const placeholders = new Map<string, Promise<ArrayBuffer>>();

/**
 * A premium zoom's tile for anyone without premium, as Leaflet's
 * `.fm-nonpremium-tile`: grey, the text turned 45°. `opaque` under a detail
 * layer, so the base under it doesn't show through.
 */
export function premiumPlaceholder(
  text: string,
  opaque: boolean,
): Promise<ArrayBuffer> {
  const key = `${opaque}:${text}`;

  let placeholder = placeholders.get(key);

  if (!placeholder) {
    placeholder = draw(text, opaque);

    placeholders.set(key, placeholder);
  }

  return placeholder.then((data) => data.slice(0));
}

async function draw(text: string, opaque: boolean) {
  const canvas = new OffscreenCanvas(SIZE, SIZE);

  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('no context');
  }

  ctx.fillStyle = opaque ? '#c2c2c2' : '#aaaaaa88';

  ctx.fillRect(0, 0, SIZE, SIZE);

  ctx.translate(SIZE / 2, SIZE / 2);

  ctx.rotate(Math.PI / 4);

  // 1.2em of a 256 px tile, at twice the size; wrapped at 200 px as Leaflet's.
  const fontSize = 38;

  ctx.font = `${fontSize}px system-ui, sans-serif`;

  ctx.fillStyle = '#0d6efd';

  ctx.textAlign = 'center';

  ctx.textBaseline = 'middle';

  const lines = wrap(ctx, text, 400);

  const lineHeight = fontSize * 1.2;

  for (const [i, line] of lines.entries()) {
    ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * lineHeight);
  }

  const blob = await canvas.convertToBlob({ type: 'image/png' });

  return blob.arrayBuffer();
}

function wrap(
  ctx: OffscreenCanvasRenderingContext2D,
  text: string,
  max: number,
) {
  const lines: string[] = [];

  let line = '';

  for (const word of text.split(/\s+/)) {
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
