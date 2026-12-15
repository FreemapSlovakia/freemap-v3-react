import { type MapBody, OSM_DATA_ATTR } from '@shared/mapDefinitions.js';

/** An OpenFreeMap vector style: no key, no usage limit. */
export function openFreeMapStyle(style: string): MapBody<'maplibre'> {
  return {
    url: `https://tiles.openfreemap.org/styles/${style}`,
    attribution: [
      { type: 'map', name: 'OpenFreeMap', url: 'https://openfreemap.org/' },
      {
        type: 'map',
        name: '©\xa0OpenMapTiles',
        url: 'https://www.openmaptiles.org/',
      },
      OSM_DATA_ATTR,
    ],
  };
}
