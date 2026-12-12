export type MapEngine = 'leaflet' | 'maplibre';

const ENGINE_KEY = 'fm.mapEngine';

// The MapLibre preview on next.freemap.sk shows MapLibre unless told otherwise.
const DEFAULT_ENGINE: MapEngine =
  process.env['DEPLOYMENT'] === 'next' ? 'maplibre' : 'leaflet';

function readEngine(): MapEngine {
  try {
    const stored = localStorage.getItem(ENGINE_KEY);

    return stored === 'maplibre' || stored === 'leaflet'
      ? stored
      : DEFAULT_ENGINE;
  } catch {
    return DEFAULT_ENGINE;
  }
}

/**
 * The map's renderer, fixed for the page's life. MapLibre is opt-in while it is
 * built up, except on next.freemap.sk: `localStorage.setItem('fm.mapEngine',
 * 'maplibre')` (or `'leaflet'`) and reload. See `doc/maplibre-plan.md`.
 */
export const mapEngine: MapEngine = readEngine();
