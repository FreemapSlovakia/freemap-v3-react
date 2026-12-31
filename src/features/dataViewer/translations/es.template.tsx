import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import { DataViewerDetails } from '../components/DataViewerDetails.js';
import type { DataViewerMessages } from './DataViewerMessages.js';

const es: DeepPartialWithRequiredObjects<DataViewerMessages> = {
  info: () => <DataViewerDetails />,
  upload: 'Importar archivo',
  unnamedTrack: ({ n, kind }) =>
    `${kind === 'track' ? 'Track grabado' : kind === 'route' ? 'Ruta planificada' : 'Línea'} ${n}`,
  simplifyAll: 'Simplificar todo',
  moreInfo: 'Más información',
  breakApart: 'Separar en partes',
  saveAsMap: 'Guardar en mis mapas',
  loginToSaveMap: 'Inicie sesión primero para guardar el track en sus mapas.',
  snapshotGone:
    'Los datos mostrados en este paso ya no se conservan en este navegador.',
  snapshotFailed:
    'No se han podido almacenar los datos en el navegador, por lo que se perderán al recargar la página. Guárdelos en sus mapas para conservarlos.',
  drawMenu: {
    continueLine: 'Continuar la línea hasta aquí',
    continueArea: 'Continuar el polígono hasta aquí',
    endLine: 'Terminar la línea aquí',
    endArea: 'Terminar el polígono aquí',
    deletePoint: 'Eliminar el punto',
    join: 'Unir con esta línea',
    splitLine: 'Dividir la línea aquí',
    deleteLine: 'Eliminar la línea',
    deleteArea: 'Eliminar el polígono',
    insertPoint: 'Insertar un punto aquí',
    cutHole: 'Empezar a dibujar un hueco aquí',
    deleteHole: 'Eliminar el hueco',
  },
  vertex: {
    menuItem: 'Datos del punto',
    latitude: 'Latitud',
    longitude: 'Longitud',
    elevation: 'Altitud',
    time: 'Hora',
    filled: ({ filled, total }) => `${filled} de ${total} puntos`,
    emptyHint:
      'Un campo vacío deja el punto sin ese valor. Los valores que tiene la línea se definen en sus Propiedades.',
    notANumber: 'Introduzca un número.',
    outOfRange: 'Fuera de rango.',
    timeOrder:
      'La hora debe estar entre las horas del punto anterior y del siguiente.',
    channels: {
      heart: 'Frecuencia cardíaca',
      cads: 'Cadencia',
      atemps: 'Temperatura del aire',
      wtemps: 'Temperatura del agua',
      depths: 'Profundidad',
      speeds: 'Velocidad',
      courses: 'Rumbo',
      bearings: 'Acimut',
      powers: 'Potencia',
      accuracies: 'Precisión',
      battery: 'Batería',
      gsmSignal: 'Señal GSM',
    },
  },
  split: {
    action: 'Dividir',
    pick: 'Haga clic en el track donde desea cortarlo',
    here: 'Dividir aquí',
  },
  move: {
    action: 'Transformar',
    move: 'Mover',
    rotate: 'Girar',
    scale: 'Redimensionar',
    byDistance: 'Mover por distancia y acimut',
    byAngle: 'Girar por ángulo',
    byPercent: 'Redimensionar por porcentaje',
    mirror: 'Reflejar',
    angle: 'Ángulo (en sentido horario)',
    size: 'Tamaño',
    apply: 'Aplicar',
    done: 'Hecho',
  },
  duplicate: 'Duplicar',
  join: {
    action: 'Unir',
    asLine: 'Unir en una sola línea',
    asSegments: 'Unir conservando los segmentos',
    pick: 'Haga clic en el track con el que unirlo',
    pickEnd: 'Seleccione el punto para unir las líneas',
    timesBroken: ({ item }) => (
      <>
        Tras esta unión, los tiempos registrados no quedarían en orden
        cronológico y la duración y la velocidad calculadas serían incorrectas.
        Pruebe a unir otros extremos, o seleccione la línea entera y use{' '}
        <i>{item}</i> en la barra de la línea seleccionada: así los tracks se
        unen en el orden correcto.
      </>
    ),
  },
  osmUpload: {
    menuItem: 'Subir traza GPS a OpenStreetMap',
    title: 'Subir traza GPS a OpenStreetMap',
    help: 'Sube los tracks cargados a su cuenta de OpenStreetMap como traza GPS, a partir de la cual los mapeadores pueden trazar caminos. Solo se suben los tracks con horas registradas, ya que OpenStreetMap no conserva nada más. Suba únicamente tracks que haya grabado usted mismo.',
    description: 'Descripción',
    tags: 'Etiquetas',
    tagsHint: 'Separadas por comas.',
    tagsInvalid:
      'OpenStreetMap no acepta . ; / ? % ni # en una etiqueta, ni etiquetas de más de 255 caracteres.',
    visibility: 'Visibilidad',
    visibilities: {
      identifiable: 'Identificable',
      public: 'Pública',
      trackable: 'Rastreable',
      private: 'Privada',
    },
    visibilityHints: {
      identifiable:
        'Se muestra en la lista de trazas con su nombre, como puntos ordenados con marcas de tiempo.',
      public:
        'Se muestra en la lista de trazas con su nombre, como puntos anónimos sin ordenar.',
      trackable:
        'Se comparte solo como puntos anónimos ordenados con marcas de tiempo.',
      private: 'Se comparte solo como puntos anónimos sin ordenar.',
    },
    upload: 'Subir',
    loginPrompt:
      'Para subir es necesario iniciar sesión con OpenStreetMap y permitir que Freemap suba trazas GPS. ¿Continuar?',
    connectPrompt:
      'Para subir es necesario que su cuenta de OpenStreetMap esté conectada a su cuenta de Freemap y autorizada para recibir trazas GPS de Freemap. Si ya tiene otra cuenta de Freemap con la que ha iniciado sesión mediante esa cuenta de OpenStreetMap, ambas cuentas se fusionarán en una. ¿Continuar?',
    authorizePrompt:
      'Para subir es necesario permitir que Freemap suba trazas GPS a su cuenta de OpenStreetMap. ¿Continuar?',
    reauthorize:
      'Se acaba de retirar el permiso de Freemap para subir trazas GPS a su cuenta de OpenStreetMap. Haga clic de nuevo en Subir para concederlo.',
    success: ({ url }) => (
      <>
        El track se ha subido. OpenStreetMap lo procesa en unos minutos.{' '}
        <a href={url} target="_blank" rel="noopener noreferrer">
          Mostrar la traza en OpenStreetMap
        </a>
      </>
    ),
  },
  match: {
    menuItem: 'Ajustar a caminos',
    title: 'Ajustar a caminos',
    help: 'Ajusta el track a la red de caminos cartografiada, lo que elimina las desviaciones del GPS y, sobre todo, indica al mapa de qué se compone el track, para poder colorearlo según superficie, tipo de vía, grado de pista y dificultad.',
    transport: 'Recorrido en',
    dataLoss:
      'La línea ajustada tiene sus propios puntos, por lo que se perderán las marcas de tiempo y los datos de sensores registrados de este track (frecuencia cardíaca, cadencia, velocidad).',
    run: 'Ajustar',
    tooLong: 'Este track tiene demasiados puntos para ajustarlo.',
    tooShort: 'El track es demasiado corto para ajustarlo.',
    brokenSequence:
      'El track sale en algún punto de la red de caminos cartografiada, por lo que no se puede ajustar. Pruebe con otro medio de transporte o deje el track como está.',
    offNetwork:
      'La ruta ajustada ha resultado mucho más larga que el track, lo que significa que el track no siguió caminos cartografiados (por ejemplo, a través de un prado). El ajuste solo puede responder con caminos existentes, así que el resultado no correspondería a su recorrido. El track se deja como está.',
    partial:
      'Algunas partes del track no se han podido ajustar y se dejan tal como se grabaron. Un track que cambia de medio de transporte a mitad (un paseo y luego el regreso en coche) debe dividirse primero.',
  },
  details: {
    startTime: 'Hora de inicio',
    finishTime: 'Hora de llegada',
    duration: 'Duración',
    distance: 'Distancia',
    avgSpeed: 'Velocidad media',
    minEle: 'Altitud mín.',
    maxEle: 'Altitud máx.',
    uphill: 'Ascenso total',
    downhill: 'Descenso total',
    durationValue: ({ h, m }) => `${h} horas ${m} minutos`,
    source: 'Fuente de la altitud',
    sourceOriginal: 'registrada',
    sourcePartial: 'registrada, incompleta',
    sourceFilledGaps: 'registrada, huecos rellenados (modelo del terreno)',
    sourceFilled: 'modelo del terreno',
  },
  sourcePrompt: {
    title: 'Varios archivos',
    message:
      'La importación contiene varios archivos o capas Shapefile. Para distinguirlos, por ejemplo al colorearlos, cada elemento puede recibir como propiedad el nombre de su archivo o capa.',
    property: 'Nombre de la propiedad',
    add: 'Añadir',
    skip: 'No añadir',
  },
  propertyColorize: {
    option: 'Propiedad',
    title: 'Colores según propiedad',
    property: 'Propiedad',
    value: 'Valor',
    reset: 'Restablecer colores',
  },
  uploadModal: {
    title: 'Importar archivo',
    drop: 'Suelte aquí archivos GPX, KML, KMZ, TCX o GeoJSON o un Shapefile comprimido en ZIP, o haga clic aquí para seleccionarlos. Puede elegir varios a la vez.',
    mergeTitle: 'Datos ya cargados',
    mergeMessage:
      'Ya se muestran algunos datos geográficos. ¿Añadir a ellos los datos importados o reemplazarlos?',
    existingData: 'Datos existentes',
    append: 'Añadir',
    replace: 'Reemplazar',
  },
  trace: {
    streams: 'Trazado de cursos de agua',
    forests: 'Trazado de bosques',
    streamsHelp:
      'Obtiene líneas de cursos de agua a partir del modelo del terreno de alta resolución dentro del polígono seleccionado. Adecuado para cartografiar en OpenStreetMap.',
    forestsHelp:
      'Traza las zonas cubiertas por las clases de puntos LiDAR elegidas dentro del polígono seleccionado. Adecuado sobre todo para cartografiar la cobertura del suelo en OpenStreetMap.',
    pixelSize: 'Tamaño de píxel',
    pixelSizeHint: 'Vacío para la resolución propia del modelo del terreno.',
    threshold: 'Superficie mínima de la cuenca',
    minLength: 'Longitud mínima del arroyo',
    simplify: 'Tolerancia de simplificación',
    classes: 'Clases de puntos',
    classNames: {
      lowVegetation: 'Vegetación baja',
      mediumVegetation: 'Vegetación media',
      highVegetation: 'Vegetación alta',
      building: 'Edificios',
      water: 'Agua',
    },
    output: 'Resultado',
    outputJosm: 'Abrir en JOSM',
    outputOsm: 'Descargar como OSM XML',
    outputGeojson: 'Descargar como GeoJSON',
    tooBig: ({ max }) =>
      `El polígono es demasiado grande; el límite es ${max}.`,
    run: 'Trazar',
    legacy: ({ phrase, item }) => (
      <>
        En lugar del <i>huevo de Pascua</i> <code>{phrase}</code>, use el
        elemento <i>{item}</i> del menú ⋮ del polígono seleccionado.
      </>
    ),
  },
  elevationFill: {
    title: 'Datos de altitud',
    introNone: 'Todavía no hay datos de altitud.',
    introPartial: 'A algunos puntos les falta la altitud.',
    introFull:
      'Ya hay datos de altitud, pero un modelo del terreno suele ser más ' +
      'preciso.',
    premiumHiRes: (premiumLink, countries) => (
      <>
        Con {premiumLink('acceso premium')}, la altitud en{' '}
        {countries('muchos países europeos')} se obtiene de modelos del terreno
        nacionales de alta resolución.
      </>
    ),
    question: '¿Qué desea hacer?',
    overrideAll: 'Sobrescribir todo',
    overrideAllDesc:
      'reemplazar cada punto a partir del modelo del terreno: un perfil ' +
      'suave y coherente',
    fillMissing: 'Rellenar lo que falta',
    fillMissingDesc:
      'conservar los valores registrados y rellenar solo los huecos (puede ' +
      'haber saltos donde se unen las dos fuentes)',
    keep: 'Dejar sin cambios',
    keepDesc: 'usar la altitud guardada en el track',
    add: 'Añadir altitud',
    clear: 'Borrar altitud',
    clearDesc:
      'eliminar la altitud guardada; los perfiles leerán entonces el modelo del terreno',
    update: 'Actualizar altitud',
    updatedToast: ({ mode }) =>
      mode === 'missing'
        ? 'Se ha rellenado la altitud que faltaba.'
        : mode === 'clear'
          ? 'Se ha borrado la altitud.'
          : 'Se ha sobrescrito la altitud.',
  },
  fetchingError: ({ err }) =>
    addError(getMessages()!, 'Error al obtener los datos del track', err),
  matchingError: ({ err }) =>
    addError(getMessages()!, 'Error al ajustar el track', err),
  osmUploadError: ({ err }) =>
    addError(getMessages()!, 'Error al subir a OpenStreetMap', err),
  loadingError: 'Error al cargar el archivo.',
  onlyOne: 'Se espera un único archivo.',
  invalidFormat: 'El archivo no tiene un formato compatible o no es válido.',
  someFilesFailed: ({ names }) =>
    `No se han podido cargar algunos archivos: ${names}.`,
};

export default es;
