import {
  MarkerIcon,
  type MarkerIconProps,
  markerIconKey,
  markerShape,
} from '@shared/components/MarkerIcon.js';
import { markerIconMarkup } from '@shared/markerIconMarkup.js';
import type { ExpressionSpecification, Map as RawMap } from 'maplibre-gl';
import { type Raster, rasterizeSvg } from './rasterizeSvg.js';

const PREFIX = 'fm-marker:';

// Room around the marker's box for the halo ring stroked outside its shape.
const PAD = 4;

/**
 * The marker shapes a symbol layer offsets its images for; `none` for a label
 * on its point alone, as a line's or an area's; `badge` for a `BADGE_SIZE`
 * image of a feature's own, centred, such as wiki's.
 */
export type MarkerShapeName = 'pin' | 'round' | 'handle' | 'none' | 'badge';

/** A `badge` image's side, its round mark `BADGE_MARK` across in the middle. */
export const BADGE_SIZE = 24;

export const BADGE_MARK = 18;

export const shapeNameOf = (
  markerType: MarkerIconProps['markerType'],
): MarkerShapeName =>
  markerType === 'handle'
    ? 'handle'
    : markerType === 'ring' || markerType === 'square'
      ? 'round'
      : 'pin';

const SHAPE_OF = {
  pin: markerShape('pin'),
  round: markerShape('ring'),
  handle: markerShape('handle'),
};

/** The looks asked for, by image id; its key alone can't give back a glyph. */
const propsById = new Map<string, MarkerIconProps>();

/**
 * The image a symbol shows for this look, the same `RichMarker` draws;
 * undefined for a look that can't be keyed (`markerIconKey`).
 */
export function markerImageId(props: MarkerIconProps): string | undefined {
  const key = markerIconKey(props);

  if (key === undefined) {
    return undefined;
  }

  const id = PREFIX + key;

  propsById.set(id, props);

  return id;
}

/** A pair of pixels or ems chosen by the feature's `shape`. */
export const byShape = (
  value: (name: MarkerShapeName) => [number, number],
): ExpressionSpecification => [
  'match',
  ['get', 'shape'],
  'round',
  ['literal', value('round')],
  'handle',
  ['literal', value('handle')],
  'none',
  ['literal', value('none')],
  'badge',
  ['literal', value('badge')],
  ['literal', value('pin')],
];

/**
 * `icon-offset` for an image anchored `top-left`: the marker's own anchor on
 * the point.
 */
export const markerIconOffset = byShape((name) => {
  if (name === 'none') {
    return [0, 0];
  }

  if (name === 'badge') {
    return [-BADGE_SIZE / 2, -BADGE_SIZE / 2];
  }

  const [x, y] = SHAPE_OF[name].anchor;

  return [-(x + PAD), -(y + PAD)];
});

/** Where a label hangs from the point, in pixels, by the feature's `shape`. */
export function labelAnchorOf(name: MarkerShapeName): [number, number] {
  return name === 'none'
    ? [0, 0]
    : name === 'badge'
      ? [0, -BADGE_MARK / 2]
      : SHAPE_OF[name].labelAnchor;
}

const rasters = new Map<string, Promise<Raster>>();

// Under `RichMarker`'s own key, so both engines share a look's markup.
function markup(id: string, props: MarkerIconProps): Promise<string> {
  return new Promise((resolve) => {
    markerIconMarkup(
      id.slice(PREFIX.length),
      <MarkerIcon {...props} />,
      resolve,
    );
  });
}

async function rasterize(
  props: MarkerIconProps,
  html: string,
  pixelRatio: number,
): Promise<Raster> {
  // Read as HTML, which it was serialized as (`&nbsp;` isn't XML), and written
  // back as XML below.
  const inner = new DOMParser()
    .parseFromString(html, 'text/html')
    .querySelector('svg');

  if (!inner) {
    throw new Error('Marker markup without an <svg>');
  }

  const [width] = markerShape(props.markerType).size;

  // As Leaflet lays it out: the icon's width, the height its viewBox gives,
  // from the top, which the shape's anchor counts from.
  const [, , vbWidth = 1, vbHeight = 1] = (inner.getAttribute('viewBox') ?? '')
    .split(/[\s,]+/)
    .map(Number);

  const height = Math.round((width * vbHeight) / vbWidth);

  // Placed in a box `PAD` wider each way, where a halo stroked outside the
  // shape still lands.
  for (const [name, value] of [
    ['x', PAD],
    ['y', PAD],
    ['width', width],
    ['height', height],
  ] as const) {
    inner.setAttribute(name, String(value));
  }

  const outerWidth = width + 2 * PAD;

  const outerHeight = height + 2 * PAD;

  return rasterizeSvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${outerWidth}" height="${outerHeight}">${new XMLSerializer().serializeToString(inner)}</svg>`,
    outerWidth,
    outerHeight,
    pixelRatio,
  );
}

function rasterOf(id: string, pixelRatio: number): Promise<Raster> | undefined {
  const props = propsById.get(id);

  if (!props) {
    return undefined;
  }

  const key = `${pixelRatio}|${id}`;

  let raster = rasters.get(key);

  if (!raster) {
    raster = markup(id, props).then((html) =>
      rasterize(props, html, pixelRatio),
    );

    // A failed look stays failed for the page's life: MapLibre asks again on
    // every layout of a tile that names it, which would render it each time.
    raster.catch((err: unknown) => {
      console.error('Marker image not drawn', err);
    });

    rasters.set(key, raster);
  }

  return raster;
}

/**
 * Adds the marker images `ids` name that the map lacks, resolving once all
 * are there, so a source can take its data without a symbol drawn blank.
 */
export async function ensureMarkerImages(
  map: RawMap,
  ids: Iterable<string>,
): Promise<void> {
  const pixelRatio = map.getPixelRatio();

  await Promise.all(
    [...new Set(ids)].map(async (id) => {
      if (map.hasImage(id)) {
        return;
      }

      // Logged once, where it was drawn.
      const raster = await rasterOf(id, pixelRatio)?.catch(() => undefined);

      // Checked again: another call may have added it meanwhile.
      if (raster && !map.hasImage(id)) {
        map.addImage(id, raster, { pixelRatio });
      }
    }),
  );
}

/**
 * A style rebuilt whole drops the images added at runtime; this puts back a
 * marker image MapLibre asks for, once drawn.
 */
export function restoreMarkerImages(map: RawMap): () => void {
  const onMissing = ({ id }: { id: string }) => {
    if (id.startsWith(PREFIX)) {
      void ensureMarkerImages(map, [id]);
    }
  };

  map.on('styleimagemissing', onMissing);

  return () => {
    map.off('styleimagemissing', onMissing);
  };
}
