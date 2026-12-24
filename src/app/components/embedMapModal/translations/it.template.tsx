import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const it: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Inserisca il codice seguente nella sua pagina HTML:',
  example: 'Il risultato sarà simile a questo:',
  examples: 'Altri esempi di mappe incorporate',
  dimensions: 'Dimensioni',
  height: 'Altezza',
  intro:
    'La mappa incorporata mostra la Sua mappa così com’è ora: la vista e le mappe, e ciò che vi ha aggiunto, come un disegno, un percorso pianificato o una traccia. Prepari prima la mappa, poi copi il codice.',
  pickLocation: 'Fare clic sulla mappa per scegliere un luogo',
  width: 'Larghezza',
  enableFeatures: 'Abilita caratteristiche',
  enableSearch: 'Cerca',
  enableMapSwitch: 'Cambia livello mappa',
  enableLocateMe: 'Trovami',
  enableLegend: 'Legenda della colorazione',
  enableLookup: 'Pannello del risultato',
  enableMapViewMenu: 'Menu 3D e globo',
  content: 'Mostra sulla mappa',
  switchMaps: 'Mappe nel cambio di livello',
  addMap: 'Aggiungi una mappa',
  layerToolbars: 'Barre dei livelli (visibilità, radar, foto, eventi)',
  toolbarsFull: 'Complete',
  toolbarsMinimal: 'Solo nome',
  toolbarsNone: 'Nessuna',
  viewshedFreeTier: ({ extent }) =>
    `I visitatori non hanno effettuato l'accesso, quindi per loro la visibilità viene calcolata a ${extent}, come senza premium.`,
};

export default it;
