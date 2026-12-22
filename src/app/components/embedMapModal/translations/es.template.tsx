import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const es: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Inserte el siguiente código en su página HTML:',
  example: 'El resultado tendrá este aspecto:',
  dimensions: 'Dimensiones',
  height: 'Alto',
  width: 'Ancho',
  enableFeatures: 'Activar funciones',
  enableSearch: 'Búsqueda',
  enableMapSwitch: 'Cambio de capa del mapa',
  enableLocateMe: 'Mi ubicación',
  enableLegend: 'Leyenda del coloreado',
  content: 'Mostrar en el mapa',
  layerToolbars: 'Barras de capas (cuenca visual, radar, fotos, eventos)',
  toolbarsFull: 'Completas',
  toolbarsMinimal: 'Solo nombre',
  toolbarsNone: 'Ninguna',
};

export default es;
