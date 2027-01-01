import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { RoutePlannerMessages } from './RoutePlannerMessages.js';

const es: DeepPartialWithRequiredObjects<RoutePlannerMessages> = {
  transportScope: {
    title: 'Aplicar a',
    route: 'Toda la ruta',
    lastSection: 'Última parte',
    next: 'Nuevos segmentos',
    leg: 'Este segmento',
    section: 'Toda la parte',
    sameTransport: 'Mismo transporte',
  },
  leg: 'Tramo de la ruta',
  manualTooltip: 'Conectar el segmento siguiente con una línea recta',
  ghParams: {
    tripParameters: 'Parámetros del viaje',
    seed: 'Semilla aleatoria',
    distance: 'Distancia aproximada',
    isochroneParameters: 'Parámetros de isócronas',
    buckets: 'Intervalos',
    timeLimit: 'Límite de tiempo',
    distanceLimit: 'Límite de distancia',
    reverseFlow: 'Viajar hacia el punto',
    reverseFlowHint:
      'Los anillos muestran entonces desde dónde puede empezar un viaje hasta este punto; sin marcar, dónde puede terminar un viaje que sale de él. Las calles de sentido único y las restricciones de giro marcan la diferencia.',
  },
  milestones: 'Hitos kilométricos',
  milestonesOff: 'Desactivado',
  recompute: 'Recalcular la ruta',
  maxAlternatives: 'Máximo de rutas ofrecidas',
  style: {
    menuItem: 'Estilo de la ruta',
    title: 'Estilo de la ruta',
    lineWidth: 'Grosor de la línea',
    lineOpacity: 'Opacidad de la línea',
    markerOpacity: 'Opacidad de los marcadores',
  },
  optimize: {
    label: 'Optimizar el orden',
    fixedStart: 'Mantener fijo el inicio',
    fixedStartEnd: 'Mantener fijos el inicio y el final',
    roundtrip: 'Circular (volver al inicio)',
    free: 'Libre (reordenar todo)',
  },
  start: 'Inicio',
  finish: 'Final',
  stop: 'Parada',
  swap: 'Intercambiar inicio y final',
  menu: {
    addPoint: 'Continuar hasta aquí',
    addPointBy: 'Continuar hasta aquí con el transporte elegido',
    straightLine: 'En línea recta hasta aquí',
    end: 'Terminar aquí',
    setStart: 'Establecer como inicio',
    deletePoint: 'Eliminar el punto',
    insertPoint: 'Insertar un punto de la ruta aquí',
  },
  point: {
    point: 'Punto de la ruta',
    pick: 'Seleccionar en el mapa',
    inactive: 'Inactivo',
    current: 'Su posición',
    fromStart: 'Posición de inicio',
    fromFinish: 'Posición final',
  },
  itinerary: {
    title: 'Itinerario',
    button: 'Detalles de la ruta',
    weather: 'Tiempo',
    noDeparture:
      'Establezca una hora de salida para ver el tiempo a lo largo de la ruta.',
  },
  turnByTurn: {
    label: 'Indicaciones paso a paso',
    maneuvers: {
      depart: 'Salir',
      continue: 'Continuar',
      straight: 'Seguir recto',
      left: 'Girar a la izquierda',
      right: 'Girar a la derecha',
      slightLeft: 'Girar ligeramente a la izquierda',
      slightRight: 'Girar ligeramente a la derecha',
      sharpLeft: 'Girar bruscamente a la izquierda',
      sharpRight: 'Girar bruscamente a la derecha',
      uturn: 'Dar la vuelta',
      keepLeft: 'Mantenerse a la izquierda',
      keepRight: 'Mantenerse a la derecha',
      merge: 'Incorporarse',
      rampOn: 'Tomar la rampa',
      rampOff: 'Tomar la salida',
      roundabout: 'Entrar en la rotonda',
      exitRoundabout: 'Salir de la rotonda',
    },
  },
  shaping: {
    label: 'Punto de paso',
    hint: 'Solo orienta la ruta: sin número, parada ni hora.',
    turnsBack: 'La ruta da la vuelta aquí.',
    transportChanges: 'No donde cambia el medio de transporte.',
  },
  waypointStop: {
    label: 'Parada',
    none: 'Sin parada',
    pause: 'Pausa',
    overnight: 'Pernoctación',
    minutes: 'min',
    continueAt: 'Continuar a las',
    nights: 'Noches',
  },
  transportType: {
    car: 'Coche',
    car4wd: 'Coche (4×4)',
    carnotoll: 'Coche (sin peajes)',
    bike: 'Bicicleta',
    ebike: 'Bicicleta eléctrica',
    gravelbike: 'Bicicleta de gravel',
    foot: 'A pie',
    stroller: 'Carrito / silla de ruedas',
    hiking: 'Senderismo',
    easyhike: 'Senderismo fácil',
    mtb: 'Bicicleta de montaña',
    racingbike: 'Bicicleta de carretera',
    motorcycle: 'Motocicleta',
    manual: 'Línea recta',
  },
  transportTypeLabel: 'Medio de transporte',
  development: 'en desarrollo',
  mode: {
    route: 'En orden',
    trip: 'Visitar lugares',
    roundtrip: 'Visitar lugares (circular)',
    'routndtrip-gh': 'Circular',
    isochrone: 'Isócronas',
  },
  modeLabel: 'Modo de planificación',
  alternative: 'Alternativa',
  isochroneRing: 'Isócrona',
  distance: ({ value, diff }) => (
    <>
      Distancia:{' '}
      <b>
        {value}
        {diff ? ` (+ ${diff})` : ''}
      </b>
    </>
  ),
  elevation: ({ value }) => (
    <>
      Altitud: <b>{value}</b>
    </>
  ),
  climb: ({ value, diff }) => (
    <>
      Desnivel:{' '}
      <b>
        {value}
        {diff ? ` (+ ${diff})` : ''}
      </b>
    </>
  ),
  tolled: ({ value }) => (
    <>
      Carreteras de peaje: <b>{value}</b>
    </>
  ),
  withStops: ({ duration }) => (
    <>
      Con paradas: <b>{duration}</b>
    </>
  ),
  arrival: ({ time }) => (
    <>
      Llegada: <b>{time}</b>
    </>
  ),
  passing: ({ time }) => (
    <>
      Hora de paso: <b>{time}</b>
    </>
  ),
  departure: ({ time }) => (
    <>
      Salida: <b>{time}</b>
    </>
  ),
  departureLabel: 'Salida',
  departureOff: 'Sin establecer',
  departureHint: 'Desactivado: sin horas ni tiempo a lo largo de la ruta.',
  departureTime: 'Hora de salida',
  sunDeparture:
    'El sol se muestra para la hora de paso por cada lugar de la ruta, contada desde la salida.',
  duration: ({ value, diff }) => (
    <>
      Duración:{' '}
      <b>
        {value}
        {diff ? ` (+ ${diff})` : ''}
      </b>
    </>
  ),
  gpsError: 'Error al obtener su ubicación actual.',
  routeNotFound:
    'No se ha encontrado ninguna ruta. Pruebe a cambiar los parámetros o a mover los puntos de la ruta.',
  isochroneTooLarge:
    'El área es demasiado grande para calcularla. Reduzca el límite de tiempo o de distancia.',
  routeOutOfArea:
    'Un punto de la ruta está fuera del área que cubre la planificación de rutas.',
  sunError: ({ err }) =>
    addError(
      getMessages()!,
      'Error al calcular el sol a lo largo de la ruta',
      err,
    ),
  fetchingError: ({ err }) =>
    addError(getMessages()!, 'Error al buscar la ruta', err),
};

export default es;
