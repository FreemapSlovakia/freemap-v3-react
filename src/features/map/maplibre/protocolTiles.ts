import type { TileCover } from '@shared/tileCoverage.js';

/** The scheme `tileProtocol.ts` answers. */
export const TILE_PROTOCOL = 'fmtile';

export type ProtocolTileOptions = {
  /**
   * Fetched only where `url`'s coverage doesn't say `skip`: the layer under a
   * detail skips where the detail covers its tile whole (`full`), the detail
   * where it has nothing (`none`), as Leaflet's `CoveragePane` does. A detail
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
  proxy?: { type: string; always?: boolean };
};

/**
 * Tile URLs that MapLibre asks `tileProtocol.ts` for instead of the network.
 * Each template's `{z}`, `{x}`, `{y}` and `{bbox-epsg-3857}` are filled there;
 * templates count rows from the north, as the coverage does.
 */
export function protocolTiles(
  templates: string[],
  { coverage, attribution, proxy }: ProtocolTileOptions,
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
    }

    // Encoded, so MapLibre fills only the leading `{z}/{x}/{y}`.
    return `${TILE_PROTOCOL}://{z}/{x}/{y}?${params}`;
  });
}
