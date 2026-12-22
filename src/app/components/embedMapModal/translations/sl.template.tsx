import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const sl: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Na svojo spletno stran vstavite to kodo HTML:',
  example: 'Rezultat bo videti takole:',
  dimensions: 'Velikost',
  height: 'Višina',
  width: 'Širina',
  enableFeatures: 'Omogoči funkcije',
  enableSearch: 'Iskanje',
  enableMapSwitch: 'Preklapljanje slojev zemljevida',
  enableLocateMe: 'Poišči me',
  enableLegend: 'Legenda obarvanja',
  content: 'Prikaži na zemljevidu',
  layerToolbars: 'Orodne vrstice slojev (vidnost, radar, fotografije, dogodki)',
  toolbarsFull: 'Celotne',
  toolbarsMinimal: 'Samo ime',
  toolbarsNone: 'Brez',
};

export default sl;
