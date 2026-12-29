import { getMessages } from '@features/l10n/messagesStore.js';
import { addError } from '@/translations/messagesInterface.js';
import type { ObjectsMessages } from './ObjectsMessages.js';

const en: ObjectsMessages = {
  source: 'Source',
  elevation: 'Elevation',
  terrain: {
    prominence: 'Prominence',
    keyCol: 'Key col',
    isolation: 'Isolation',
    showRoute: 'Show route to higher ground',
    hideRoute: 'Hide route',
    depth: 'Saddle depth',
    keyColOf: 'Key col of',
    showOnMap: 'Show on map',
    route: 'Route to higher ground',
    summitElevation: 'Summit elevation',
    saddleElevation: 'Saddle elevation',
    fromMarker: ({ distance }) => `${distance} from the marker`,
  },
  routeFetchError: ({ err }) =>
    addError(getMessages()!, 'Error fetching the route', err),
  moreGeneralTypes: 'More general types',
  openInOsm: 'OpenStreetMap.org',
  osmHistory: 'OpenStreetMap.org (history)',
  history: 'History',
  rawTags: 'Raw OSM tags',
  openingHours: {
    open: 'Open',
    closed: 'Closed',
    alwaysOpen: 'Open 24/7',
    allDay: '24 hours',
    probablyOpen: 'Probably open',
    noClosingTime: 'closing time not given',
    conditional: 'Conditional',
    opens: ({ day, time }) => `opens ${day}at ${time}`,
    closes: ({ day, time }) => `closes ${day}at ${time}`,
    now: ({ time }) => `Now ${time}`,
    closedFrom: ({ time }) => `Closed from ${time}`,
    closedUntil: ({ time }) => `Closed until ${time}`,
    changes: ({ state, day, time }) => `${state} from ${day}${time}`,
    inTime: ({ duration }) => `in ${duration}`,
    mayDiffer: ({ holiday }) => `${holiday} – hours may differ`,
    holidaysUnknown: 'Public holidays are not taken into account.',
    schoolHolidaysUnknown: 'School holidays are not taken into account.',
    regionalHolidaysUnknown: 'Regional holidays are not taken into account.',
    localTime: ({ time, difference }) => `Local time ${time} (${difference})`,
  },
  lowZoomAlert: {
    message: ({ minZoom }) =>
      `To see objects by their type, you need to zoom in to at least level ${minZoom}.`,
    zoom: 'Zoom-in',
  },
  tooManyPoints: ({ limit }) => `Result was limited to ${limit} objects.`,
  fetchingError: ({ err }) =>
    addError(getMessages()!, 'Error fetching objects (POIs)', err),
  markerShape: 'Marker shape',
  icon: {
    pin: 'Pin',
    ring: 'Ring',
    square: 'Square',
  },
  tooManyForLookup: ({ count, limit }) =>
    `Too many objects to show as lookups (${count}, at most ${limit}). Zoom in or narrow the filter.`,
  showAsLookup: 'Show as Lookup',
  showAllAsLookup: 'Show all as Lookup',
  style: {
    button: 'Marker style',
    title: 'Object marker style',
  },
};

export default en;
