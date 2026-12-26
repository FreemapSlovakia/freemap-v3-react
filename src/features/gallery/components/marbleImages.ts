import type { ExpressionSpecification, Map as RawMap } from 'maplibre-gl';

/** A marble's radius in its image, in CSS px; the layer's `icon-size` scales it. */
export const MARBLE_RADIUS = 10;

// The distance field's reach past the shape, for the halo the outline is.
const BUFFER = 6;

const PIXEL_RATIO = 2;

// The panorama's, of the marble's radius: wider and shorter than the square.
const PANO_HALF_W = 1.45;

const PANO_HALF_H = 0.95;

// How far its top and bottom edges bow inwards in the middle, as a panoramic frame.
const PANO_BOW = 0.25;

// Straight pieces standing for half of a bowed edge.
const BOW_SEGMENTS = 8;

// The view-direction wedge's radius, in CSS px.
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

/** The height of the panorama's bowed edge above its middle, in CSS px. */
function panoramaEdge(x: number): number {
  const t = x / (MARBLE_RADIUS * PANO_HALF_W);

  return MARBLE_RADIUS * (PANO_HALF_H - PANO_BOW * (1 - t ** 2));
}

/** As `distance`, for the panorama's one quarter; the others mirror it. */
function panoramaDistance(x: number, y: number): number {
  const hw = MARBLE_RADIUS * PANO_HALF_W;

  // To the straight side.
  let d = Math.hypot(x - hw, Math.max(y - panoramaEdge(hw), 0));

  for (let i = 0; i < BOW_SEGMENTS; i++) {
    const ax = (hw * i) / BOW_SEGMENTS;

    const ay = panoramaEdge(ax);

    const dx = hw / BOW_SEGMENTS;

    const dy = panoramaEdge(ax + dx) - ay;

    const t = Math.min(
      1,
      Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx ** 2 + dy ** 2)),
    );

    d = Math.min(d, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }

  return x <= hw && y <= panoramaEdge(x) ? -d : d;
}

/** Signed distance from a point to the shape's edge, in CSS px, negative inside. */
function distance(shape: Shape, x: number, y: number): number {
  if (shape === 'circle') {
    return Math.hypot(x, y) - MARBLE_RADIUS;
  }

  if (shape === 'panorama') {
    return panoramaDistance(Math.abs(x), Math.abs(y));
  }

  const qx = Math.abs(x) - MARBLE_RADIUS;

  const qy = Math.abs(y) - MARBLE_RADIUS;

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

const WEDGE_SIZE = Math.ceil(2 * WEDGE_RADIUS * PIXEL_RATIO);

// Each pixel the mean of its samples, this many a side, for smooth edges.
const SAMPLES = 4;

let wedgeAngles: number[][] | undefined;

/** Each pixel's samples within the wedge's circle, as degrees off its middle. */
function computeWedgeAngles(): number[][] {
  return Array.from({ length: WEDGE_SIZE ** 2 }, (_, i) => {
    const angles: number[] = [];

    for (let s = 0; s < SAMPLES ** 2; s++) {
      const x =
        (i % WEDGE_SIZE) + ((s % SAMPLES) + 0.5) / SAMPLES - WEDGE_SIZE / 2;

      const y =
        Math.floor(i / WEDGE_SIZE) +
        (Math.floor(s / SAMPLES) + 0.5) / SAMPLES -
        WEDGE_SIZE / 2;

      if (Math.hypot(x, y) <= WEDGE_SIZE / 2) {
        angles.push((Math.abs(Math.atan2(x, -y)) * 180) / Math.PI);
      }
    }

    return angles;
  });
}

/** The view direction, pointing north from the image's centre. */
function wedgeImage(fov: number | null): ImageData {
  wedgeAngles ??= computeWedgeAngles();

  const data = new Uint8ClampedArray(WEDGE_SIZE ** 2 * 4);

  for (const [i, angles] of wedgeAngles.entries()) {
    data[i * 4 + 2] = 255;

    data[i * 4 + 3] =
      angles.reduce((sum, off) => sum + wedgeAlpha(fov, off), 0) / SAMPLES ** 2;
  }

  return new ImageData(data, WEDGE_SIZE, WEDGE_SIZE);
}

/** The gallery's images by their ids, each drawn as it is needed. */
const IMAGES = new Map<string, { draw: () => ImageData; sdf: boolean }>([
  ...(Object.keys(MARBLE_IMAGES) as Shape[]).map(
    (shape) =>
      [
        MARBLE_IMAGES[shape],
        { draw: () => sdfImage(shape), sdf: true },
      ] as const,
  ),
  [WEDGE_IMAGE, { draw: () => wedgeImage(null), sdf: false }],
  ...Array.from({ length: MAX_WEDGE / WEDGE_STEP }, (_, i) => {
    const fov = (i + 1) * WEDGE_STEP;

    return [
      `${WEDGE_IMAGE}-${fov}`,
      { draw: () => wedgeImage(fov), sdf: false },
    ] as const;
  }),
]);

/** Keeps the gallery's images in the map's style, whatever replaces it. */
export function attachMarbleImages(map: RawMap): () => void {
  const add = (id: string) => {
    const image = IMAGES.get(id);

    // No style while the WebGL context is lost.
    if (image && map.style && !map.hasImage(id)) {
      map.addImage(id, image.draw(), {
        sdf: image.sdf,
        pixelRatio: PIXEL_RATIO,
      });
    }
  };

  const onMissing = ({ id }: { id: string }) => add(id);

  for (const id of IMAGES.keys()) {
    add(id);
  }

  map.on('styleimagemissing', onMissing);

  return () => {
    map.off('styleimagemissing', onMissing);
  };
}
