import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { MapAreaMessages } from './MapAreaMessages.js';

const es: DeepPartialWithRequiredObjects<MapAreaMessages> = {
  visible: 'Área visible',
  byArea: 'Área seleccionada',
  pickHint: 'Ajuste el rectángulo para definir el área',
};

export default es;
