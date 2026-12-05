import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MyMapsMessages } from './MyMapsMessages.js';

const es: DeepPartialWithRequiredObjects<MyMapsMessages> = {
  addNew: 'Añadir mapa nuevo',
  noMapFound: 'No se ha encontrado ningún mapa',
  save: 'Guardar',
  loginToSave: 'Inicie sesión para guardar el mapa en sus mapas.',
  reload: 'Recargar el mapa',
  reloadConfirm:
    '¿Descartar los cambios sin guardar y recargar el mapa guardado?',
  unsaved: 'Cambios sin guardar',
  unsavedTooltip:
    'El mapa tiene cambios sin guardar que no se reflejan en la dirección de la página (URL). Guarde el mapa para conservarlos.',
  disconnect: 'Desconectar',
  disconnectAndClear: 'Desconectar y borrar',
  deleteConfirm: (name) => (
    <>
      ¿Desea eliminar el mapa <i>{name}</i>?
    </>
  ),
  deleteTitle: 'Eliminación del mapa',
  newMapTitle: 'Mapa nuevo',
  modifyMapTitle: (name) => (
    <>
      Modificar el mapa <i>{name}</i>
    </>
  ),
  mapCreated: ({ name }) => (
    <>
      El mapa <i>{name}</i> se ha guardado en sus mapas.
    </>
  ),
  mapUpdated: ({ name }) => (
    <>
      Se han guardado los cambios del mapa <i>{name}</i>.
    </>
  ),
  mapDeleted: ({ name }) => (
    <>
      El mapa <i>{name}</i> se ha eliminado de sus mapas.
    </>
  ),
  fetchError: ({ err }) =>
    addError(getMessages()!, 'Error al cargar el mapa', err),
  fetchListError: ({ err }) =>
    addError(getMessages()!, 'Error al cargar los mapas', err),
  deleteError: ({ err }) =>
    addError(getMessages()!, 'Error al eliminar el mapa', err),
  leaveError: ({ err }) =>
    addError(getMessages()!, 'Error al quitar el mapa de sus mapas', err),
  saveError: ({ err }) =>
    addError(getMessages()!, 'Error al guardar el mapa', err),
  loadMergeModal: {
    title: 'El mapa no está vacío',
    message:
      'El mapa ya muestra contenido. ¿Añadir a él el mapa cargado o reemplazarlo?',
    append: 'Añadir',
    replace: 'Reemplazar',
  },
  loadExclMapAndPosition: 'Cargar sin mapa de fondo ni posición',
  writers: 'Editores',
  addWriter: 'Añadir un editor',
  conflictError: 'El mapa se ha modificado entretanto.',
  availableOffline: 'Disponible sin conexión en este navegador',
  availableOfflineHint:
    'Guarda una copia de este mapa en este navegador para poder abrirlo sin conexión. Las teselas del mapa de fondo se guardan por separado en Mapas sin conexión.',
  offline: 'Sin conexión',
  makeAllOffline: 'Hacer todos disponibles sin conexión',
  removeAllOffline: 'Quitar todos del modo sin conexión',
  tags: 'Etiquetas',
  addTag: 'Añadir una etiqueta',
  tagsHint: 'Solo usted ve estas etiquetas; sirven para filtrar la lista.',
  untagged: 'Sin etiqueta',
  tagModeAny: 'Cualquiera de ellas',
  tagModeAll: 'Todas ellas',
  hiddenTags: 'Etiquetas ocultas',
  hiddenMaps: (count) => `Mapas con etiquetas ocultas: ${count}`,
  sort: 'Ordenar',
  sortName: 'Por nombre',
  sortCreated: 'Creados recientemente primero',
  sortModified: 'Modificados recientemente primero',
  ownerAll: 'Todos',
  ownerOwn: 'Míos',
  ownerShared: 'Compartidos conmigo',
  ownerSharedByMe: 'Compartidos por mí',
  sharedBadge: 'Compartido por mí',
  sharedWithMeBadge: 'Compartido conmigo',
  leave: 'Quitar de mis mapas',
  leaveConfirm: (name) => (
    <>
      ¿Quitar el mapa <i>{name}</i> de sus mapas? Ya no podrá editarlo; solo su
      propietario puede volver a añadirle.
    </>
  ),
  mapLeft: ({ name }) => (
    <>
      El mapa <i>{name}</i> se ha quitado de sus mapas.
    </>
  ),
  owner: 'Propietario',
  offlineError: ({ err }) =>
    addError(getMessages()!, 'Error al guardar el mapa sin conexión', err),
  offlineCachedAll: ({ count }) =>
    `Mapas ya disponibles sin conexión: ${count}.`,
  offlineCachedPartial: ({ count, failed }) =>
    `Mapas guardados sin conexión: ${count}; fallidos: ${failed}.`,
  savedToOutbox: ({ name }) => (
    <>
      El mapa <i>{name}</i> se ha guardado en este navegador y se enviará en
      cuanto la conexión lo permita.
    </>
  ),
  unsent: 'Sin enviar',
  unsentTooltip:
    'Este mapa tiene cambios guardados en este navegador que aún no han llegado al servidor. Se envían automáticamente en cuanto la conexión lo permite.',
  syncing: 'Enviando…',
  syncNow: 'Enviar los cambios pendientes',
  outboxEmpty: 'No hay cambios pendientes de envío.',
  outboxOffline: 'Sin conexión: los cambios pendientes siguen en cola.',
  outboxSynced: ({ count }) => `Mapas con cambios enviados: ${count}.`,
  outboxRetryLater: ({ count }) =>
    `No se pudieron enviar los cambios de mapas (${count}); se volverá a intentar más tarde.`,
  outboxError: ({ err }) =>
    addError(
      getMessages()!,
      'Error al enviar los cambios pendientes de mapas',
      err,
    ),
  outboxConflict: ({ name }) => (
    <>
      El mapa <i>{name}</i> se ha modificado en otro lugar después de sus
      cambios pendientes, así que no se pueden enviar. Elija qué hacer con
      ellos.
    </>
  ),
  outboxForbidden: ({ name }) => (
    <>
      Ya no tiene permiso para escribir en el mapa <i>{name}</i>, así que sus
      cambios pendientes no se pueden enviar. Elija qué hacer con ellos.
    </>
  ),
  outboxGone: ({ name }) => (
    <>
      El mapa <i>{name}</i> ya no existe, así que sus cambios pendientes no se
      pueden enviar. Elija qué hacer con ellos.
    </>
  ),
  outboxUnreadable: ({ name }) => (
    <>
      Los cambios pendientes del mapa <i>{name}</i> no se pueden leer de este
      navegador, así que no se pueden enviar.
    </>
  ),
  outboxConflictBadge: 'Conflicto',
  outboxBlockedBadge: 'No se puede enviar',
  outboxResolveCopy: 'Guardar como copia',
  outboxResolveOverwrite: 'Sobrescribir la versión del servidor',
  outboxResolveDiscard: 'Descartar mis cambios',
  outboxDiscardTitle: 'Descartar los cambios pendientes',
  outboxDiscardConfirm: (name) => (
    <>
      ¿Descartar los cambios pendientes del mapa <i>{name}</i>? Solo existen en
      este navegador y no se pueden recuperar.
    </>
  ),
  outboxCopyName: (name) => `${name} (copia)`,
  logoutUnsentTitle: 'Cambios de mapas sin enviar',
  logoutUnsentWarning: ({ count }) =>
    `Mapas con cambios que aún no han llegado al servidor: ${count}. Al cerrar sesión se descartarán. ¿Cerrar sesión de todos modos?`,
  newEvent: 'Evento nuevo',
};

export default es;
