import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const de: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Fügen Sie den folgenden Code in Ihre HTML-Seite ein:',
  example: 'Das Ergebnis wird folgendermaßen aussehen:',
  examples: 'Weitere Beispiele eingebetteter Karten',
  dimensions: 'Größe',
  height: 'Höhe',
  width: 'Breite',
  enableFeatures: 'Funktionen aktivieren',
  enableSearch: 'Suche',
  enableMapSwitch: 'Kartenebenen wechseln',
  enableLocateMe: 'Standort ermitteln',
  enableLegend: 'Legende der Einfärbung',
  enableLookup: 'Fund-Panel',
  enableMapViewMenu: '3D- und Globus-Menü',
  content: 'Auf der Karte anzeigen',
  switchMaps: 'Karten im Kartenebenen-Wechsel',
  addMap: 'Karte hinzufügen',
  layerToolbars: 'Ebenen-Werkzeugleisten (Sichtbarkeit, Radar, Fotos, Events)',
  toolbarsFull: 'Vollständig',
  toolbarsMinimal: 'Nur Name',
  toolbarsNone: 'Keine',
  viewshedFreeTier: ({ extent }) =>
    `Besucher sind nicht angemeldet, daher wird ihnen die Sichtbarkeit mit ${extent} berechnet, wie ohne Premium.`,
};

export default de;
