import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { ObjectsMessages } from './ObjectsMessages.js';

const sl: DeepPartialWithRequiredObjects<ObjectsMessages> = {
  source: 'Vir',
  elevation: 'Nadmorska višina',
  terrain: {
    prominence: 'Prominenca',
    keyCol: 'Ključno sedlo',
    isolation: 'Izolacija',
    showRoute: 'Prikaži pot do višjega terena',
    hideRoute: 'Skrij pot',
    depth: 'Globina sedla',
    keyColOf: 'Ključno sedlo vrha',
    showOnMap: 'Prikaži na zemljevidu',
    route: 'Pot do višjega terena',
    summitElevation: 'Višina vrha',
    saddleElevation: 'Višina sedla',
    fromMarker: ({ distance }) => `${distance} od oznake`,
  },
  routeFetchError: ({ err }) =>
    addError(getMessages()!, 'Napaka pri pridobivanju poti', err),
  moreGeneralTypes: 'Splošnejše vrste',
  openInOsm: 'OpenStreetMap.org',
  osmHistory: 'OpenStreetMap.org (zgodovina)',
  history: 'Zgodovina',
  rawTags: 'Surove oznake OSM',
  openingHours: {
    open: 'Odprto',
    closed: 'Zaprto',
    alwaysOpen: 'Odprto 24/7',
    allDay: '24 ur',
    probablyOpen: 'Verjetno odprto',
    noClosingTime: 'čas zaprtja ni naveden',
    conditional: 'Pogojno',
    opens: ({ day, time }) => `odpre se ${day}ob ${time}`,
    closes: ({ day, time }) => `zapre se ${day}ob ${time}`,
    now: ({ time }) => `Zdaj ${time}`,
    closedFrom: ({ time }) => `Zaprto od ${time}`,
    closedUntil: ({ time }) => `Zaprto do ${time}`,
    changes: ({ state, day, time }) => `${state} od ${day}${time}`,
    inTime: ({ duration }) => `čez ${duration}`,
    mayDiffer: ({ holiday }) => `${holiday} – odpiralni čas se lahko razlikuje`,
    holidaysUnknown: 'Državni prazniki niso upoštevani.',
    schoolHolidaysUnknown: 'Šolske počitnice niso upoštevane.',
    regionalHolidaysUnknown: 'Regionalni prazniki niso upoštevani.',
    localTime: ({ time, difference }) => `Lokalni čas ${time} (${difference})`,
  },
  lowZoomAlert: {
    message: ({ minZoom }) =>
      `Za prikaz objektov po njihovem tipu morate povečati vsaj na raven ${minZoom}.`,
    zoom: 'Približaj',
  },
  tooManyPoints: ({ limit }) => `Rezultat je bil omejen na ${limit} objektov.`,
  fetchingError: ({ err }) =>
    addError(getMessages()!, 'Napaka pri pridobivanju objektov', err),
  markerShape: 'Oblika oznake',
  icon: {
    pin: 'Bucika',
    ring: 'Obroč',
    square: 'Kvadrat',
  },
  tooManyForLookup: ({ count, limit }) =>
    `Preveč objektov za prikaz kot najdbe (${count}, največ ${limit}). Približajte ali zožite filter.`,
  showAsLookup: 'Prikaži kot Najdba',
  style: {
    button: 'Slog oznake',
    title: 'Slog oznake objekta',
  },
  showAllAsLookup: 'Prikaži vse kot Najdbe',
};

export default sl;
