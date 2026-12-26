import { lruSet, lruTrim } from '@shared/lru.js';
import type { Map as RawMap } from 'maplibre-gl';

const PREFIX = 'fm-gallery-thumbnail:';

/** The photo's side, in CSS px as all here. */
const PHOTO_SIZE = 64;

const BORDER = 2;

const RADIUS = 6;

// The tip pointing at the photo's dot.
const TIP_HEIGHT = 6;

const TIP_HALF_WIDTH = 6;

// Room for the shadow, but below the tip.
const PAD = 3;

// The dot's radius with its outline.
const DOT_RADIUS = 5;

const BOX = PHOTO_SIZE + 2 * BORDER;

/** What a thumbnail takes on the map, a gap to the next one included. */
export const THUMBNAIL_WIDTH = BOX + 4;

export const THUMBNAIL_HEIGHT = BOX + TIP_HEIGHT + 4;

/** `icon-offset` for an image anchored `bottom`: the tip on the dot's edge. */
export const THUMBNAIL_OFFSET: [number, number] = [0, -DOT_RADIUS];

/**
 * `icon-padding` cutting what takes the clicks to the frame, without the shadow
 * and the strip beside the tip, where other photos' dots show.
 */
export const THUMBNAIL_PADDING = [-PAD, -PAD, -TIP_HEIGHT, -PAD];

// Kept past the shown ones, so going back loads nothing.
const MAX_IMAGES = 250;

// Wikimedia, where the Commons ones come from, may refuse a burst.
const MAX_LOADS = 8;

// A failed one is let be this long, in ms.
const RETRY_AFTER = 30_000;

/** The photo cropped to a square in a white frame. */
function drawThumbnail(photo: ImageBitmap, pixelRatio: number): ImageData {
  const canvas = document.createElement('canvas');

  canvas.width = Math.ceil((BOX + 2 * PAD) * pixelRatio);

  canvas.height = Math.ceil((PAD + BOX + TIP_HEIGHT) * pixelRatio);

  const ctx = canvas.getContext('2d')!;

  ctx.scale(pixelRatio, pixelRatio);

  ctx.translate(PAD, PAD);

  ctx.beginPath();
  ctx.moveTo(RADIUS, 0);
  ctx.arcTo(BOX, 0, BOX, BOX, RADIUS);
  ctx.arcTo(BOX, BOX, 0, BOX, RADIUS);
  ctx.lineTo(BOX / 2 + TIP_HALF_WIDTH, BOX);
  ctx.lineTo(BOX / 2, BOX + TIP_HEIGHT);
  ctx.lineTo(BOX / 2 - TIP_HALF_WIDTH, BOX);
  ctx.arcTo(0, BOX, 0, 0, RADIUS);
  ctx.arcTo(0, 0, BOX, 0, RADIUS);
  ctx.closePath();

  ctx.shadowColor = '#0008';
  ctx.shadowBlur = PAD * pixelRatio;
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.shadowColor = 'transparent';

  const side = Math.min(photo.width, photo.height);

  ctx.beginPath();
  ctx.roundRect(BORDER, BORDER, PHOTO_SIZE, PHOTO_SIZE, RADIUS - BORDER);
  ctx.clip();

  ctx.imageSmoothingQuality = 'high';

  ctx.drawImage(
    photo,
    (photo.width - side) / 2,
    (photo.height - side) / 2,
    side,
    side,
    BORDER,
    BORDER,
    PHOTO_SIZE,
    PHOTO_SIZE,
  );

  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

/**
 * The thumbnails' images in the map's style, by their URLs; drawn ones are put
 * back when a style rebuilt whole drops them.
 */
export function createThumbnailImages(map: RawMap) {
  // The least recently wanted first.
  const images = new Map<string, { data: ImageData; pixelRatio: number }>();

  const loading = new Map<string, AbortController>();

  // Wanted, waiting for a load to end; the first first.
  let queue: string[] = [];

  // Until when not to ask: for good those the API has none for, for a while
  // those that failed.
  const unavailable = new Map<string, number>();

  const isMissing = (url: string) =>
    (unavailable.get(url) ?? 0) > performance.now();

  const add = (id: string) => {
    const image = images.get(id.slice(PREFIX.length));

    // No style while the WebGL context is lost.
    if (image && map.style && !map.hasImage(id)) {
      map.addImage(id, image.data, { pixelRatio: image.pixelRatio });
    }
  };

  const remove = (url: string) => {
    if (map.style && map.hasImage(PREFIX + url)) {
      map.removeImage(PREFIX + url);
    }
  };

  const onMissing = ({ id }: { id: string }) => {
    if (id.startsWith(PREFIX)) {
      add(id);
    }
  };

  map.on('styleimagemissing', onMissing);

  // The latest caller's: a load may be wanted again by another meanwhile.
  let notify = () => {};

  async function load(url: string) {
    const controller = new AbortController();

    loading.set(url, controller);

    let settled = false;

    try {
      const res = await fetch(url, { signal: controller.signal });

      if (res.status === 404) {
        unavailable.set(url, Number.POSITIVE_INFINITY);

        settled = true;
      } else if (!res.ok) {
        unavailable.set(url, performance.now() + RETRY_AFTER);
      } else {
        const photo = await createImageBitmap(await res.blob());

        if (!controller.signal.aborted) {
          const pixelRatio = map.getPixelRatio();

          images.set(url, {
            data: drawThumbnail(photo, pixelRatio),
            pixelRatio,
          });

          settled = true;
        }

        photo.close();
      }
    } catch {
      // Offline, refused without CORS headers, or given up.
      if (!controller.signal.aborted) {
        unavailable.set(url, performance.now() + RETRY_AFTER);
      }
    }

    if (loading.get(url) === controller) {
      loading.delete(url);

      loadNext();
    }

    // Not after a failure: offline, the caller would go through every photo
    // there is for one to take its place.
    if (settled) {
      notify();
    }
  }

  function loadNext() {
    while (loading.size < MAX_LOADS) {
      const url = queue.shift();

      if (url === undefined) {
        return;
      }

      void load(url);
    }
  }

  return {
    idOf: (url: string) => PREFIX + url,

    /**
     * Whether it is loaded, and then in the map's style: added only here, the
     * loaded ones together, as each changes the style.
     */
    ready(url: string): boolean {
      add(PREFIX + url);

      return images.has(url);
    },

    isMissing,

    /**
     * Loads those of the URLs not here yet, in their order, giving up loads of
     * any others.
     */
    want(urls: string[], onSettled: () => void) {
      notify = onSettled;

      const wanted = new Set(urls);

      for (const [url, controller] of loading) {
        if (!wanted.has(url)) {
          controller.abort();

          loading.delete(url);
        }
      }

      queue = [];

      for (const url of wanted) {
        const image = images.get(url);

        if (image) {
          lruSet(images, url, image);
        } else if (!loading.has(url) && !isMissing(url)) {
          queue.push(url);
        }
      }

      loadNext();

      // The wanted ones are the latest used, so never among the dropped.
      lruTrim(images, Math.max(MAX_IMAGES, wanted.size), (_, url) =>
        remove(url),
      );
    },

    dispose() {
      map.off('styleimagemissing', onMissing);

      queue = [];

      for (const controller of loading.values()) {
        controller.abort();
      }

      for (const url of images.keys()) {
        remove(url);
      }
    },
  };
}

export type ThumbnailImages = ReturnType<typeof createThumbnailImages>;
