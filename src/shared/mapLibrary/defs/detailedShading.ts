import { FM_ATTR, LLS_URL, type MapBody } from '@shared/mapDefinitions.js';

const def: MapBody<'tile'> = {
  url: 'https://sk-hires-shading.tiles.freemap.sk/{z}/{x}/{y}.jpg',
  minZoom: 0,
  maxNativeZoom: 20,
  attribution: [
    FM_ATTR,
    {
      type: 'data',
      name: 'LLS DMR: ©\xa0ÚGKK SR',
      url: LLS_URL,
    },
  ],
  scaleWithDpi: true,
  premiumFromZoom: 16,
};

export default def;
