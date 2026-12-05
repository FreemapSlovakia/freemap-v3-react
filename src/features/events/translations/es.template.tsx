import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { EventsMessages } from './EventsMessages.js';

const es: DeepPartialWithRequiredObjects<EventsMessages> = {
  noEvents: 'No se han encontrado eventos',
  mapEvents: 'Eventos con este mapa',
  fetchListError: ({ err }) =>
    addError(getMessages()!, 'Error al cargar los eventos', err),
  saveError: ({ err }) =>
    addError(getMessages()!, 'Error al guardar el evento', err),
  coverError: ({ err }) =>
    addError(
      getMessages()!,
      'El evento se ha guardado, pero no su imagen de portada',
      err,
    ),
  replaceMapError: ({ err }) =>
    addError(
      getMessages()!,
      'Error al reemplazar el mapa del evento, por lo que el evento tampoco se ha guardado',
      err,
    ),
  newMapError: ({ err }) =>
    addError(
      getMessages()!,
      'Error al guardar el nuevo mapa, por lo que el evento tampoco se ha guardado',
      err,
    ),
  deleteError: ({ err }) =>
    addError(getMessages()!, 'Error al eliminar el evento', err),
  participationError: ({ err }) =>
    addError(getMessages()!, 'Error al guardar su participación', err),
  savedFilterError: ({ err }) =>
    addError(getMessages()!, 'Error al guardar el filtro', err),
  savedFiltersFull: () => 'Se pueden guardar como máximo 20 filtros.',
  loginToParticipate:
    'Inicie sesión para indicar que le interesa o que asistirá.',
  difficulty: {
    easy: 'Fácil',
    moderate: 'Moderada',
    demanding: 'Exigente',
    expert: 'Experto',
  },
  activity: {
    foot: 'Paseo',
    hiking: 'Senderismo',
    'nordic-walking': 'Marcha nórdica',
    running: 'Carrera a pie',
    orienteering: 'Orientación',
    bike: 'Cicloturismo',
    ebike: 'Bicicleta eléctrica',
    gravelbike: 'Bicicleta gravel',
    mtb: 'Bicicleta de montaña',
    'mtb-gravity': 'Enduro / descenso',
    racingbike: 'Bicicleta de carretera',
    'kick-scooter': 'Patinete',
    'ski-downhill': 'Esquí alpino',
    'ski-xc': 'Esquí de fondo',
    'ski-touring': 'Esquí de travesía',
    'ski-backcountry': 'Esquí nórdico fuera de pista',
    snowshoeing: 'Raquetas de nieve',
    'inline-skating': 'Patinaje en línea',
    'ice-skating': 'Patinaje sobre hielo',
    swimming: 'Natación en aguas abiertas',
    paddling: 'Kayak / canoa',
    climbing: 'Escalada / vía ferrata',
    caving: 'Espeleología',
    paragliding: 'Parapente',
    'horse-riding': 'Equitación',
    geocaching: 'Geocaching',
    motorcycle: 'Motocicleta',
  },
  notSaid: 'No indicado',
  any: 'Cualquiera',
  form: {
    newEvent: 'Nuevo evento',
    editEvent: 'Editar evento',
    organizer: 'Organizador',
    organizerPlaceholder: 'Usted — o escriba el nombre de un usuario',
    organizerHint:
      'El evento se introduce en nombre de su organizador: una cuenta existente o un nombre nuevo, que pasa a ser un organizador sin inicio de sesión.',
    onlyOrganizer: 'Solo el organizador del evento puede modificarlo.',
    unavailable:
      'No se puede cargar este evento; es posible que se haya eliminado.',
    title: 'Título',
    description: 'Descripción',
    contactHint:
      'Indique cómo contactarle: un número de teléfono, un correo electrónico o un grupo de chat.',
    cover: 'Imagen de portada',
    coverTooLarge: 'La imagen supera los 20 MB.',
    start: 'Inicio',
    end: 'Fin',
    endHint: 'Sin fin indicado, el evento dura hasta el final del día.',
    endBeforeStart: 'El fin es anterior al inicio.',
    dateOnly: 'Solo fechas, sin hora',
    linkedMap: 'Mapa vinculado',
    noMap: 'Ninguno',
    newMapFromContent: 'Nuevo mapa a partir del contenido actual',
    replaceMapFromContent: 'Reemplazar el mapa por el contenido actual',
    noTripStats:
      'El mapa no tiene ninguna ruta ni líneas de las que obtener los datos de la salida.',
    unsavedTitle: 'Cambios sin guardar',
    unsavedMessage: ({ name }) =>
      `El mapa abierto “${name}” tiene cambios sin guardar. ¿Guardarlos y vincular el mapa, o guardar el contenido como un mapa nuevo?`,
    saveOpenMap: ({ name }) => `Guardar “${name}”`,
    newMap: 'Nuevo mapa',
    startPoint: 'Punto de partida',
    setLocation: 'Establecer la ubicación',
    transport: 'Actividad',
    moreActivities: 'Más',
    fewerActivities: 'Menos',
    difficulty: 'Dificultad',
    dogs: 'Perros',
    dogsWelcome: 'Bienvenidos',
    dogsNotAllowed: 'No permitidos',
    children: 'Niños',
    childrenSuitable: 'Apto',
    childrenNotSuitable: 'No apto',
    length: 'Longitud',
    duration: 'Duración',
    ascent: 'Desnivel positivo',
    descent: 'Desnivel negativo',
  },
  filter: {
    title: 'Filtro de eventos',
    date: 'Fecha',
    dateHint:
      'Sin fecha de inicio, solo se muestran los eventos que aún no han terminado.',
    periods: {
      dates: 'Intervalo',
      '1w': '1 semana',
      '2w': '2 semanas',
      '1m': '1 mes',
      '3m': '3 meses',
    },
    near: 'Cerca de',
    anywhere: 'En cualquier lugar',
    within: 'en un radio de',
    myLocation: 'Mi ubicación',
    dogsWelcome: 'Se admiten perros',
    childrenSuitable: 'Apto para niños',
    from: 'desde',
    to: 'hasta',
    unsaid: 'Incluir los eventos que no lo indican',
    unsaidHint:
      'Actividad, dificultad, longitud, duración y desnivel positivo: también se muestran los eventos que no los indican.',
    origin: 'Origen',
    originHint:
      'Los eventos importados se toman automáticamente de los calendarios de organizaciones como clubes de senderismo. Sus organizadores no los siguen aquí; para los detalles y los cambios, consulte la fuente enlazada en la descripción. Los eventos introducidos aquí los añaden sus propios organizadores.',
    own: 'Introducidos aquí',
    imported: 'Importados',
  },
  card: {
    dogsWelcome: 'Se admiten perros',
    noDogs: 'Sin perros',
    children: 'Apto para niños',
    noChildren: 'No apto para niños',
    importedNote: ({ source }) => (
      <>
        Este evento se ha importado del calendario {source}; ni su organizador
        ni la mayoría de sus participantes lo siguen aquí ni leen su discusión.
        Para contactar, consulte la página de origen enlazada al final de la
        descripción.
      </>
    ),
  },
  list: {
    search: 'Buscar en los títulos',
    inView: 'Solo los de la vista actual',
    noMatch: 'Ningún evento cumple los criterios.',
    sorts: {
      date: 'Por fecha',
      title: 'Por título',
      lengthAsc: 'Más cortos primero',
      lengthDesc: 'Más largos primero',
      ascentAsc: 'Menor desnivel primero',
      ascentDesc: 'Mayor desnivel primero',
      durationAsc: 'Menor duración primero',
      durationDesc: 'Mayor duración primero',
      nearMap: 'Más cercanos al centro del mapa',
      nearHome: 'Más cercanos a mis lugares',
      nearPlace: 'Más cercanos al lugar del filtro',
      interestedDesc: 'Más interesados primero',
      goingDesc: 'Más asistentes primero',
    },
    show: 'Mostrado en las filas',
    interestedCount: 'Interesados',
    goingCount: 'Asistentes',
    distanceFrom: {
      nearMap: 'Distancia desde el centro del mapa',
      nearHome: 'Distancia desde el más cercano de mis lugares',
      nearPlace: 'Distancia desde el lugar del filtro',
    },
  },
  selection: {
    discussion: 'Discusión',
    backToEvents: 'Volver a los eventos',
    interested: 'Me interesa',
    going: 'Asistiré',
    openInNewTab: 'Abrir en una pestaña nueva',
    loadHere: 'Cargar aquí',
    deleteTitle: 'Eliminar evento',
    deleteMessage: ({ title }) =>
      `¿Eliminar el evento “${title}”? Su mapa vinculado se conserva.`,
    addToCalendar: 'Añadir al calendario',
    googleCalendar: 'Google Calendar',
    icsFile: 'Archivo de calendario (Apple, Outlook…)',
  },
  calendar: {
    title: 'Suscripción de calendario',
    intro:
      'Suscríbase desde su aplicación de calendario y los eventos aparecerán allí y se mantendrán actualizados.',
    feed: 'Eventos',
    myEvents: 'Los míos y aquellos que me interesan o a los que asistiré',
    myEventsName: 'Freemap: mis eventos',
    create: 'Crear un enlace',
    tokenNote: 'Suscripción de calendario',
    copy: 'Copiar',
    google: 'Añadir a Google Calendar',
    app: 'Abrir en la aplicación de calendario',
    secret:
      'El enlace contiene una clave de acceso: no lo comparta. La misma clave sirve para todas las opciones anteriores y puede revocarse en Cuenta › Tokens de aplicación.',
    loginRequired: 'Se puede crear un enlace tras iniciar sesión.',
  },
  picking: {
    startPoint: 'Seleccione el punto de partida',
    place: 'Seleccione un lugar',
  },
  savedFilters: {
    savedFilter: 'Filtro guardado',
    dontSave: '— no guardar',
    newFilter: 'Nuevo filtro guardado',
    name: 'Nombre',
    notify:
      'Recibir por correo electrónico los eventos que cumplan este filtro',
    saveAndApply: 'Guardar y aplicar',
    datesWarning:
      'Las fechas fijas no se guardan: el filtro guardado abarca todos los próximos eventos. Para conservar un intervalo, elija un periodo.',
    delete: 'Eliminar',
    deleteTitle: 'Eliminar filtro guardado',
    deleteMessage: ({ name }) => `¿Eliminar el filtro guardado “${name}”?`,
  },
  menu: {
    filter: 'Filtro',
    clearFilter: 'Borrar filtro',
    newEvent: 'Nuevo evento',
    calendar: 'Suscripción de calendario',
  },
  colorize: {
    by: 'Colorear según',
    none: 'Ninguno',
    legend: 'Leyenda',
    modes: {
      when: 'Fecha',
      mine: 'Míos y de otros',
      transport: 'Actividad',
      distance: 'Longitud',
      duration: 'Duración',
      ascent: 'Desnivel positivo',
      difficulty: 'Dificultad',
      dogs: 'Perros',
      children: 'Niños',
    },
    ended: 'Terminado',
    happening: 'En curso',
    several: 'Varios',
    days: 'días',
    mine: {
      mine: 'Míos',
      going: 'Asistiré',
      interested: 'Me interesa',
      others: 'Otros',
    },
    yes: 'Sí',
    no: 'No',
  },
};

export default es;
