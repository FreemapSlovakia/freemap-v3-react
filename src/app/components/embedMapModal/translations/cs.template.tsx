import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const cs: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Vložte na vaši stránku tento html kód:',
  example: 'Výsledek bude vypadat následovně:',
  dimensions: 'Velikost',
  height: 'Výška',
  width: 'Šířka',
  enableFeatures: 'Povolit funkce',
  enableSearch: 'Vyhledávání',
  enableMapSwitch: 'Přepínání vrstev mapy',
  enableLocateMe: 'Nalezení vlastní pozice',
  enableLegend: 'Legenda obarvení',
  content: 'Zobrazit na mapě',
  layerToolbars: 'Panely vrstev (viditelnost, radar, fotky, události)',
  toolbarsFull: 'Celé',
  toolbarsMinimal: 'Jen název',
  toolbarsNone: 'Žádné',
};

export default cs;
