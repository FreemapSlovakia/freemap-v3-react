import type { ExpressionSpecification, Map as RawMap } from 'maplibre-gl';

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

// The unknown wedge fades out this many degrees off its middle.
const UNKNOWN_HALF_ANGLE = 60;

const WEDGE_IMAGE = 'fm-gallery-wedge';

// A wedge image per this many degrees of the field of view.
const WEDGE_STEP = 10;

const MAX_WEDGE = 150;

const WEDGES = new Map<string, number | null>([
  [WEDGE_IMAGE, null],
  ...Array.from({ length: MAX_WEDGE / WEDGE_STEP }, (_, i) => {
    const fov = (i + 1) * WEDGE_STEP;

    return [`${WEDGE_IMAGE}-${fov}`, fov] as const;
  }),
]);

/** The wedge as wide as the photo looks (`fov`), or fading where unknown. */
export const wedgeImageExpression: ExpressionSpecification = [
  'case',
  ['has', 'fov'],
  [
    'concat',
    `${WEDGE_IMAGE}-`,
    [
      'to-string',
      [
        'max',
        WEDGE_STEP,
        [
          'min',
          MAX_WEDGE,
          ['*', WEDGE_STEP, ['round', ['/', ['get', 'fov'], WEDGE_STEP]]],
        ],
      ],
    ],
  ],
  WEDGE_IMAGE,
];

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

/**
 * How opaque a wedge is so many degrees off its middle, of 255: one `fov` wide
 * evenly, the narrower the stronger, or fading to the sides where it is unknown.
 */
export function wedgeAlpha(fov: number | null, off: number): number {
  if (fov === null) {
    return Math.max(0, 72 * (1 - off / UNKNOWN_HALF_ANGLE));
  }

  return off <= fov / 2 ? Math.min(110, 32 * Math.sqrt(90 / fov)) : 0;
}

/** The view direction, pointing north from the image's centre. */
function wedgeImage(fov: number | null): ImageData {
  const size = Math.ceil(2 * WEDGE_RADIUS * PIXEL_RATIO);

  const data = new Uint8ClampedArray(size * size * 4);

  // Each pixel the mean of its samples, for smooth edges.
  const SAMPLES = 4;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let alpha = 0;

      for (let s = 0; s < SAMPLES ** 2; s++) {
        const x = px + ((s % SAMPLES) + 0.5) / SAMPLES - size / 2;

        const y = py + (Math.floor(s / SAMPLES) + 0.5) / SAMPLES - size / 2;

        if (Math.hypot(x, y) <= size / 2) {
          alpha += wedgeAlpha(
            fov,
            (Math.abs(Math.atan2(x, -y)) * 180) / Math.PI,
          );
        }
      }

      const i = (py * size + px) * 4;

      data[i + 2] = 255;

      data[i + 3] = alpha / SAMPLES ** 2;
    }
  }

  return new ImageData(data, size, size);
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

    const fov = WEDGES.get(id);

    if (shape) {
      map.addImage(id, sdfImage(shape), { sdf: true, pixelRatio: PIXEL_RATIO });
    } else if (fov !== undefined) {
      map.addImage(id, wedgeImage(fov), { pixelRatio: PIXEL_RATIO });
    }
  };

  const onMissing = ({ id }: { id: string }) => add(id);

  for (const id of [...Object.values(MARBLE_IMAGES), ...WEDGES.keys()]) {
    add(id);
  }

  map.on('styleimagemissing', onMissing);

  return () => {
    map.off('styleimagemissing', onMissing);
  };
}
