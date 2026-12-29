import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { ObjectsMessages } from './ObjectsMessages.js';

const de: DeepPartialWithRequiredObjects<ObjectsMessages> = {
  style: {
    button: 'Markierungsstil',
    title: 'Markierungsstil der Objekte',
  },
  source: 'Quelle',
  elevation: 'Höhe',
  terrain: {
    prominence: 'Schartenhöhe',
    keyCol: 'Scharte',
    isolation: 'Dominanz',
    showRoute: 'Weg zu höherem Gelände zeigen',
    hideRoute: 'Weg ausblenden',
    depth: 'Satteltiefe',
    keyColOf: 'Scharte von',
    showOnMap: 'Auf der Karte zeigen',
    route: 'Weg zu höherem Gelände',
    summitElevation: 'Gipfelhöhe',
    saddleElevation: 'Sattelhöhe',
    fromMarker: ({ distance }) => `${distance} von der Markierung`,
  },
  routeFetchError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Abrufen des Weges', err),
  lowZoomAlert: {
    message: ({ minZoom }) =>
      `Um Objekte nach Typ anzuzeigen, müssen Sie mindestens auf Zoomstufe ${minZoom} heranzoomen.`,
    zoom: 'Heranzoomen',
  },
  icon: {
    pin: 'Stecknadel',
    ring: 'Ring',
    square: 'Quadrat',
  },
  tooManyForLookup: ({ count, limit }) =>
    `Zu viele Objekte, um sie als Funde anzuzeigen (${count}, höchstens ${limit}). Zoomen Sie hinein oder schränken Sie den Filter ein.`,
  showAsLookup: 'Als Fund anzeigen',
  moreGeneralTypes: 'Allgemeinere Typen',
  openInOsm: 'OpenStreetMap.org',
  osmHistory: 'OpenStreetMap.org (Verlauf)',
  history: 'Verlauf',
  rawTags: 'OSM-Rohtags',
  openingHours: {
    open: 'Geöffnet',
    closed: 'Geschlossen',
    alwaysOpen: 'Rund um die Uhr geöffnet',
    allDay: '24 Stunden',
    probablyOpen: 'Wahrscheinlich geöffnet',
    noClosingTime: 'Schließzeit nicht angegeben',
    conditional: 'Bedingt',
    opens: ({ day, time }) => `öffnet ${day}um ${time}`,
    closes: ({ day, time }) => `schließt ${day}um ${time}`,
    now: ({ time }) => `Jetzt ${time}`,
    closedFrom: ({ time }) => `Geschlossen ab ${time}`,
    closedUntil: ({ time }) => `Geschlossen bis ${time}`,
    changes: ({ state, day, time }) => `${state} ab ${day}${time}`,
    inTime: ({ duration }) => `in ${duration}`,
    mayDiffer: ({ holiday }) => `${holiday} – Zeiten können abweichen`,
    holidaysUnknown: 'Feiertage sind nicht berücksichtigt.',
    schoolHolidaysUnknown: 'Schulferien sind nicht berücksichtigt.',
    regionalHolidaysUnknown: 'Regionale Feiertage sind nicht berücksichtigt.',
    localTime: ({ time, difference }) => `Ortszeit ${time} (${difference})`,
  },
  tooManyPoints: ({ limit }) =>
    `Das Ergebnis wurde auf ${limit} Objekte begrenzt.`,
  fetchingError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Laden der Objekte (POIs)', err),
  markerShape: 'Markerform',
  showAllAsLookup: 'Alle als Funde anzeigen',
};

export default de;
