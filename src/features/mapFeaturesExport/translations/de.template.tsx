import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapFeaturesExportMessages } from './MapFeaturesExportMessages.js';

const de: DeepPartialWithRequiredObjects<MapFeaturesExportMessages> = {
  whatTitle: 'Kartendaten',
  what: {
    plannedRoute: 'gefundene Route',
    objects: 'Objekte (POIs)',
    pictures: 'Fotos (im sichtbaren Kartenbereich)',
    drawingLines: 'Tracks und Daten – Linien',
    drawingAreas: 'Tracks und Daten – Polygone',
    drawingPoints: 'Tracks und Daten – Punkte',
    tracking: 'Live-Tracking',
    search: 'Fund',
  },
  garmin: {
    exportError: 'Fehler beim Export zu Garmin.',
    multipleLineStrings:
      'Die Auswahl enthält mehr als eine durchgehende Linie.',
    noLineString: 'Die Auswahl enthält keine durchgehende Linie.',
    multipleTracks:
      'Mehrere Tracks werden nicht unterstützt. Wählen Sie einen aus.',
    multipleLines:
      'Mehrere Linien werden nicht unterstützt. Wählen Sie eine aus.',
    at: {
      running: 'Laufen',
      hiking: 'Wandern',
      other: 'Sonstiges',
      mountain_biking: 'Mountainbike',
      trailRunning: 'Trailrunning',
      roadCycling: 'Straßenradsport',
      gravelCycling: 'Gravelbike',
    },
    courseName: 'Kursname',
    description: 'Beschreibung',
    activityType: 'Aktivitätstyp',
    revoked: 'Export des Kurses zu Garmin wurde widerrufen.',
    connectPrompt:
      'Ihr Garmin-Konto ist noch nicht verbunden. Möchten Sie es jetzt verbinden?',
    authPrompt:
      'Sie sind noch nicht bei Garmin angemeldet. Möchten Sie sich jetzt anmelden?',
  },
  download: 'Download',
  share: 'Teilen',
  shareAsText:
    'Ihr Browser teilt nur Textdateien, daher erhält die Datei die Endung „.txt“. Die empfangende App benötigt sie möglicherweise ohne diese Endung.',
  sharedAsDownload:
    'Der Teilen-Dialog ließ sich nicht öffnen, daher wurde die Datei heruntergeladen.',
  format: 'Format',
  target: 'Ziel',
  elevation: {
    label: 'Höhe',
    none: 'Beibehalten',
    missing: 'Fehlende ergänzen',
    all: 'Alle überschreiben',
  },
  exportError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Exportieren', err),
  onlySelected: 'Nur das ausgewählte Element',
  disabledAlert:
    'Nur Optionen mit exportierbaren Elementen auf der Karte sind aktiviert.',
  licenseAlert:
    'Es können verschiedene Lizenzen gelten – z. B. OpenStreetMap. Bitte beachten Sie fehlende Quellenangaben beim Teilen der exportierten Datei.',
  exportedToDropbox: 'Datei wurde in Dropbox gespeichert.',
  exportedToGdrive: 'Datei wurde in Google Drive gespeichert.',
};

export default de;
