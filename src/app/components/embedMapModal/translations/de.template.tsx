import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const de: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Fügen Sie den folgenden Code in Ihre HTML-Seite ein:',
  example: 'Das Ergebnis wird folgendermaßen aussehen:',
  dimensions: 'Größe',
  height: 'Höhe',
  width: 'Breite',
  enableFeatures: 'Funktionen aktivieren',
  enableSearch: 'Suche',
  enableMapSwitch: 'Kartenebenen wechseln',
  enableLocateMe: 'Standort ermitteln',
  enableLegend: 'Legende der Einfärbung',
  content: 'Auf der Karte anzeigen',
  layerToolbars: 'Ebenen-Werkzeugleisten (Sichtbarkeit, Radar, Fotos, Events)',
  toolbarsFull: 'Vollständig',
  toolbarsMinimal: 'Nur Name',
  toolbarsNone: 'Keine',
};

export default de;
