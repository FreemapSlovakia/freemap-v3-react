/**
 * Every host a layer's `{s}` can resolve to, in the order they are cycled.
 */
export function tileSubdomains(
  subdomains: string | string[] | undefined,
): string[] {
  return [...(subdomains?.length ? subdomains : 'abc')];
}

/**
 * The subdomain a fetched tile is asked from. `{s}` exists to spread a map view
 * over several hosts, which a fetch one tile at a time has no use for — but the
 * name still has to resolve.
 */
export function pickSubdomain(
  subdomains: string | string[] | undefined,
): string {
  return tileSubdomains(subdomains)[0];
}

/** Whether a screen takes its tiles a zoom deeper, or in double the pixels. */
export const isDenseScreen = (dpr: number): boolean => dpr > 1.4;

/**
 * How many zooms deeper than the view a tile layer fetches: one for a
 * `scaleWithDpi` layer on a dense screen, fewer for an enlarged feature scale.
 */
export function tileZoomOffset(
  scaleWithDpi: boolean,
  dpr: number,
  featureScale: number,
): number {
  return scaleWithDpi && isDenseScreen(dpr) ? 1 : -Math.log2(featureScale);
}

const MERCATOR_HALF = 20_037_508.342789244;

/**
 * A tile's `{bbox}` for a WMS GetMap URL entered as a tile map, assuming
 * EPSG:3857.
 */
export function tileBbox({ x, y, z }: { x: number; y: number; z: number }) {
  const size = (2 * MERCATOR_HALF) / 2 ** z;

  const minX = -MERCATOR_HALF + x * size;

  const maxY = MERCATOR_HALF - y * size;

  return [minX, maxY - size, minX + size, maxY].join(',');
}

function quadkey(x: number, y: number, z: number) {
  let key = '';

  for (let i = z; i > 0; i--) {
    const mask = 1 << (i - 1);

    key += String((x & mask ? 1 : 0) + (y & mask ? 2 : 0));
  }

  return key;
}

/** A tile's URL; besides our tokens, MapLibre's `{quadkey}` and `{prefix}`. */
export function buildTileUrl(
  urlTemplate: string,
  x: number,
  y: number,
  z: number,
  subdomain = 'a',
): string {
  return urlTemplate
    .replaceAll('{x}', String(x))
    .replaceAll('{y}', String(y))
    .replaceAll('{-y}', () => String(2 ** z - 1 - y))
    .replaceAll('{z}', String(z))
    .replaceAll('{s}', subdomain)
    .replaceAll('{bbox}', () => tileBbox({ x, y, z }))
    .replaceAll('{quadkey}', () => quadkey(x, y, z))
    .replaceAll(
      '{prefix}',
      () => (x % 16).toString(16) + (y % 16).toString(16),
    );
}

/** A tile's request's own, as tile servers' usage policies ask for a Referer the page's `no-referrer` withholds. */
export const TILE_REFERRER_POLICY: ReferrerPolicy =
  'strict-origin-when-cross-origin';

/**
 * The `@Nx` variant that a screen of the given DPI gets, or `1` when the layer
 * has no hi-DPI variant that fits and plain tiles are fetched.
 */
export function pickTileScale(
  extraScales: number[] | undefined,
  dpr: number = window.devicePixelRatio || 1,
): number {
  return (
    extraScales?.filter((s) => s <= Math.ceil(dpr)).sort((a, b) => b - a)[0] ??
    1
  );
}

/**
 * Appends the `@Nx` suffix that requests a hi-DPI tile. Scale 1 is the plain
 * URL — there is no `@1x` variant.
 */
export function withTileScale(url: string, scale: number | undefined): string {
  return scale === undefined || scale === 1 ? url : `${url}@${scale}x`;
}

/**
 * What {@link withTileScale} appends, as a pattern. One home for the grammar:
 * a tile looked for under a spelling it wasn't written with is simply not found.
 */
export const TILE_SCALE_SUFFIX = String.raw`@\d+(?:\.\d+)?x`;

/** Strips the `@Nx` suffix, giving the URL of the same tile at scale 1. */
export function stripTileScale(url: string): string {
  return url.replace(new RegExp(`${TILE_SCALE_SUFFIX}$`), '');
}

/**
 * An http URL as https on an https page, where the browser blocks a fetch of
 * http as mixed content. Loopback is exempt: browsers treat it as secure.
 */
export function upgradeToHttps(url: string): string {
  return globalThis.location?.protocol === 'https:' &&
    !/^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?:[:/]|$)/.test(url)
    ? url.replace(/^http:\/\//, 'https://')
    : url;
}

/**
 * Marks a tile the map is drawing, as against one a download or the size
 * sampler asked for — all three fetch the same URL, and nothing else tells the
 * service worker which is which. See `doc/tile-attribution.md`.
 */
export const TILE_DRAW_PARAM = 'fm-draw';

export function markDrawnTile(url: string): string {
  // ahead of any fragment, or the query it is added to is not one
  const hash = url.indexOf('#');

  const base = hash < 0 ? url : url.slice(0, hash);

  return `${base}${base.includes('?') ? '&' : '?'}${TILE_DRAW_PARAM}=1${
    hash < 0 ? '' : url.slice(hash)
  }`;
}

/**
 * The same tile without the marker. Everything a cache keys by goes through
 * this: a tile browsed and a tile downloaded are one tile, and a key carrying
 * the marker would orphan everything stored before it existed.
 */
export function unmarkDrawnTile(url: string): string {
  return url.replace(
    new RegExp(`([?&])${TILE_DRAW_PARAM}=1(&|(?=#)|$)`),
    // Textual, so a protocol-relative template survives it — `new URL` would
    // not take one.
    (_, before: string, after: string) => (after ? before : ''),
  );
}
