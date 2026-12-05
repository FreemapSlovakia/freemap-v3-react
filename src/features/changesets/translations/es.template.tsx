import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { ChangesetsMessages } from './ChangesetsMessages.js';

const es: DeepPartialWithRequiredObjects<ChangesetsMessages> = {
  history: {
    title: 'Historial',
    error: ({ err }) =>
      addError(getMessages()!, 'Error al obtener el historial', err),
  },
  changeset: 'Conjunto de cambios',
  allAuthors: 'Todos los autores',
  refresh: 'Descargar los conjuntos de cambios de la vista actual del mapa',
  tooBig:
    'La solicitud de conjuntos de cambios puede devolver demasiados elementos. Acerque el mapa, elija menos días o indique un autor concreto.',
  timeWindow: 'Intervalo de tiempo',
  olderThan: ({ days }) => `${days} ${days === 1 ? 'día' : 'días'}`,
  notFound: 'No se encontraron conjuntos de cambios.',
  fetchError: ({ err }) =>
    addError(getMessages()!, 'Error al obtener los conjuntos de cambios', err),
  inspectError: ({ err }) =>
    addError(
      getMessages()!,
      'Error al obtener los cambios del conjunto de cambios',
      err,
    ),
  actions: {
    create: 'creados',
    modify: 'modificados',
    delete: 'eliminados',
  },
  element: {
    onlyNodesMoved: 'Solo se movieron sus nodos.',
    geometryChanged: 'Geometría modificada.',
    tagsUnchanged: 'Etiquetas sin cambios.',
    key: 'Clave',
    before: 'Antes',
    after: 'Después',
    value: 'Valor',
    members: ({ added, removed }) =>
      `Miembros: ${added} añadidos, ${removed} eliminados.`,
    history: 'Historial en osm.org',
  },
  details: {
    author: 'Autor:',
    description: 'Descripción:',
    noDescription: 'sin descripción',
    closedAt: 'Hora:',
    openOnOsm: 'Abrir en osm.org',
    tooBig:
      'OSMCha no tiene el diff de este conjunto de cambios, y es demasiado grande para reconstruirlo desde la API de OSM; vea sus cambios en osm.org.',
    rebuilt:
      'Reconstruido desde la API de OSM, ya que OSMCha no tiene este conjunto de cambios: los nodos no modificados de las vías se muestran donde están hoy, y faltan las vías cuyo único cambio fue el movimiento de nodos.',
  },
};

export default es;
