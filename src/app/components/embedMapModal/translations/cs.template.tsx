import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const cs: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Vložte na vaši stránku tento html kód:',
  example: 'Výsledek bude vypadat následovně:',
  examples: 'Další ukázky vložených map',
  dimensions: 'Velikost',
  height: 'Výška',
  intro:
    'Vložená mapa zobrazí vaši mapu tak, jak je nyní: její výřez a mapy i to, co jste do ní přidali, například kresbu, naplánovanou trasu nebo trasu z GPX. Nejprve mapu připravte, potom zkopírujte kód.',
  pickLocation: 'Kliknutím do mapy vyberte místo',
  width: 'Šířka',
  enableFeatures: 'Povolit funkce',
  enableSearch: 'Vyhledávání',
  enableMapSwitch: 'Přepínání vrstev mapy',
  enableLocateMe: 'Nalezení vlastní pozice',
  enableLegend: 'Legenda obarvení',
  enableLookup: 'Panel nálezu',
  enableMapViewMenu: 'Nabídka 3D a glóbu',
  content: 'Zobrazit na mapě',
  switchMaps: 'Mapy v přepínání vrstev mapy',
  addMap: 'Přidat mapu',
  layerToolbars: 'Panely vrstev (viditelnost, radar, fotky, události)',
  toolbarsFull: 'Celé',
  toolbarsMinimal: 'Jen název',
  toolbarsNone: 'Žádné',
  viewshedFreeTier: ({ extent }) =>
    `Návštěvníci nejsou přihlášeni, proto se jim viditelnost vykreslí v rozsahu ${extent}, jako bez prémiového přístupu.`,
};

export default cs;
