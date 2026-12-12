import type { Map as RawMap } from 'maplibre-gl';

// A marble's radius in its image, in CSS px; drawn at `MARBLE_SIZE` of it.
export const MARBLE_RADIUS = 10;

// The distance field's reach past the shape, for the halo the outline is.
const BUFFER = 6;

const PIXEL_RATIO = 2;

// As `renderGalleryTile`'s panorama: wider and shorter than the square.
const PANO_HALF_W = 1.45;

const PANO_HALF_H = 0.95;

// The view-direction wedge's radius, as there.
const WEDGE_RADIUS = 13.5;

export const MARBLE_IMAGES = {
  circle: 'fm-gallery-circle',
  square: 'fm-gallery-square',
  panorama: 'fm-gallery-panorama',
} as const;

export const WEDGE_IMAGE = 'fm-gallery-wedge';

type Shape = keyof typeof MARBLE_IMAGES;

/** Signed distance from a point to the shape's edge, in CSS px, negative inside. */
function distance(shape: Shape, x: number, y: number): number {
  if (shape === 'circle') {
    return Math.hypot(x, y) - MARBLE_RADIUS;
  }

  const [hw, hh] =
    shape === 'square'
      ? [MARBLE_RADIUS, MARBLE_RADIUS]
      : [MARBLE_RADIUS * PANO_HALF_W, MARBLE_RADIUS * PANO_HALF_H];

  const qx = Math.abs(x) - hw;

  const qy = Math.abs(y) - hh;

  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0)
  );
}

/** A shape as MapLibre's SDF icons take it: the edge at 3/4 of the alpha. */
function sdfImage(shape: Shape): ImageData {
  const halfW =
    (shape === 'panorama' ? MARBLE_RADIUS * PANO_HALF_W : MARBLE_RADIUS) +
    BUFFER;

  const halfH = MARBLE_RADIUS + BUFFER;

  const width = Math.ceil(2 * halfW * PIXEL_RATIO);

  const height = Math.ceil(2 * halfH * PIXEL_RATIO);

  const data = new Uint8ClampedArray(width * height * 4);

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const d = distance(
        shape,
        (px + 0.5) / PIXEL_RATIO - width / PIXEL_RATIO / 2,
        (py + 0.5) / PIXEL_RATIO - height / PIXEL_RATIO / 2,
      );

      const i = (py * width + px) * 4;

      data[i] = data[i + 1] = data[i + 2] = 255;

      data[i + 3] = 255 - 255 * (d / BUFFER + 0.25);
    }
  }

  return new ImageData(data, width, height);
}

/** The view direction, a quarter circle pointing north from the image's centre. */
function wedgeImage(): ImageData {
  const size = Math.ceil(2 * WEDGE_RADIUS * PIXEL_RATIO);

  // Not an OffscreenCanvas, which Safari has only from 16.4.
  const canvas = document.createElement('canvas');

  canvas.width = canvas.height = size;

  const ctx = canvas.getContext('2d')!;

  const c = size / 2;

  ctx.beginPath();
  ctx.moveTo(c, c);
  ctx.arc(c, c, c, -0.75 * Math.PI, -0.25 * Math.PI);
  ctx.closePath();
  ctx.fillStyle = '#0000ff20';
  ctx.fill();

  return ctx.getImageData(0, 0, size, size);
}

/** Keeps the gallery's images in the map's style, whatever replaces it. */
export function attachMarbleImages(map: RawMap): () => void {
  const add = (id: string) => {
    if (map.hasImage(id)) {
      return;
    }

    const shape = (Object.keys(MARBLE_IMAGES) as Shape[]).find(
      (key) => MARBLE_IMAGES[key] === id,
    );

    if (shape) {
      map.addImage(id, sdfImage(shape), { sdf: true, pixelRatio: PIXEL_RATIO });
    } else if (id === WEDGE_IMAGE) {
      map.addImage(id, wedgeImage(), { pixelRatio: PIXEL_RATIO });
    }
  };

  const onMissing = ({ id }: { id: string }) => add(id);

  for (const id of [...Object.values(MARBLE_IMAGES), WEDGE_IMAGE]) {
    add(id);
  }

  map.on('styleimagemissing', onMissing);

  return () => {
    map.off('styleimagemissing', onMissing);
  };
}
