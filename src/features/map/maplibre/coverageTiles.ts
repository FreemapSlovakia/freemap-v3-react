import type { TileCover } from '@shared/tileCoverage.js';

/** The scheme `coverageProtocol.ts` answers. */
export const COVERAGE_PROTOCOL = 'fmcov';

/**
 * Tile URLs that are fetched only where `coverageUrl` doesn't say `skip`:
 * the layer under a detail skips where the detail covers its tile whole
 * (`full`), the detail where it has nothing (`none`), as Leaflet's
 * `CoveragePane` does. A detail tile that fails where the layer under it was
 * skipped is fetched from `fallback` instead, up to its deepest zoom. Each
 * template's `{z}/{x}/{y}` are left for MapLibre; templates count rows from
 * the north, as the coverage does.
 */
export function coverageTiles(
  templates: string[],
  coverageUrl: string,
  skip: TileCover,
  fallback?: { template: string; maxZoom: number },
): string[] {
  return templates.map((template) => {
    const params = new URLSearchParams({ c: coverageUrl, t: template });

    if (fallback) {
      params.set('f', fallback.template);

      params.set('fz', String(fallback.maxZoom));
    }

    // Encoded, so MapLibre fills only the leading `{z}/{x}/{y}`.
    return `${COVERAGE_PROTOCOL}://${skip}/{z}/{x}/{y}?${params}`;
  });
}
