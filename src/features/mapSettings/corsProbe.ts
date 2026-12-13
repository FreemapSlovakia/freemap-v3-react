import type { LatLon } from '@shared/types/common.js';
import { toWorldPixel } from '@shared/webMercator.js';
import { wmsBaseUrl } from '@shared/wms.js';

// On an https page the browser blocks a fetch of http as mixed content, but
// upgrades an <img> (Leaflet's tiles), so the probe asks as the <img> would.
const upgraded = (url: string) =>
  globalThis.location?.protocol === 'https:'
    ? url.replace(/^http:\/\//, 'https://')
    : url;

/**
 * Tiles of a tile map's `template` over the view's center (`zoom` the
 * store's): the view's own and two coarser, in its zoom range; none where the
 * template has a token this can't fill.
 */
export function sampleTileUrls(
  template: string,
  view: LatLon & { zoom: number },
  minZoom = 0,
  maxNativeZoom = 19,
): string[] {
  const top = Math.round(Math.min(Math.max(view.zoom, minZoom), maxNativeZoom));

  const zooms = [...new Set([top, top - 3, top - 6])].filter(
    (z) => z >= minZoom && z >= 0,
  );

  const urls = zooms.map((z) => {
    const n = 2 ** z;

    const p = toWorldPixel(view, z);

    const x = ((Math.floor(p.x / 256) % n) + n) % n;

    const y = Math.min(n - 1, Math.max(0, Math.floor(p.y / 256)));

    return upgraded(template)
      .replace(/^\/\//, 'https://')
      .replaceAll('{s}', 'a')
      .replaceAll('{z}', String(z))
      .replaceAll('{x}', String(x))
      .replaceAll('{y}', String(y))
      .replaceAll('{-y}', String(n - 1 - y))
      .replaceAll('{r}', '');
  });

  return urls.some((url) => /[{}]/.test(url)) ? [] : urls;
}

/**
 * A WMS's capabilities, which ask its server what a map image would; undefined
 * for a URL that doesn't parse, as one half typed.
 */
export function capabilitiesUrl(url: string): string | undefined {
  const out = URL.parse(wmsBaseUrl(upgraded(url)));

  out?.searchParams.set('request', 'GetCapabilities');

  out?.searchParams.set('service', 'WMS');

  return out?.toString();
}

/** How a server answered a sample request. */
export type ProbeResult =
  | { kind: 'ok' }
  | { kind: 'noCors' }
  | { kind: 'status'; status: number }
  | { kind: 'unreachable' };

async function probeOne(
  url: string,
  signal: AbortSignal,
): Promise<ProbeResult> {
  try {
    const res = await fetch(url, { signal });

    return res.ok ? { kind: 'ok' } : { kind: 'status', status: res.status };
  } catch (err) {
    if (signal.aborted) {
      throw err;
    }
  }

  try {
    // Opaque: its status unknown, only that the server answered.
    await fetch(url, { mode: 'no-cors', signal });

    return { kind: 'noCors' };
  } catch (err) {
    if (signal.aborted) {
      throw err;
    }

    return { kind: 'unreachable' };
  }
}

/**
 * How a server answers `urls`: with an image, with an error status, without
 * the CORS headers the map needs to draw its images, or not at all. A 404 is
 * taken only where every URL answers it, as many servers give it for an empty
 * tile, and a wrong address for all.
 */
export async function probe(
  urls: string[],
  signal: AbortSignal,
): Promise<ProbeResult> {
  let result: ProbeResult = { kind: 'ok' };

  for (const url of urls) {
    result = await probeOne(url, signal);

    if (result.kind !== 'status' || result.status !== 404) {
      return result;
    }
  }

  return result;
}
