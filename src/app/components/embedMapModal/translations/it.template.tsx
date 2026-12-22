import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const it: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Inserisca il codice seguente nella sua pagina HTML:',
  example: 'Il risultato sarà simile a questo:',
  dimensions: 'Dimensioni',
  height: 'Altezza',
  width: 'Larghezza',
  enableFeatures: 'Abilita caratteristiche',
  enableSearch: 'Cerca',
  enableMapSwitch: 'Cambia livello mappa',
  enableLocateMe: 'Trovami',
  enableLegend: 'Legenda della colorazione',
  content: 'Mostra sulla mappa',
  layerToolbars: 'Barre dei livelli (visibilità, radar, foto, eventi)',
  toolbarsFull: 'Complete',
  toolbarsMinimal: 'Solo nome',
  toolbarsNone: 'Nessuna',
};

export default it;
