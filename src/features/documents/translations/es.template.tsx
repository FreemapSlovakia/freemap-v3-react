import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { DocumentsMessages } from './DocumentsMessages.js';

const es: DeepPartialWithRequiredObjects<DocumentsMessages> = {
  errorLoading: 'Error al cargar el documento.',
  searchManual: 'Buscar en el manual',
};

export default es;
