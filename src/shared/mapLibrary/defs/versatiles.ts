import { type MapBody, OSM_DATA_ATTR } from '@shared/mapDefinitions.js';

/** A VersaTiles vector style: no key, Shortbread schema. */
export function versatilesStyle(style: string): MapBody<'maplibre'> {
  return {
    url: `https://tiles.versatiles.org/assets/styles/${style}/style.json`,
    attribution: [
      { type: 'map', name: 'VersaTiles', url: 'https://versatiles.org/' },
      OSM_DATA_ATTR,
    ],
  };
}
