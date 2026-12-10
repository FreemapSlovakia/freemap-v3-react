export type MapEngine = 'leaflet' | 'maplibre';

const ENGINE_KEY = 'fm.mapEngine';

function readEngine(): MapEngine {
  try {
    return localStorage.getItem(ENGINE_KEY) === 'maplibre'
      ? 'maplibre'
      : 'leaflet';
  } catch {
    return 'leaflet';
  }
}

/**
 * The map's renderer, fixed for the page's life. MapLibre is opt-in while it is
 * built up: `localStorage.setItem('fm.mapEngine', 'maplibre')` and reload. See
 * `doc/maplibre-plan.md`.
 */
export const mapEngine: MapEngine = readEngine();
