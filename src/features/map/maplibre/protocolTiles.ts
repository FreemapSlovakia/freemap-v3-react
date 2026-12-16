import type { TileCover } from '@shared/tileCoverage.js';

/** The scheme `tileProtocol.ts` answers. */
export const TILE_PROTOCOL = 'fmtile';

export type ProtocolTileOptions = {
  /**
   * Fetched only where `url`'s coverage doesn't say `skip`: the layer under a
   * detail skips where the detail covers its tile whole (`full`), the detail
   * where it has nothing (`none`). A detail
   * tile that fails where the layer under it was skipped is fetched from
   * `fallback` instead, up to its deepest zoom.
   */
  coverage?: {
    url: string;
    skip: TileCover;
    fallback?: { template: string; maxZoom: number };
  };
  /** The map whose tiles name the datasets they drew, as `X-Attribution`. */
  attribution?: string;
  /**
   * A catalog WMS, asked through the API's proxy where the page can't reach
   * it (no CORS looks like an outage), or always.
   */
  proxy?: { type: string; always?: boolean; tile?: boolean; scale?: number };
  /** Each tile's outcome reported under it (`onTileOutcome`). */
  tag?: string;
  /** A tile map's, marked for the browse cache (`markDrawnTile`). */
  browsed?: boolean;
  /**
   * Elevation tiles shaded in the browser by the shading set under this key
   * (`setBrowserShading`).
   */
  shading?: string;
  /** A tile that fails is drawn as its nearest ancestor up to this many zooms up, enlarged. */
  overzoom?: number;
  /**
   * From this URL zoom up: with `token`, the premium account's sent
   * (`setPremiumTileToken`); with `locked`, all but the teaser quarter
   * drawn as the deepest free tile's part, marked by that text if any
   * (`lockedTile`).
   */
  premium?: {
    fromZoom: number;
    token?: boolean;
    locked?: {
      text?: string | undefined;
      masked?: boolean;
    };
  };
};

/**
 * Tile URLs that MapLibre asks `tileProtocol.ts` for instead of the network.
 * Each template is filled there by `buildTileUrl`, MapLibre's `{z}/{x}/{y}`
 * counting rows from the north, as the coverage does.
 */
export function protocolTiles(
  templates: string[],
  {
    coverage,
    attribution,
    proxy,
    tag,
    browsed,
    shading,
    overzoom,
    premium,
  }: ProtocolTileOptions,
): string[] {
  return templates.map((template) => {
    const params = new URLSearchParams({ t: template });

    if (coverage) {
      params.set('c', coverage.url);

      params.set('s', coverage.skip);

      if (coverage.fallback) {
        params.set('f', coverage.fallback.template);

        params.set('fz', String(coverage.fallback.maxZoom));
      }
    }

    if (attribution) {
      params.set('a', attribution);
    }

    if (proxy) {
      params.set('p', proxy.type);

      if (proxy.always) {
        params.set('pa', '1');
      }

      // A tile map's proxy (`/tile-proxy/`), not a WMS's.
      if (proxy.tile) {
        params.set('pr', '1');

        // The tile's `@Nx`, which the proxy appends to the catalog's URL.
        if (proxy.scale && proxy.scale !== 1) {
          params.set('ps', String(proxy.scale));
        }
      }
    }

    if (tag) {
      params.set('k', tag);
    }

    if (browsed) {
      params.set('d', '1');
    }

    if (shading) {
      params.set('sh', shading);
    }

    if (overzoom) {
      params.set('o', String(overzoom));
    }

    if (premium) {
      params.set('pz', String(premium.fromZoom));

      if (premium.token) {
        params.set('pk', '1');
      }

      if (premium.locked) {
        params.set('pl', '1');

        if (premium.locked.text !== undefined) {
          params.set('pt', premium.locked.text);
        }

        if (premium.locked.masked) {
          params.set('pm', '1');
        }
      }
    }

    // Encoded, so MapLibre fills only the leading `{z}/{x}/{y}`.
    return `${TILE_PROTOCOL}://{z}/{x}/{y}?${params}`;
  });
}
