import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { PanoramaMessages } from './PanoramaMessages.js';

const es: DeepPartialWithRequiredObjects<PanoramaMessages> = {
  pickHint: ({ icon }) => (
    <>Elija desde dónde mirar con el botón {icon} de abajo.</>
  ),
  preparing: 'Preparando el panorama…',
  rendering: 'Renderizando el panorama…',
  encoding: 'Comprimiendo la imagen…',
  decoding: 'Descomprimiendo la imagen…',
  queued: ({ ahead }) =>
    ahead === 0
      ? 'Esperando al renderizador…'
      : ahead === 1
        ? 'En espera — un panorama por delante.'
        : `En espera — ${ahead} panoramas por delante.`,
  cancel: 'Cancelar',
  update: 'Actualizar',
  outdated: 'La imagen es del punto de vista anterior.',
  locate: 'Ver desde mi posición',
  pickViewpoint: 'Elegir en el mapa',
  pickViewpointPrompt:
    'Haga clic en el mapa en el punto desde donde quiera mirar',
  lookAt: 'Mirar hacia un lugar del mapa',
  pickTargetPrompt: 'Haga clic en el mapa hacia donde quiera mirar',
  createToposcope: 'Crear un toposcopio desde esta vista',
  toposcopeMergeModal: {
    title: 'El mapa no está vacío',
    message:
      'Ya hay puntos dibujados en el mapa. ¿Añadir a ellos las cumbres de esta vista o reemplazarlos? En ambos casos, el centro del dial se mueve a este punto de vista.',
    append: 'Añadir',
    replace: 'Reemplazar',
  },
  settings: {
    title: 'Configuración del panorama',
    tiltHint:
      'Cuánto cielo y cuánto suelo abarca la imagen, como ángulos por encima y por debajo del horizonte.',
    depthLift: 'Desplegar la distancia',
    depthLiftOff: 'Vista real',
    depthLiftHint:
      'Eleva el terreno lejano para que las sierras distantes se separen de las crestas que tienen delante, como en un panorama dibujado a mano. También hace visibles cumbres que en realidad no se ven desde aquí; sus nombres van marcados. Las trayectorias del sol y de la luna no se dibujan sobre él.',
    rangeHint:
      'El terreno más allá de 300 km es para premium. Cada kilómetro adicional se recorre a lo largo de cada rayo de la imagen, así que una vista más lejana cuesta al renderizador proporcionalmente más.',
    look: 'Aspecto',
    looks: {
      natural: 'Natural',
      relief: 'Relieve sombreado',
      drawn: 'Dibujado',
      engraved: 'Grabado',
      custom: 'Personalizado',
    },
    ridgeStrength: 'Intensidad de las crestas',
    ridgeWidth: 'Grosor de las crestas',
    ridgeColor: 'Color de las crestas',
    ground: 'Suelo',
    groundHint:
      'Un solo color, que se funde con el cielo a medida que la bruma integrada se espesa con la distancia, o un degradado, que pinta el suelo según lo lejos que esté y sustituye por completo la bruma.',
    groundSolid: 'Color',
    groundGradient: 'Degradado',
    gradientFar: 'El degradado llega hasta',
    gradientFarAuto: 'Automático',
    gradientFarHint:
      'La distancia a la que se alcanza el último color; el centro de la barra está a un tercio de ella. Automático mide el terreno realmente visible, y así toda la paleta cae sobre lo que muestra la imagen.',
    gradientSky: 'Fundir con el cielo',
    gradientSkyHint:
      'El último color se convierte en el propio cielo, de modo que las sierras lejanas se disuelven en el horizonte en vez de recortarse contra él. Desactivado da la silueta nítida que pide un póster.',
    gradientClip: 'Ocultar el terreno más allá de',
    gradientClipHint:
      'El terreno más allá de esa distancia se omite en lugar de pintarse plano con el último color, de modo que todo el degradado se dedica a lo que muestra la imagen. Las cumbres situadas en él no se nombran.',
  },
  quality: {
    detail: 'Detalle',
  },
  frame: 'Vista y detalle',
  tilt: {
    label: 'Vista vertical',
    standard: 'Estándar',
    wide: 'Alta',
    flat: 'Baja',
    below: 'Por debajo del horizonte',
    above: 'Por encima del horizonte',
  },
  fov: {
    label: 'Vista horizontal',
    full: 'Todo alrededor',
  },
  sky: {
    title: 'Sol y luna',
    sun: 'Trayectoria del sol',
    moon: 'Trayectoria de la luna',
    date: 'Día',
    dateHint:
      'Las horas están en la zona horaria de este dispositivo y marcan cuándo el último borde del disco se oculta tras el terreno o el primero asoma. El terreno es suelo desnudo, así que árboles y edificios pueden ocultarlo antes.',
    today: 'Hoy',
    lit: (percent) => `${percent} iluminada`,
    elevation: (deg) => `altura ${deg}`,
    overTerrain: (deg) => `${deg} sobre el terreno`,
    belowTerrain: (deg) => `${deg} bajo el terreno`,
    unfolded: (
      <>
        No sobre una imagen desplegada: su terreno lejano se dibuja más alto de
        lo que es, así que las trayectorias cruzarían la línea del horizonte en
        los lugares equivocados. Ponga <i>Desplegar la distancia</i> en{' '}
        <i>Vista real</i> en la configuración del panorama y actualice.
      </>
    ),
  },
  labels: {
    title: 'Nombres de cumbres',
    density: 'Número de nombres',
    none: 'Ninguno',
    few: 'Menos',
    normal: 'Normal',
    many: 'Más',
    weight: 'Clasificar las cumbres por',
    weightHint:
      'El tamaño nombra las grandes montañas por lejos que estén, el punto medio nombra lo que llena la vista, y la cercanía nombra lo que está cerca, sea como sea.',
    weights: [
      'Tamaño',
      'Sobre todo tamaño',
      'Tamaño y cercanía',
      'Sobre todo cercanía',
      'Cercanía',
    ],
    prominence: 'Preferir montañas de verdad',
    prominenceOff: 'Desactivado',
    prominenceHint:
      'Nombra una cumbre por ser una montaña por derecho propio, no solo por destacar desde donde se está, de modo que un pico famoso rodeado de vecinos más altos conserva su nombre. Se desconoce para muchas cumbres, que se valoran entonces como antes.',
    haze: 'Alcance de los nombres',
    hazeOff: 'Aire limpio',
    hazeHint:
      'A qué distancia debe estar una cumbre para que la bruma pese más que la propia cumbre. Más allá del triple de esa distancia no se nombra nada.',
    subLine: 'Bajo el nombre',
    subLineHint:
      'Lo que dice la segunda línea de cada cumbre. Con cualquiera activado, cada etiqueta ocupa dos líneas, así que caben menos en la imagen. La prominencia (P) es cuánto se eleva la cumbre sobre el collado más bajo camino de un terreno más alto; el aislamiento (A) es a qué distancia está ese terreno más alto.',
    subLineParts: {
      ele: 'Altitud',
      distance: 'Distancia',
      prominence: 'Prominencia',
      isolation: 'Aislamiento',
    },
    subLineAbbr: { prominence: 'P', isolation: 'A' },
    showRevealed: 'Nombrar las cumbres reveladas',
    showRevealedHint:
      'Cumbres que el despliegue ha sacado de detrás de una cresta más cercana: dibujadas, pero no visibles realmente desde aquí. Sus nombres se dibujan atenuados y quedan por detrás de los visibles cuando no hay sitio para ambos.',
  },
  dominance: {
    label: 'Dominancia mínima',
    all: 'Cualquiera',
  },
  autoPan: 'Girar con el dispositivo o automáticamente',
  peak: {
    title: ({ name, ele }) => (
      <>
        <b>{name}</b>
        {ele === null ? null : ` (${ele})`}
      </>
    ),
    figures: ({ distance, azimuth }) => `${distance}\xa0· ${azimuth}`,
  },
  errors: {
    offline: 'Un panorama debe renderizarse en el servidor, y no hay conexión.',
    unreachable:
      'No se ha podido contactar con el servicio de renderizado. Puede estar caído, o algo entre usted y el servicio bloquea la petición.',
    busy: 'El servicio de renderizado no está disponible en este momento. Vuelva a intentarlo en breve.',
    tooMany:
      'Demasiados panoramas renderizados últimamente. Vuelva a intentarlo más tarde o hágase premium.',
    noData:
      'No hay datos del terreno para este punto de vista. Pruebe a hacer clic en otro lugar.',
    failed: 'No se ha podido renderizar el panorama.',
  },
  caveats: {
    viewpoint:
      'El ojo se sitúa en el punto más alto a pocos metros de donde se hizo clic, para que la roca de al lado no estropee la vista desde una cumbre.',
    depthLift:
      'La distancia está desplegada, así que esta imagen es un dibujo y no una fotografía: los nombres atenuados están detrás de una cresta que realmente los oculta, y una distancia leída en la imagen ya no implica una línea de visión despejada.',
  },
  terrainSource: 'Terreno',
  peakSource: 'Nombres de cumbres',
};

export default es;
