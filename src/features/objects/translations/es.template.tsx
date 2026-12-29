import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { ObjectsMessages } from './ObjectsMessages.js';

const es: DeepPartialWithRequiredObjects<ObjectsMessages> = {
  source: 'Fuente',
  elevation: 'Altitud',
  terrain: {
    prominence: 'Prominencia',
    keyCol: 'Collado clave',
    isolation: 'Aislamiento',
    showRoute: 'Mostrar la ruta hacia terreno más alto',
    hideRoute: 'Ocultar la ruta',
    depth: 'Profundidad del collado',
    keyColOf: 'Collado clave de',
    showOnMap: 'Mostrar en el mapa',
    route: 'Ruta hacia terreno más alto',
    summitElevation: 'Altitud de la cima',
    saddleElevation: 'Altitud del collado',
    fromMarker: ({ distance }) => `a ${distance} del marcador`,
  },
  routeFetchError: ({ err }) =>
    addError(getMessages()!, 'Error al obtener la ruta', err),
  moreGeneralTypes: 'Tipos más generales',
  openInOsm: 'OpenStreetMap.org',
  osmHistory: 'OpenStreetMap.org (historial)',
  history: 'Historial',
  rawTags: 'Etiquetas OSM sin procesar',
  openingHours: {
    open: 'Abierto',
    closed: 'Cerrado',
    alwaysOpen: 'Abierto 24/7',
    allDay: '24 horas',
    probablyOpen: 'Probablemente abierto',
    noClosingTime: 'hora de cierre no indicada',
    conditional: 'Condicional',
    opens: ({ day, time }) => `apertura: ${day}${time}`,
    closes: ({ day, time }) => `cierre: ${day}${time}`,
    now: ({ time }) => `Ahora ${time}`,
    closedFrom: ({ time }) => `Cerrado desde las ${time}`,
    closedUntil: ({ time }) => `Cerrado hasta las ${time}`,
    changes: ({ state, day, time }) => `${state} desde: ${day}${time}`,
    inTime: ({ duration }) => `en ${duration}`,
    mayDiffer: ({ holiday }) => `${holiday} – el horario puede variar`,
    holidaysUnknown: 'No se tienen en cuenta los días festivos.',
    schoolHolidaysUnknown: 'No se tienen en cuenta las vacaciones escolares.',
    regionalHolidaysUnknown: 'No se tienen en cuenta los festivos regionales.',
    localTime: ({ time, difference }) => `Hora local ${time} (${difference})`,
  },
  lowZoomAlert: {
    message: ({ minZoom }) =>
      `Para ver objetos por tipo, es necesario acercar el mapa al menos hasta el nivel ${minZoom}.`,
    zoom: 'Acercar',
  },
  tooManyPoints: ({ limit }) => `El resultado se limitó a ${limit} objetos.`,
  fetchingError: ({ err }) =>
    addError(getMessages()!, 'Error al obtener los objetos (PDI)', err),
  markerShape: 'Forma del marcador',
  icon: {
    pin: 'Chincheta',
    ring: 'Anillo',
    square: 'Cuadrado',
  },
  tooManyForLookup: ({ count, limit }) =>
    `Demasiados objetos para mostrar como resultados de búsqueda (${count}, como máximo ${limit}). Acerque el mapa o restrinja el filtro.`,
  showAsLookup: 'Mostrar como resultado de búsqueda',
  showAllAsLookup: 'Mostrar todos como resultados de búsqueda',
  style: {
    button: 'Estilo del marcador',
    title: 'Estilo del marcador de objetos',
  },
};

export default es;
