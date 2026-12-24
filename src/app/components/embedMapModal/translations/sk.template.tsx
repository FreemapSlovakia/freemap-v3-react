import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const sk: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Vložte na vašu stránku tento html kód:',
  example: 'Výsledok bude vyzerať nasledovne:',
  examples: 'Ďalšie ukážky vložených máp',
  dimensions: 'Veľkosť',
  height: 'Výška',
  intro:
    'Vložená mapa zobrazí vašu mapu tak, ako je teraz: jej výrez a mapy aj to, čo ste do nej pridali, napríklad kresbu, naplánovanú trasu alebo trasu z GPX. Najprv mapu pripravte, potom skopírujte kód.',
  pickLocation: 'Kliknutím do mapy vyberte miesto',
  width: 'Šírka',
  enableFeatures: 'Povoliť funkcie',
  enableSearch: 'Vyhľadávanie',
  enableMapSwitch: 'Prepínanie vrstiev mapy',
  enableLocateMe: 'Nájdenie vlastnej pozície',
  enableLegend: 'Legenda farbenia',
  enableLookup: 'Panel nálezu',
  enableMapViewMenu: 'Ponuka 3D a glóbusu',
  content: 'Zobraziť na mape',
  switchMaps: 'Mapy v prepínaní vrstiev mapy',
  addMap: 'Pridať mapu',
  layerToolbars: 'Panely vrstiev (viditeľnosť, radar, fotky, udalosti)',
  toolbarsFull: 'Celé',
  toolbarsMinimal: 'Len názov',
  toolbarsNone: 'Žiadne',
  viewshedFreeTier: ({ extent }) =>
    `Návštevníci nie sú prihlásení, preto sa im viditeľnosť vykreslí v rozsahu ${extent}, ako bez prémiového prístupu.`,
};

export default sk;
