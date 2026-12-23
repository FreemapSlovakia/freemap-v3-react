import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const pl: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Umieść poniższy kod na swojej stronie HTML:',
  example: 'Wynik będzie wyglądał następująco:',
  examples: 'Więcej przykładów osadzonych map',
  dimensions: 'Wymiary',
  height: 'Wysokość',
  width: 'Szerokość',
  enableFeatures: 'Włącz funkcje',
  enableSearch: 'Wyszukiwanie',
  enableMapSwitch: 'Przełączanie warstw mapy',
  enableLocateMe: 'Znajdź mnie',
  enableLegend: 'Legenda kolorowania',
  enableLookup: 'Panel wyniku',
  enableMapViewMenu: 'Menu 3D i globusa',
  content: 'Pokaż na mapie',
  switchMaps: 'Mapy w przełączaniu warstw',
  addMap: 'Dodaj mapę',
  layerToolbars: 'Paski warstw (widoczność, radar, zdjęcia, wydarzenia)',
  toolbarsFull: 'Pełne',
  toolbarsMinimal: 'Tylko nazwa',
  toolbarsNone: 'Brak',
  viewshedFreeTier: ({ extent }) =>
    `Odwiedzający nie są zalogowani, dlatego widoczność jest dla nich obliczana w zakresie ${extent}, jak bez premium.`,
};

export default pl;
