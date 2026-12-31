import type { LatLon } from './types/common.js';

const R = 6_378_137;

/** At least this many metres of the projection to a degree, either way. */
export const METRES_PER_DEGREE = (R * Math.PI) / 180;

const MAX_LAT = 85.0511287798;

export type XY = { x: number; y: number };

/** EPSG:3857 metres. Longitude is not wrapped, so a view past ±180° stays whole. */
export function project({ lat, lon }: LatLon): XY {
  const sin = Math.sin(
    (Math.max(-MAX_LAT, Math.min(MAX_LAT, lat)) * Math.PI) / 180,
  );

  return {
    x: (R * lon * Math.PI) / 180,
    y: (R * Math.log((1 + sin) / (1 - sin))) / 2,
  };
}

export function unproject({ x, y }: XY): LatLon {
  return {
    lat: ((2 * Math.atan(Math.exp(y / R)) - Math.PI / 2) * 180) / Math.PI,
    lon: (x * 180) / (Math.PI * R),
  };
}

/** Pixels of the whole world at the store's `zoom`, with 256 px tiles; y grows south. */
export function toWorldPixel(at: LatLon, zoom: number): XY {
  const { x, y } = project(at);

  const scale = (256 * 2 ** zoom) / (2 * Math.PI * R);

  return { x: (x + Math.PI * R) * scale, y: (Math.PI * R - y) * scale };
}

export function fromWorldPixel({ x, y }: XY, zoom: number): LatLon {
  const scale = (2 * Math.PI * R) / (256 * 2 ** zoom);

  return unproject({ x: x * scale - Math.PI * R, y: Math.PI * R - y * scale });
}
