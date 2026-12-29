import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { ObjectsMessages } from './ObjectsMessages.js';

const sk: DeepPartialWithRequiredObjects<ObjectsMessages> = {
  source: 'Zdroj',
  elevation: 'Nadmorská výška',
  terrain: {
    prominence: 'Prominencia',
    keyCol: 'Kľúčové sedlo',
    isolation: 'Izolácia',
    showRoute: 'Zobraziť cestu k vyššiemu terénu',
    hideRoute: 'Skryť cestu',
    depth: 'Hĺbka sedla',
    keyColOf: 'Kľúčové sedlo vrcholu',
    showOnMap: 'Zobraziť na mape',
    route: 'Cesta k vyššiemu terénu',
    summitElevation: 'Výška vrcholu',
    saddleElevation: 'Výška sedla',
    fromMarker: ({ distance }) => `${distance} od značky`,
  },
  routeFetchError: ({ err }) =>
    addError(getMessages()!, 'Nastala chyba pri získavaní cesty', err),
  moreGeneralTypes: 'Všeobecnejšie typy',
  openInOsm: 'OpenStreetMap.org',
  osmHistory: 'OpenStreetMap.org (história)',
  history: 'História',
  rawTags: 'Surové OSM značky',
  openingHours: {
    open: 'Otvorené',
    closed: 'Zatvorené',
    alwaysOpen: 'Otvorené nonstop',
    allDay: 'nonstop',
    probablyOpen: 'Zrejme otvorené',
    noClosingTime: 'čas zatvorenia nie je uvedený',
    conditional: 'Podmienečne',
    opens: ({ day, time }) => `otvára ${day}o ${time}`,
    closes: ({ day, time }) => `zatvára ${day}o ${time}`,
    now: ({ time }) => `Teraz ${time}`,
    closedFrom: ({ time }) => `Zatvorené od ${time}`,
    closedUntil: ({ time }) => `Zatvorené do ${time}`,
    changes: ({ state, day, time }) => `${state} od ${day}${time}`,
    inTime: ({ duration }) => `o ${duration}`,
    mayDiffer: ({ holiday }) => `${holiday} – hodiny sa môžu líšiť`,
    holidaysUnknown: 'Štátne sviatky nie sú zohľadnené.',
    schoolHolidaysUnknown: 'Školské prázdniny nie sú zohľadnené.',
    regionalHolidaysUnknown: 'Regionálne sviatky nie sú zohľadnené.',
    localTime: ({ time, difference }) => `Miestny čas ${time} (${difference})`,
  },
  lowZoomAlert: {
    message: ({ minZoom }) =>
      `Vyhľadávanie miest je možné až od priblíženia úrovne ${minZoom}.`,
    zoom: 'Priblíž',
  },
  tooManyPoints: ({ limit }) => `Výsledok bol obmedzený na ${limit} objektov.`,
  fetchingError: ({ err }) =>
    addError(getMessages()!, 'Nastala chyba pri získavaní objektov', err),
  markerShape: 'Tvar značky',
  icon: {
    pin: 'Špendlík',
    ring: 'Okrúhla',
    square: 'Štvorcová',
  },
  tooManyForLookup: ({ count, limit }) =>
    `Priveľa objektov na zobrazenie ako nálezy (${count}, najviac ${limit}). Priblížte mapu alebo zúžte filter.`,
  showAsLookup: 'Zobraziť ako Nález',
  style: {
    button: 'Štýl značky',
    title: 'Štýl značky objektu',
  },
  showAllAsLookup: 'Zobraziť všetko ako Nález',
};

export default sk;
