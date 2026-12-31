import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { DrawingMessages } from './DrawingMessages.js';

const es: DeepPartialWithRequiredObjects<DrawingMessages> = {
  modify: 'Propiedades',
  snapping: {
    label: 'Ajustar a elementos',
    hint: ({ ctrl }) => (
      <>
        Los puntos, incluidos los puntos de control de líneas, polígonos y
        rutas, se ajustan a lo que hay en el mapa. Con <kbd>{ctrl}</kbd>{' '}
        pulsado, el ajuste se desactiva temporalmente, o se activa si está
        desactivado.
      </>
    ),
  },
  edit: {
    title: 'Propiedades',
    color: 'Color',
    fillColor: 'Color de relleno',
    label: 'Etiqueta',
    width: 'Grosor',
    hint: 'Intro empieza una línea nueva. Para quitar la etiqueta, deje este campo vacío.',
    pointKeys:
      'Escriba {p:name} para mostrar una propiedad llamada name, y {location} para la posición.',
    lineKeys:
      'Escriba {p:name} para mostrar una propiedad llamada name, {length} para la longitud ({length_m}, {length_km}, {length_mi}) y {azimuth} para una línea recta de dos puntos.',
    polygonKeys:
      'Escriba {p:name} para mostrar una propiedad llamada name, {area} para la superficie ({area_m2}, {area_a}, {area_ha}, {area_km2}, {area_ac}) y {perimeter} para el perímetro ({perimeter_m}, {perimeter_km}, {perimeter_mi}).',
    optionalKeys:
      'Ponga una parte entre [corchetes] para escribirla solo cuando todo lo que contiene tenga valor: {p:name}[, {p:ele} m] omite la altura donde no la hay.',
    shape: 'Forma',
    text: 'Texto',
    or: 'o',
    textHint: 'Icono o hasta 2 caracteres mostrados dentro del marcador.',
    type: 'Tipo de geometría',
    kind: 'Clase',
    kindLine: 'Línea',
    kindTrack: 'Track grabado',
    kindRoute: 'Ruta planificada',
    kindHint:
      'Un track o una ruta reciben marcadores de inicio y final; una ruta se exporta a GPX como ruta y no como track.',
    style: 'Estilo',
    trackDetails: 'Detalles del track',
    routeDetails: 'Detalles de la ruta',
    pointDetails: 'Detalles del punto de paso',
    pointType: 'Tipo',
    time: 'Hora',
    elevation: 'Altitud',
    eleInvalid: 'Introduzca un número.',
    desc: 'Descripción',
    cmt: 'Comentario',
    activityType: 'Tipo de actividad',
    source: 'Fuente',
    sourceHint:
      'De dónde proceden los datos, por ejemplo el dispositivo que los grabó.',
    number: 'Número',
    numberInvalid: 'Introduzca un número entero.',
    detailsFilled: ({ n }) => `${n} rellenados`,
    channels: 'Valores por punto',
    addChannel: 'Añadir valor',
    removeChannel: 'Eliminar de toda la línea',
    channelsHint:
      'Un valor añadido empieza vacío en cada punto; rellénelo punto por punto en Datos del punto.',
    dashArray: 'Estilo de trazo',
    lineCap: 'Extremo de línea',
    lineCapRound: 'Redondo',
    lineCapButt: 'Plano',
    lineCapSquare: 'Cuadrado',
    lineJoin: 'Unión de líneas',
    lineJoinRound: 'Redondeada',
    lineJoinMiter: 'En ángulo',
    lineJoinBevel: 'Biselada',
    properties: 'Propiedades',
    labelProperties: 'Propiedades:',
    propertyKey: 'Nombre',
    propertyValue: 'Valor',
    propertyTypeText: 'Texto',
    propertyTypeNumber: 'Número',
    propertyTypeMultiline: 'Texto de varias líneas',
    propertyKeyMissing: 'Introduzca un nombre.',
    propertyKeyDuplicate: 'Otra propiedad tiene este nombre.',
    propertyNumberInvalid: 'Introduzca un número.',
    propertyJsonInvalid: 'No es un JSON válido.',
    removeProperty: 'Eliminar propiedad',
    showLabel: 'Mostrar etiqueta',
    labelVisibility: {
      always: 'Siempre',
      hover: 'Al pasar el cursor',
      selected: 'Al seleccionar',
      'hover-selected': 'Al pasar el cursor o al seleccionar',
    },
    labelMinZoom: 'Mostrar siempre la etiqueta desde el zoom',
    labelMinZoomNever: 'Nunca',
    currentZoom: ({ zoom }) => `Zoom actual: ${zoom}`,
    different: '<diferente>',
    change: 'Cambiar',
    keep: 'Mantener',
  },
  batch: {
    title: 'Propiedades en bloque',
    dialogTitle: ({ kind, count }) =>
      `Propiedades en bloque – ${kind} (${count})`,
    all: 'Todos los elementos',
    points: 'Todos los puntos',
    lines: 'Todas las líneas',
    polygons: 'Todos los polígonos',
  },
  continue: 'Continuar',
  split: 'Dividir',
  stopDrawing: 'Dejar de dibujar',
  defProps: {
    menuItem: 'Establecer estilo predeterminado',
    title: 'Configuración del estilo de dibujo predeterminado',
    applyToAll: 'Guardar y aplicar a todo',
  },
  projection: {
    projectPoint: 'Proyectar un punto nuevo',
    azimuth: 'Acimut',
    distance: 'Distancia',
    add: 'Añadir',
  },
  reverse: 'Invertir el sentido',
  cutHole: 'Recortar un hueco',
  cutHoleHint: 'Dibuje el hueco dentro de este polígono.',
  makeHole: 'Convertir en hueco del polígono que lo rodea',
  detachHole: 'Separar el hueco',
};

export default es;
