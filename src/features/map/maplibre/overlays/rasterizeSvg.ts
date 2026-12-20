import type { Map as RawMap } from 'maplibre-gl';

/** An image as `map.addImage` takes it. */
export type Raster = { width: number; height: number; data: Uint8ClampedArray };

/** An SVG document `width`×`height` CSS pixels, drawn at `pixelRatio`. */
export async function rasterizeSvg(
  svg: string,
  width: number,
  height: number,
  pixelRatio: number,
): Promise<Raster> {
  const image = new Image();

  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

  await image.decode();

  const canvas = document.createElement('canvas');

  canvas.width = Math.round(width * pixelRatio);

  canvas.height = Math.round(height * pixelRatio);

  const ctx = canvas.getContext('2d')!;

  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

  return {
    width: canvas.width,
    height: canvas.height,
    data: ctx.getImageData(0, 0, canvas.width, canvas.height).data,
  };
}

type SvgImage = { svg: string; width: number; height: number };

/** SVG images by their id, for putting them back. */
const svgImages = new Map<string, SvgImage>();

const svgRasters = new Map<string, Promise<Raster>>();

/**
 * Adds an SVG image under `id` unless the map has it, resolving once it is
 * there; an id names one picture for the page's life.
 */
export async function ensureSvgImage(
  map: RawMap,
  id: string,
  image: SvgImage,
): Promise<void> {
  svgImages.set(id, image);

  // No style while the WebGL context is lost.
  if (!map.style || map.hasImage(id)) {
    return;
  }

  const pixelRatio = map.getPixelRatio();

  const key = `${pixelRatio}|${id}`;

  let raster = svgRasters.get(key);

  if (!raster) {
    raster = rasterizeSvg(image.svg, image.width, image.height, pixelRatio);

    svgRasters.set(key, raster);
  }

  const drawn = await raster;

  // Checked again: another call may have added it meanwhile.
  if (map.style && !map.hasImage(id)) {
    map.addImage(id, drawn, { pixelRatio });
  }
}

/** Puts back an SVG image MapLibre misses, if `id` is one. */
export function restoreSvgImage(map: RawMap, id: string): void {
  const image = svgImages.get(id);

  if (image) {
    void ensureSvgImage(map, id, image);
  }
}
