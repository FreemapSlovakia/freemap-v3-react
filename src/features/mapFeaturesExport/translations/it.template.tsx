import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapFeaturesExportMessages } from './MapFeaturesExportMessages.js';

const it: DeepPartialWithRequiredObjects<MapFeaturesExportMessages> = {
  download: 'Download',
  share: 'Condividi',
  shareAsText:
    'Il suo browser condivide solo file di testo, quindi al file viene aggiunta l’estensione «.txt». L’app di destinazione potrebbe richiederne la rimozione.',
  sharedAsDownload:
    'Non è stato possibile aprire il pannello di condivisione, quindi il file è stato scaricato.',
  format: 'Formato',
  exportError: ({ err }) => addError(getMessages()!, 'Error exporting:', err),
  whatTitle: 'Dati mappa',
  what: {
    plannedRoute: 'percorso trovato',
    objects: 'oggetti (POI)',
    pictures: 'foto (area di mappa visibile)',
    drawingLines: 'tracce e dati – linee',
    drawingAreas: 'tracce e dati – poligoni',
    drawingPoints: 'tracce e dati – punti',
    tracking: 'tracciamento in tempo reale',
    search: 'risultato',
  },
  onlySelected: "Solo l'elemento selezionato",
  disabledAlert:
    'Sono abilitate solo le opzioni che hanno qualcosa da esportare nella mappa.',
  licenseAlert:
    'Possono essere applicate varie licenze, come OpenStreetMap. Aggiunga le attribuzioni mancanti durante la condivisione del file esportato.',
  exportedToDropbox: 'Il file è stato salvato su Dropbox.',
  exportedToGdrive: 'Il file è stato salvato su Google Drive.',
  garmin: {
    exportError: 'Errore durante l’esportazione su Garmin.',
    multipleLineStrings: 'La selezione contiene più di una linea continua.',
    noLineString: 'La selezione non contiene alcuna linea continua.',
    multipleTracks: 'Più tracce non sono supportate. Ne selezioni una sola.',
    multipleLines: 'Più linee non sono supportate. Ne selezioni una sola.',
    courseName: 'Nome del corso',
    description: 'Descrizione',
    activityType: 'Tipo di attività',
    at: {
      running: 'Corsa',
      hiking: 'Escursionismo',
      other: 'Altro',
      mountain_biking: 'Mountain bike',
      trailRunning: 'Corsa su sentiero',
      roadCycling: 'Ciclismo su strada',
      gravelCycling: 'Ciclismo su ghiaia',
    },
    revoked: "L'esportazione del corso su Garmin è stata revocata.",
    connectPrompt:
      'Non ha ancora collegato il suo account Garmin. Vuole collegarlo ora?',
    authPrompt:
      "Non ha ancora effettuato l'accesso a Garminon. Vuole accedere questa volta?",
  },
  target: 'Destinazione',
  elevation: {
    label: 'Quota',
    none: 'Mantieni',
    missing: 'Riempi mancanti',
    all: 'Sovrascrivi tutto',
  },
};

export default it;
