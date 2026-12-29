import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { ObjectsMessages } from './ObjectsMessages.js';

const pl: DeepPartialWithRequiredObjects<ObjectsMessages> = {
  style: {
    button: 'Styl znacznika',
    title: 'Styl znacznika obiektu',
  },
  source: 'Źródło',
  elevation: 'Wysokość n.p.m.',
  terrain: {
    prominence: 'Wybitność',
    keyCol: 'Przełęcz kluczowa',
    isolation: 'Izolacja',
    showRoute: 'Pokaż drogę do wyższego terenu',
    hideRoute: 'Ukryj drogę',
    depth: 'Głębokość przełęczy',
    keyColOf: 'Przełęcz kluczowa szczytu',
    showOnMap: 'Pokaż na mapie',
    route: 'Droga do wyższego terenu',
    summitElevation: 'Wysokość szczytu',
    saddleElevation: 'Wysokość przełęczy',
    fromMarker: ({ distance }) => `${distance} od znacznika`,
  },
  routeFetchError: ({ err }) =>
    addError(getMessages()!, 'Błąd podczas pobierania drogi', err),
  lowZoomAlert: {
    message: ({ minZoom }) =>
      `Aby zobaczyć obiekty według ich typu, powiększ co najmniej do poziomu ${minZoom}.`,
    zoom: 'Powiększ',
  },
  icon: {
    pin: 'Pinezka',
    ring: 'Pierścień',
    square: 'Kwadrat',
  },
  moreGeneralTypes: 'Bardziej ogólne typy',
  openInOsm: 'OpenStreetMap.org',
  osmHistory: 'OpenStreetMap.org (historia)',
  history: 'Historia',
  rawTags: 'Surowe tagi OSM',
  openingHours: {
    open: 'Otwarte',
    closed: 'Zamknięte',
    alwaysOpen: 'Otwarte całodobowo',
    allDay: 'całodobowo',
    probablyOpen: 'Prawdopodobnie otwarte',
    noClosingTime: 'godzina zamknięcia nie jest podana',
    conditional: 'Warunkowo',
    opens: ({ day, time }) => `otwarcie ${day}o ${time}`,
    closes: ({ day, time }) => `zamknięcie ${day}o ${time}`,
    now: ({ time }) => `Teraz ${time}`,
    closedFrom: ({ time }) => `Zamknięte od ${time}`,
    closedUntil: ({ time }) => `Zamknięte do ${time}`,
    changes: ({ state, day, time }) => `${state} od ${day}${time}`,
    inTime: ({ duration }) => `za ${duration}`,
    mayDiffer: ({ holiday }) => `${holiday} – godziny mogą się różnić`,
    holidaysUnknown: 'Święta państwowe nie są uwzględnione.',
    schoolHolidaysUnknown: 'Ferie szkolne nie są uwzględnione.',
    regionalHolidaysUnknown: 'Święta regionalne nie są uwzględnione.',
    localTime: ({ time, difference }) => `Czas lokalny ${time} (${difference})`,
  },
  tooManyPoints: ({ limit }) =>
    `Wynik został ograniczony do ${limit} obiektów.`,
  fetchingError: ({ err }) =>
    addError(getMessages()!, 'Błąd podczas pobierania obiektów (POI)', err),
  tooManyForLookup: ({ count, limit }) =>
    `Zbyt wiele obiektów, aby pokazać je jako wyniki (${count}, najwyżej ${limit}). Przybliż mapę lub zawęź filtr.`,
  showAsLookup: 'Pokaż jako Wynik',
  markerShape: 'Kształt znacznika',
  showAllAsLookup: 'Pokaż wszystko jako Wynik',
};

export default pl;
