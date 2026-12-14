import { type MapBody, NLC_ATTR } from '@shared/mapDefinitions.js';

const def: MapBody<'maplibre'> = {
  url: 'https://nlc-v2.tiles.freemap.sk/styles/lesne/style.json',
  attribution: [NLC_ATTR],
  zIndex: 3,
  // the store's zoom; the source data starts at MapLibre zoom 8
  minZoom: 9,
};

export default def;
