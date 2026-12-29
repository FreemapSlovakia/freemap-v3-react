import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { ObjectsMessages } from './ObjectsMessages.js';

const cs: DeepPartialWithRequiredObjects<ObjectsMessages> = {
  style: {
    button: 'Styl značky',
    title: 'Styl značky objektu',
  },
  source: 'Zdroj',
  elevation: 'Nadmořská výška',
  terrain: {
    prominence: 'Prominence',
    keyCol: 'Klíčové sedlo',
    isolation: 'Izolace',
    showRoute: 'Zobrazit cestu k vyššímu terénu',
    hideRoute: 'Skrýt cestu',
    depth: 'Hloubka sedla',
    keyColOf: 'Klíčové sedlo vrcholu',
    showOnMap: 'Zobrazit na mapě',
    route: 'Cesta k vyššímu terénu',
    summitElevation: 'Výška vrcholu',
    saddleElevation: 'Výška sedla',
    fromMarker: ({ distance }) => `${distance} od značky`,
  },
  routeFetchError: ({ err }) =>
    addError(getMessages()!, 'Chyba při získávání cesty', err),
  moreGeneralTypes: 'Obecnější typy',
  openInOsm: 'OpenStreetMap.org',
  osmHistory: 'OpenStreetMap.org (historie)',
  history: 'Historie',
  rawTags: 'Surové OSM tagy',
  openingHours: {
    open: 'Otevřeno',
    closed: 'Zavřeno',
    alwaysOpen: 'Otevřeno nonstop',
    allDay: 'nonstop',
    probablyOpen: 'Zřejmě otevřeno',
    noClosingTime: 'čas zavření není uveden',
    conditional: 'Podmíněně',
    opens: ({ day, time }) => `otevírá ${day}v ${time}`,
    closes: ({ day, time }) => `zavírá ${day}v ${time}`,
    now: ({ time }) => `Teď ${time}`,
    closedFrom: ({ time }) => `Zavřeno od ${time}`,
    closedUntil: ({ time }) => `Zavřeno do ${time}`,
    changes: ({ state, day, time }) => `${state} od ${day}${time}`,
    inTime: ({ duration }) => `za ${duration}`,
    mayDiffer: ({ holiday }) => `${holiday} – hodiny se mohou lišit`,
    holidaysUnknown: 'Státní svátky nejsou zohledněny.',
    schoolHolidaysUnknown: 'Školní prázdniny nejsou zohledněny.',
    regionalHolidaysUnknown: 'Regionální svátky nejsou zohledněny.',
    localTime: ({ time, difference }) => `Místní čas ${time} (${difference})`,
  },
  lowZoomAlert: {
    message: ({ minZoom }) =>
      `Vyhledávání míst je možné až od přiblížení úrovně ${minZoom}.`,
    zoom: 'Přiblíž',
  },
  tooManyPoints: ({ limit }) => `Výsledek byl omezen na ${limit} objektů.`,
  fetchingError: ({ err }) =>
    addError(getMessages()!, 'Nastala chyba při získávání objektů', err),
  icon: {
    pin: 'Špendlík',
    ring: 'Kruhová',
    square: 'Čtvercová',
  },
  tooManyForLookup: ({ count, limit }) =>
    `Příliš mnoho objektů pro zobrazení jako nálezy (${count}, nejvýše ${limit}). Přibližte mapu nebo zužte filtr.`,
  showAsLookup: 'Zobrazit jako Nález',
  markerShape: 'Tvar značky',
  showAllAsLookup: 'Zobrazit vše jako Nález',
};

export default cs;
