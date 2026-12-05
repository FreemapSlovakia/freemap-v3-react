import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const es: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Inserte el siguiente código en su página HTML:',
  example: 'El resultado tendrá este aspecto:',
  dimensions: 'Dimensiones',
  height: 'Alto',
  width: 'Ancho',
  enableFeatures: 'Activar funciones',
  enableSearch: 'búsqueda',
  enableMapSwitch: 'cambio de capa del mapa',
  enableLocateMe: 'mi ubicación',
};

export default es;
