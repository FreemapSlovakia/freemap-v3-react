import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { OsmNotesMessages } from './OsmNotesMessages.js';

const es: DeepPartialWithRequiredObjects<OsmNotesMessages> = {
  selection: 'Nota de OSM',
  showOnMap: 'mostrar en el mapa',
  anonymous: 'Anónimo',
  actions: {
    opened: 'Abierta',
    commented: 'Comentario',
    closed: 'Cerrada',
    reopened: 'Reabierta',
    hidden: 'Oculta',
  },
  list: {
    sorts: {
      newest: 'Más recientes primero',
      oldest: 'Más antiguas primero',
      active: 'Actividad más reciente primero',
      comments: 'Más comentadas primero',
    },
    none: 'No hay notas abiertas en esta parte del mapa.',
    zoomIn: 'Acerque el mapa para ver las notas.',
    failed: 'No se han podido cargar las notas.',
    capped: ({ count }) =>
      `Solo se listan las primeras ${count} notas de la vista; acerque el mapa para ver el resto.`,
  },
};

export default es;
