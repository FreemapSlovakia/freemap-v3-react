import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { GpsRecorderMessages } from './GpsRecorderMessages.js';

const es: DeepPartialWithRequiredObjects<GpsRecorderMessages> = {
  record: 'Grabar',
  pause: 'Pausar',
  stop: 'Finalizar',
  connect: 'Conectar',
  install: 'Instalar el grabador',
  update: 'Actualizar el grabador',
  delete: 'Eliminar la grabación',
  settings: 'Configuración de grabación',
  details: 'Detalles de la grabación',
  pinHint:
    'Los valores marcados también se muestran en la barra de herramientas.',
  state: {
    recording: 'Grabando',
    stopped: 'Detenido',
    unknown: 'Sin conexión con el grabador',
  },
  connection: {
    connecting: 'Conectando con el grabador…',
    syncing: 'Obteniendo el track…',
    live: 'En directo',
    reconnecting: 'Reconectando…',
    offline: 'Sin vista en directo',
  },
  stats: {
    distance: 'Distancia',
    duration: 'Duración',
    elevation: 'Altitud',
    ascent: 'Ascenso',
    speed: 'Velocidad',
    avgSpeed: 'Velocidad media',
    accuracy: 'Precisión',
    satellites: 'Satélites',
    points: 'Puntos',
    segments: 'Segmentos',
    lastFix: 'Última posición',
  },
  stopModal: {
    title: '¿Finalizar la grabación?',
    runningMessage: ({ tool }) => (
      <>
        La grabación sigue en curso. Al finalizarla, se detiene y el track pasa
        a <b>{tool}</b>. El grabador no conserva nada, así que la próxima
        grabación empezará un track nuevo.
      </>
    ),
    stoppedMessage: ({ tool }) => (
      <>
        El track pasa a <b>{tool}</b> y el grabador no conserva nada, así que la
        próxima grabación empezará un track nuevo.
      </>
    ),
    confirm: 'Finalizar',
  },
  deleteModal: {
    title: '¿Eliminar la grabación?',
    message:
      'El grabador descarta todo su track. Esta acción no se puede deshacer. ' +
      'Si desea conservarlo, finalice la grabación en su lugar.',
    confirm: 'Eliminar',
  },
  setup: {
    summary: ({ items }) => (
      <>
        Es posible que el grabador no aguante una grabación larga:
        <ul className="mb-0 ps-4">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </>
    ),
    permissionFine: 'La ubicación precisa no está permitida.',
    permissionBackground:
      'La ubicación en segundo plano no está permitida, así que la grabación se ' +
      'detiene cuando la aplicación no está en primer plano.',
    permissionNotifications:
      'Las notificaciones no están permitidas, así que Android puede detener el servicio de grabación.',
    battery:
      'El grabador está sujeto a la optimización de batería, así que Android puede detenerlo.',
    oem: ({ vendor }) =>
      `Los dispositivos ${vendor} restringen las aplicaciones en segundo plano más allá ` +
      `de las reglas de Android, y no consta que se haya completado el paso del grabador para ello.`,
    open: 'Abrir el grabador',
  },
  errors: {
    unreachable:
      'El grabador no respondió; es posible que no esté en funcionamiento.',
    lnaDenied:
      'El navegador denegó el acceso a la red local, así que la vista en directo ' +
      'no está disponible. La grabación en sí no se ve afectada.',
    setupNeeded:
      'El grabador aún no puede grabar: ábralo y conceda lo que solicita.',
    recording: 'Detenga la grabación antes de eliminar su track.',
    incomplete:
      'Parte de la grabación aún no ha llegado a esta página, así que no se ha ' +
      'tomado ni eliminado nada. Vuelva a conectar y finalice de nuevo.',
    notStored:
      'La grabación no se pudo guardar en este navegador, así que se ha dejado en ' +
      'el grabador. Está en sus tracks: expórtela o guárdela desde allí.',
    notPersisted:
      'Este navegador no garantiza conservar su almacenamiento, así que la grabación ' +
      'se ha dejado en el grabador. Está en sus tracks: expórtela o guárdela y ' +
      'después elimine la grabación.',
    needsForeground:
      'Android no permitió que el grabador se iniciara en segundo plano. Ábralo ' +
      'e inicie la grabación allí, o permita que funcione sin restricciones de ' +
      'batería para poder iniciarlo desde aquí.',
    outdated: 'El grabador es demasiado antiguo para esta versión del mapa.',
    http: 'El grabador respondió con un error.',
    protocol: 'El grabador respondió algo inesperado.',
    unknown: 'Falló la comunicación con el grabador.',
  },
  settingsModal: {
    title: 'Configuración de grabación',
    recorderSection: 'Qué se graba',
    recorderIntro:
      'El grabador los aplica al iniciar una grabación, así que cambiarlos no ' +
      'afecta a una grabación ya en curso.',
    intervalMs: 'Tiempo entre posiciones',
    minDistanceM: 'Distancia mínima entre posiciones',
    maxAccuracyM: 'Descartar posiciones con precisión peor que',
    maxAccuracyOff: 'Conservar todas las posiciones',
    source: 'Fuente de posición',
    sourceGps: 'Receptor GPS',
    sourceFused: 'Combinada (GPS, wifi y sensores)',
    sourceHint:
      'El receptor mide la altitud en cada posición; la fuente combinada sitúa ' +
      'mejor entre edificios y bajo los árboles, pero repite la misma altitud ' +
      'durante varios segundos seguidos.',
    priority: 'Precisión',
    priorityHigh: 'Máxima (GPS, más batería)',
    priorityBalanced: 'Equilibrada',
    priorityLow: 'Baja (menos batería)',
    priorityFusedOnly: 'Solo se aplica a la fuente combinada.',
    displaySection: 'Visualización',
    splitGapS: 'Empezar un segmento nuevo tras una interrupción de',
    splitGapOff: 'No dividir nunca',
    splitGapHint:
      'Una pausa más larga que esto se dibuja y exporta como un hueco en lugar ' +
      'de una línea recta que la cruce.',
    feedLocation: 'Usar la grabación para “Mostrar mi ubicación”',
    feedLocationHint:
      'Durante la grabación, “Mostrar mi ubicación” muestra las posiciones ' +
      'grabadas en lugar de que el navegador siga el GPS por separado.',
    keepScreenAwake: 'Mantener la pantalla encendida durante la grabación',
  },
};

export default es;
