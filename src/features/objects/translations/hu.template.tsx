import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { ObjectsMessages } from './ObjectsMessages.js';

const hu: DeepPartialWithRequiredObjects<ObjectsMessages> = {
  style: {
    button: 'Jelölő stílusa',
    title: 'Objektum jelölőjének stílusa',
  },
  source: 'Forrás',
  elevation: 'Magasság',
  terrain: {
    prominence: 'Prominencia',
    keyCol: 'Kulcsnyereg',
    isolation: 'Izoláció',
    showRoute: 'Út mutatása a magasabb terephez',
    hideRoute: 'Út elrejtése',
    depth: 'Nyereg mélysége',
    keyColOf: 'Kulcsnyerge ennek',
    showOnMap: 'Megjelenítés a térképen',
    route: 'Út a magasabb terephez',
    summitElevation: 'Csúcs magassága',
    saddleElevation: 'Nyereg magassága',
    fromMarker: ({ distance }) => `${distance} a jelölőtől`,
  },
  routeFetchError: ({ err }) =>
    addError(getMessages()!, 'Hiba az út lekérésekor', err),
  moreGeneralTypes: 'Általánosabb típusok',
  openInOsm: 'OpenStreetMap.org',
  osmHistory: 'OpenStreetMap.org (előzmények)',
  history: 'Előzmények',
  rawTags: 'Nyers OSM-címkék',
  openingHours: {
    open: 'Nyitva',
    closed: 'Zárva',
    alwaysOpen: 'Éjjel-nappal nyitva',
    allDay: '0–24',
    probablyOpen: 'Valószínűleg nyitva',
    noClosingTime: 'a zárás ideje nincs megadva',
    conditional: 'Feltételes',
    opens: ({ day, time }) => `nyitás: ${day}${time}`,
    closes: ({ day, time }) => `zárás: ${day}${time}`,
    now: ({ time }) => `Most ${time}`,
    closedFrom: ({ time }) => `Zárva ettől: ${time}`,
    closedUntil: ({ time }) => `Zárva eddig: ${time}`,
    changes: ({ state, day, time }) => `${state} ettől: ${day}${time}`,
    inTime: ({ duration }) => `${duration} múlva`,
    mayDiffer: ({ holiday }) => `${holiday} – a nyitvatartás eltérhet`,
    holidaysUnknown: 'A munkaszüneti napok nincsenek figyelembe véve.',
    schoolHolidaysUnknown: 'Az iskolai szünetek nincsenek figyelembe véve.',
    regionalHolidaysUnknown:
      'A regionális ünnepnapok nincsenek figyelembe véve.',
    localTime: ({ time, difference }) => `Helyi idő: ${time} (${difference})`,
  },
  lowZoomAlert: {
    message: ({ minZoom }) =>
      `Ahhoz, hogy az objektumok típusok szerint látsszanak, legalább a ${minZoom}. szintre kell nagyítani.`,
    zoom: 'Nagyítás',
  },
  fetchingError: ({ err }) =>
    addError(
      getMessages()!,
      'Hiba történt az objektumok (POI-k) beolvasásánál',
      err,
    ),
  icon: {
    pin: 'Tű',
    ring: 'Gyűrű',
    square: 'Négyzet',
  },
  tooManyForLookup: ({ count, limit }) =>
    `Túl sok objektum a találatként való megjelenítéshez (${count}, legfeljebb ${limit}). Nagyítson rá, vagy szűkítse a szűrőt.`,
  showAsLookup: 'Megjelenítés találatként',
  tooManyPoints: ({ limit }) =>
    `Az eredmény ${limit} objektumra lett korlátozva.`,
  markerShape: 'Jelölő alakja',
  showAllAsLookup: 'Összes megjelenítése találatként',
};

export default hu;
