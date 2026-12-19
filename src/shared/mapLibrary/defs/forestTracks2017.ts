import { type MapBody, NLC_ATTR } from '@shared/mapDefinitions.js';

const def: MapBody<'tile'> = {
  url: 'https://nlc.tiles.freemap.sk/{z}/{x}/{y}.png',
  attribution: [NLC_ATTR],
  minZoom: 11,
  maxNativeZoom: 15,
  zIndex: 3,
};

export default def;
