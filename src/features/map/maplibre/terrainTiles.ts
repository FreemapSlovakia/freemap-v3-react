import type { User } from '@features/auth/model/types.js';
import { GALLERY_TILES_URL } from '@features/gallery/components/GalleryLayer.js';
import { isPremium } from '@features/premium/premium.js';
import { TERRAIN_TILES_URL } from '@shared/mapDefinitions.js';
import type { RequestParameters } from 'maplibre-gl';

/** Each 3D terrain model's tiles. */
export const TERRAIN_TILES = {
  dtm: [`${TERRAIN_TILES_URL}/terrarium/{z}/{x}/{y}`],
  'dsm-dtm': [`${TERRAIN_TILES_URL}/dsm-dtm/terrarium/{z}/{x}/{y}`],
};

// The terrain's deepest tiles (the finest source, Slovakia's DMR), and the
// deepest a request without a premium token gets real data for.
const TERRAIN_MAX_ZOOM = 18;

const TERRAIN_FREE_MAX_ZOOM = 15;

// A terrain tile's zoom, from its URL, whichever model's.
const TERRAIN_ZOOM = new RegExp(
  `^${TERRAIN_TILES_URL?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/(?:[a-z-]+/)?terrarium/(\\d+)/`,
);

/**
 * The deepest terrain tiles asked for. Without a token the server refuses all
 * but the teaser quarter past the free zooms, and mixed tiles would show seams,
 * so the free deepest zoom is drawn enlarged instead.
 */
export const terrainMaxZoom = (premium: boolean): number =>
  premium ? TERRAIN_MAX_ZOOM : TERRAIN_FREE_MAX_ZOOM;

/**
 * The user's token on what needs it: their own private photos, and terrain
 * tiles from the premium zoom up only, so that free ones stay shared in caches.
 */
export function authorizeRequest(
  url: string,
  user: Pick<User, 'authToken' | 'premiumExpiration'> | null,
): RequestParameters {
  const needsToken =
    url.startsWith(GALLERY_TILES_URL) ||
    (isPremium(user) &&
      Number(TERRAIN_ZOOM.exec(url)?.[1] ?? 0) > TERRAIN_FREE_MAX_ZOOM);

  return user && needsToken
    ? { url, headers: { Authorization: `Bearer ${user.authToken}` } }
    : { url };
}
