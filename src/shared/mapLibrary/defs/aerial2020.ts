import { type MapBody, OFM_URL } from '@shared/mapDefinitions.js';

const def: MapBody<'tile'> = {
  url: 'https://ofmozaika2c.tiles.freemap.sk/{z}/{x}/{y}.jpg',
  minZoom: 0,
  maxNativeZoom: 19,
  scaleWithDpi: true,
  attribution: [
    {
      type: 'map',
      name: '©\xa0GKÚ, NLC',
      url: OFM_URL,
    },
  ],
};

export default def;
