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

type Offsets = {
  /** Where the image's corner is off the point. */
  icon: [number, number];
  /** Where a label hangs off it. */
  label: [number, number];
};

function markerOffsets(type: MarkerIconProps['markerType']): Offsets {
  const { anchor, labelAnchor } = markerShape(type);

  return { icon: [-(anchor[0] + PAD), -(anchor[1] + PAD)], label: labelAnchor };
}

/** In pixels. */
const OFFSETS: Record<MarkerShapeName, Offsets> = {
  pin: markerOffsets('pin'),
  round: markerOffsets('ring'),
  handle: markerOffsets('handle'),
  none: { icon: [0, 0], label: [0, 0] },
  badge: {
    icon: [-BADGE_SIZE / 2, -BADGE_SIZE / 2],
    label: [0, -BADGE_MARK / 2],
  },
};

/** The looks asked for, by image id; its key alone can't give back a glyph. */
const propsById = new Map<string, MarkerIconProps>();

/**
 * The image a symbol shows for this look, the same `MarkerIcon` draws;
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
export const markerIconOffset = byShape((name) => OFFSETS[name].icon);

/** Where a label hangs from the point, in pixels, by the feature's `shape`. */
export const labelAnchorOf = (name: MarkerShapeName): [number, number] =>
  OFFSETS[name].label;

const rasters = new Map<string, Promise<Raster>>();

// Under the look's own key (`markerIconKey`), so markups are shared per look.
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

  // The icon's width, the height its viewBox gives, from the top, which the
  // shape's anchor counts from.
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
  // No style while the WebGL context is lost.
  if (!map.style) {
    return;
  }

  const pixelRatio = map.getPixelRatio();

  const drawn = await Promise.all(
    [...new Set(ids)]
      .filter((id) => !map.hasImage(id))
      .map(async (id) => ({
        id,
        // A failure is logged once, where it was drawn.
        raster: await rasterOf(id, pixelRatio)?.catch(() => undefined),
      })),
  );

  // Together, as each fires a `styledata`, which re-renders every layer.
  for (const { id, raster } of drawn) {
    // Checked again: another call may have added it meanwhile.
    if (raster && map.style && !map.hasImage(id)) {
      map.addImage(id, raster, { pixelRatio });
    }
  }
}

/** Puts back a marker image MapLibre misses, once drawn, if `id` is one. */
export function restoreMarkerImage(map: RawMap, id: string): void {
  if (id.startsWith(PREFIX)) {
    void ensureMarkerImages(map, [id]);
  }
}
