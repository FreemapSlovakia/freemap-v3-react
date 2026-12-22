import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const pl: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Umieść poniższy kod na swojej stronie HTML:',
  example: 'Wynik będzie wyglądał następująco:',
  dimensions: 'Wymiary',
  height: 'Wysokość',
  width: 'Szerokość',
  enableFeatures: 'Włącz funkcje',
  enableSearch: 'Wyszukiwanie',
  enableMapSwitch: 'Przełączanie warstw mapy',
  enableLocateMe: 'Znajdź mnie',
  enableLegend: 'Legenda kolorowania',
  content: 'Pokaż na mapie',
  layerToolbars: 'Paski warstw (widoczność, radar, zdjęcia, wydarzenia)',
  toolbarsFull: 'Pełne',
  toolbarsMinimal: 'Tylko nazwa',
  toolbarsNone: 'Brak',
};

export default pl;
