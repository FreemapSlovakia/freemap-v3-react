import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const sk: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Vložte na vašu stránku tento html kód:',
  example: 'Výsledok bude vyzerať nasledovne:',
  dimensions: 'Veľkosť',
  height: 'Výška',
  width: 'Šírka',
  enableFeatures: 'Povoliť funkcie',
  enableSearch: 'Vyhľadávanie',
  enableMapSwitch: 'Prepínanie vrstiev mapy',
  enableLocateMe: 'Nájdenie vlastnej pozície',
  enableLegend: 'Legenda farbenia',
  content: 'Zobraziť na mape',
  layerToolbars: 'Panely vrstiev (viditeľnosť, radar, fotky, udalosti)',
  toolbarsFull: 'Celé',
  toolbarsMinimal: 'Len názov',
  toolbarsNone: 'Žiadne',
};

export default sk;
