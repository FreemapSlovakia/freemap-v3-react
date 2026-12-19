import { CUZK_ATTR, type MapBody } from '@shared/mapDefinitions.js';

const def: MapBody<'tile'> = {
  url: 'https://ortofoto-cz-2022-2023.tiles.freemap.sk/{z}/{x}/{y}.jpg',
  minZoom: 0,
  maxNativeZoom: 20,
  scaleWithDpi: true,
  attribution: [CUZK_ATTR],
};

export default def;
