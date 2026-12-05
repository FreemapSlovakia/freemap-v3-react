import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapToDocumentExportMessages } from './MapToDocumentExportMessages.js';

// The map's name as the layer menu shows it.
const outdoorMap = () => getMessages()?.mapLayers.letters['X'];

const es: DeepPartialWithRequiredObjects<MapToDocumentExportMessages> = {
  exportError: ({ err }) =>
    addError(getMessages()!, 'Error al exportar el mapa', err),
  cancelExportTitle: 'Cancelar la exportación',
  cancelExportQuestion: '¿Desea cancelar la exportación en curso?',
  discardExportTitle: 'Descartar la exportación',
  discardExportQuestion:
    'El mapa exportado aún no se ha guardado. ¿Desea descartarlo?',
  area: 'Área de exportación',
  format: 'Formato',
  layersTitle: 'Capas opcionales',
  mapDataTitle: 'Datos del mapa',
  mapTitle: 'Mapa',
  layers: {
    contours: 'Curvas de nivel',
    shading: 'Relieve sombreado',
    hikingTrails: 'Rutas de senderismo',
    bicycleTrails: 'Rutas ciclistas',
    skiTrails: 'Pistas de esquí',
    horseTrails: 'Rutas ecuestres',
    sacScale: 'Dificultad de senderismo',
    mtbScale: 'Dificultad BTT',
    smoothness: 'Estado del firme',
    waymarking: 'Postes indicadores',
  },
  baseMap: 'Mapa base',
  noBaseMapHint:
    'Solo se dibujan las capas seleccionadas; el resto es transparente.',
  omitTitle: 'Omitir',
  omit: {
    groundCover: 'Cobertura del suelo',
    buildings: 'Edificios',
  },
  omitHint:
    'Transparente donde se omite, para superponer sobre una imagen aérea, que lo muestra mejor.',
  lossless: 'Sin pérdida',
  lossy: 'Con pérdida',
  quality: 'Calidad',
  sizeTitle: 'Tamaño y detalle',
  zoom: 'Nivel de zoom',
  printScale: 'Escala',
  mapScale: 'Resolución del mapa',
  printSize: 'Tamaño de impresión',
  imageSize: 'Tamaño de la imagen',
  lock: 'Bloquear',
  unlock: 'Desbloquear',
  scaleFollowsZoom: 'Sin bloquear, la escala sigue al zoom.',
  symbolSize: ({ percent }) =>
    `Textos y símbolos se imprimen al ${percent} % de su tamaño normal`,
  tooLarge: ({ zoom }) =>
    zoom === null
      ? 'El área es demasiado grande para exportarla. Exporte un área más pequeña.'
      : `El área es demasiado grande para este nivel de zoom. Reduzca el zoom a ${zoom} o exporte un área más pequeña.`,
  customLayerOrder: 'Posición de los datos del mapa',
  orders: {
    natural: 'Natural',
    topmost: 'Encima de todo',
  },
  decorations: 'Elementos del mapa',
  scaleBar: 'Barra de escala',
  northArrow: 'Flecha del norte',
  attribution: 'Atribución',
  legend: 'Leyenda',
  legendWidens:
    'La leyenda se coloca junto al mapa, por lo que el documento resulta más ancho que el papel elegido.',
  webpTooLarge:
    'WebP admite como máximo 16383 px por lado, lo que esta exportación puede superar. Elija PNG o un DPI más bajo.',
  northArrowLetter: 'N',
  glow: 'Halo',
  labelTitle: 'Etiquetas',
  ready: 'El mapa está listo',
  readyCredits:
    'Al publicar o compartir este mapa, acompáñelo de la siguiente atribución:',
  readyCreditsNone: 'El renderizador no indicó qué fuentes utilizó.',
  readyUnknownSources: 'Fuentes que no se pudieron identificar:',
  copyCredits: 'Copiar atribución',
  openInNewTab: 'Abrir en una pestaña nueva',
  savedCredits: ({ credits }) =>
    `Mapa guardado. Al publicarlo o compartirlo, acompáñelo de: ${credits}`,
  alert: () => (
    <>
      Se exportará el mapa <i>{outdoorMap()}</i>. Esto puede tardar varias
      decenas de segundos.
    </>
  ),
};

export default es;
