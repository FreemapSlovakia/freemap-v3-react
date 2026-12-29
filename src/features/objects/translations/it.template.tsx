import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { ObjectsMessages } from './ObjectsMessages.js';

const it: DeepPartialWithRequiredObjects<ObjectsMessages> = {
  style: {
    button: 'Stile marcatore',
    title: 'Stile marcatore oggetto',
  },
  source: 'Fonte',
  elevation: 'Elevazione',
  terrain: {
    prominence: 'Prominenza',
    keyCol: 'Colle chiave',
    isolation: 'Isolamento',
    showRoute: 'Mostra il percorso verso terreno più alto',
    hideRoute: 'Nascondi il percorso',
    depth: 'Profondità della sella',
    keyColOf: 'Colle chiave di',
    showOnMap: 'Mostra sulla mappa',
    route: 'Percorso verso terreno più alto',
    summitElevation: 'Quota della cima',
    saddleElevation: 'Quota della sella',
    fromMarker: ({ distance }) => `a ${distance} dal segnaposto`,
  },
  routeFetchError: ({ err }) =>
    addError(getMessages()!, 'Errore nel recupero del percorso', err),
  moreGeneralTypes: 'Tipi più generici',
  openInOsm: 'OpenStreetMap.org',
  osmHistory: 'OpenStreetMap.org (storia)',
  history: 'Storia',
  rawTags: 'Tag OSM grezzi',
  openingHours: {
    open: 'Aperto',
    closed: 'Chiuso',
    alwaysOpen: 'Aperto 24 ore su 24',
    allDay: '24 ore',
    probablyOpen: 'Probabilmente aperto',
    noClosingTime: 'orario di chiusura non indicato',
    conditional: 'Condizionato',
    opens: ({ day, time }) => `apertura: ${day}${time}`,
    closes: ({ day, time }) => `chiusura: ${day}${time}`,
    now: ({ time }) => `Ora ${time}`,
    closedFrom: ({ time }) => `Chiuso dalle ${time}`,
    closedUntil: ({ time }) => `Chiuso fino alle ${time}`,
    changes: ({ state, day, time }) => `${state} da: ${day}${time}`,
    inTime: ({ duration }) => `tra ${duration}`,
    mayDiffer: ({ holiday }) => `${holiday} – gli orari possono variare`,
    holidaysUnknown: 'I giorni festivi non sono considerati.',
    schoolHolidaysUnknown: 'Le vacanze scolastiche non sono considerate.',
    regionalHolidaysUnknown: 'Le festività regionali non sono considerate.',
    localTime: ({ time, difference }) => `Ora locale ${time} (${difference})`,
  },
  lowZoomAlert: {
    message: ({ minZoom }) =>
      `Per vedere gli oggetti in base al loro tipo, deve ingrandire almeno al livello ${minZoom}.`,
    zoom: 'Zoom-in',
  },
  tooManyPoints: ({ limit }) => `Risultato limitato a ${limit} oggetti.`,
  fetchingError: ({ err }) =>
    addError(getMessages()!, 'Errore nel recupero degli oggetti (POI):', err),
  icon: {
    pin: 'Segnaposto',
    ring: "Dell'anello",
    square: 'Quadrata',
  },
  tooManyForLookup: ({ count, limit }) =>
    `Troppi oggetti da mostrare come risultati (${count}, al massimo ${limit}). Ingrandisca o restringa il filtro.`,
  showAsLookup: 'Mostra come Risultato',
  markerShape: 'Forma del marcatore',
  showAllAsLookup: 'Mostra tutti come Risultato',
};

export default it;
