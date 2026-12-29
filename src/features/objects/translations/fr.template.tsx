import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { ObjectsMessages } from './ObjectsMessages.js';

const fr: DeepPartialWithRequiredObjects<ObjectsMessages> = {
  elevation: 'Altitude',
  terrain: {
    prominence: 'Proéminence',
    keyCol: 'Col clé',
    isolation: 'Isolement',
    showRoute: 'Afficher le chemin vers un terrain plus haut',
    hideRoute: 'Masquer le chemin',
    depth: 'Profondeur du col',
    keyColOf: 'Col clé de',
    showOnMap: 'Afficher sur la carte',
    route: 'Chemin vers un terrain plus haut',
    summitElevation: 'Altitude du sommet',
    saddleElevation: 'Altitude du col',
    fromMarker: ({ distance }) => `à ${distance} du marqueur`,
  },
  routeFetchError: ({ err }) =>
    addError(getMessages()!, 'Erreur lors du chargement du chemin', err),
  lowZoomAlert: {
    message: ({ minZoom }) =>
      `Pour voir les objets par type, vous devez zoomer jusqu’au niveau ${minZoom} au moins.`,
    zoom: 'Zoomer',
  },
  tooManyPoints: ({ limit }) => `Le résultat a été limité à ${limit} objets.`,
  fetchingError: ({ err }) =>
    addError(
      getMessages()!,
      'Erreur lors de la récupération des objets (POI)',
      err,
    ),
  icon: {
    pin: 'Épingle',
    ring: 'Anneau',
    square: 'Carré',
  },
  style: {
    button: 'Style de marqueur',
    title: 'Style de marqueur des objets',
  },
  source: 'Source',
  moreGeneralTypes: 'Types plus généraux',
  openInOsm: 'OpenStreetMap.org',
  osmHistory: 'OpenStreetMap.org (historique)',
  history: 'Historique',
  rawTags: 'Tags OSM bruts',
  openingHours: {
    open: 'Ouvert',
    closed: 'Fermé',
    alwaysOpen: 'Ouvert 24h/24, 7j/7',
    allDay: '24h/24',
    probablyOpen: 'Probablement ouvert',
    noClosingTime: 'heure de fermeture non indiquée',
    conditional: 'Sous condition',
    opens: ({ day, time }) => `ouvre ${day}à ${time}`,
    closes: ({ day, time }) => `ferme ${day}à ${time}`,
    now: ({ time }) => `Maintenant ${time}`,
    closedFrom: ({ time }) => `Fermé à partir de ${time}`,
    closedUntil: ({ time }) => `Fermé jusqu’à ${time}`,
    changes: ({ state, day, time }) => `${state} à partir de ${day}${time}`,
    inTime: ({ duration }) => `dans ${duration}`,
    mayDiffer: ({ holiday }) => `${holiday} – les horaires peuvent varier`,
    holidaysUnknown: 'Les jours fériés ne sont pas pris en compte.',
    schoolHolidaysUnknown:
      'Les vacances scolaires ne sont pas prises en compte.',
    regionalHolidaysUnknown:
      'Les jours fériés régionaux ne sont pas pris en compte.',
    localTime: ({ time, difference }) => `Heure locale ${time} (${difference})`,
  },
  markerShape: 'Forme du marqueur',
  tooManyForLookup: ({ count, limit }) =>
    `Trop d'objets à afficher comme résultats (${count}, au maximum ${limit}). Zoomez ou restreignez le filtre.`,
  showAsLookup: 'Afficher comme Résultat',
  showAllAsLookup: 'Afficher tout comme Résultat',
};

export default fr;
