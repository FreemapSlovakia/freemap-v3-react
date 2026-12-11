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

/** SVG images by their id, for putting them back. */
const svgImages = new Map<
  string,
  { svg: string; width: number; height: number }
>();

const svgRasters = new Map<string, Promise<Raster>>();

/**
 * Adds an SVG image under `id` unless the map has it, resolving once it is
 * there; an id names one picture for the page's life.
 */
export async function ensureSvgImage(
  map: RawMap,
  id: string,
  svg: string,
  width: number,
  height: number,
): Promise<void> {
  svgImages.set(id, { svg, width, height });

  if (map.hasImage(id)) {
    return;
  }

  const pixelRatio = map.getPixelRatio();

  const key = `${pixelRatio}|${id}`;

  let raster = svgRasters.get(key);

  if (!raster) {
    raster = rasterizeSvg(svg, width, height, pixelRatio);

    svgRasters.set(key, raster);
  }

  const image = await raster;

  // Checked again: another call may have added it meanwhile.
  if (!map.hasImage(id)) {
    map.addImage(id, image, { pixelRatio });
  }
}

/** A style rebuilt whole drops the images added at runtime; this puts these back. */
export function restoreSvgImages(map: RawMap): () => void {
  const onMissing = ({ id }: { id: string }) => {
    const image = svgImages.get(id);

    if (image) {
      void ensureSvgImage(map, id, image.svg, image.width, image.height);
    }
  };

  map.on('styleimagemissing', onMissing);

  return () => {
    map.off('styleimagemissing', onMissing);
  };
}
