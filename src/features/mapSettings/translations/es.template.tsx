import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapSettingsMessages } from './MapSettingsMessages.js';

const es: DeepPartialWithRequiredObjects<MapSettingsMessages> = {
  install: 'Instalar — ofrecer este mapa en los menús de mapas',
  searchLibrary: ({ count }) => `Buscar entre ${count} mapas`,
  catalogCredit: 'La lista de mapas de la biblioteca se basa en parte en',
  filters: {
    toggle: 'Filtros',
    clear: 'Borrar filtros',
    kind: 'Tipo',
    builtIn: 'Integrados',
    fromLibrary: 'De la biblioteca',
    custom: 'Personalizados',
    offline: 'Sin conexión',
    presets: 'Ajustes predefinidos',
    shownIn: 'Mostrados',
    toolbar: 'En la barra',
    menu: 'En el menú',
    shortcut: 'Con atajo',
    hidden: 'Ocultos',
    technology: 'Tecnología',
    dataLayers: 'Capas de datos',
    category: 'Categoría',
    country: 'País',
    anyCountry: 'Todos los países',
    includeMultiCountry: 'Incluir mapas de varios países',
    photo: 'Ortofotos',
    historicphoto: 'Imágenes históricas',
    historicmap: 'Mapas históricos',
    map: 'Mapas',
    elevation: 'Altitud',
    other: 'Otros',
    coversView: 'Cubren esta vista',
  },
  preview: 'Vista previa en el mapa',
  installMap: 'Instalar',
  uninstallMap: 'Desinstalar',
  suggestMap: (
    <>
      ¿Conoce un mapa que no tengamos? Escríbanos a{' '}
      <a href="mailto:freemap@freemap.sk">freemap@freemap.sk</a>.
    </>
  ),
  modifyCustomMapTitle: (name) => (
    <>
      Modificar el mapa personalizado <i>{name}</i>
    </>
  ),
  modifyPresetTitle: (name) => (
    <>
      Modificar el ajuste predefinido de mapa <i>{name}</i>
    </>
  ),
  resetConfirm:
    '¿Restablecer los valores predeterminados de barra de herramientas, menú y atajos de todos los mapas, así como su configuración (opacidad, capas, sombreado…)? Los mapas instalados seguirán instalados.',
  downloadOffline: 'Descargar para uso sin conexión',
  keepOnMap: 'Mantener en el mapa',
  backToLibrary: 'Volver a la biblioteca',
  overlayOpacity: 'Opacidad',
  shownOnMap: 'Mostrar en el mapa',
  showInMenu: 'Mostrar en el menú',
  showInToolbar: 'Mostrar en la barra de herramientas',
  keyboardShortcut: 'Atajo de teclado',
  saveSuccess: 'La configuración se ha guardado.',
  customMapSaved: 'El mapa personalizado se ha guardado.',
  preset: 'Ajuste predefinido de mapa',
  presetSaved: 'El ajuste predefinido de mapa se ha guardado.',
  newPreset: 'Nuevo ajuste predefinido de mapa',
  saveAsPreset: 'Guardar como ajuste predefinido',
  saveLayersAsPreset: 'Guardar las capas como ajuste predefinido',
  saveLayersAsPresetHint:
    'Un nuevo ajuste predefinido con copias de los mapas mostrados, con los ajustes predefinidos descompuestos.',
  leftOutOfPreset: (layers) =>
    `Un ajuste predefinido solo contiene mapas, así que no incluirá: ${layers}.`,
  deleteAlsoNamed: (names) =>
    `También se eliminarán los mapas basados en él: ${names}.`,
  duplicatePreset: 'Duplicar',
  saveAsMap: 'Guardar como mapa',
  namedMapHint:
    'Su sombreado, sus capas WMS o su color se ajustan en el panel Capas del mapa, y un cambio se aplica allí donde se use el mapa.',
  newNamedMap: 'Nuevo mapa con nombre',
  unappliedShading:
    'Cambios de sombreado aún sin aplicar: haga clic en el nombre del mapa y luego en Aplicar.',
  openPreset: 'Mostrar en el mapa',
  addMap: 'Añadir mapa',
  presetEmpty: 'Sin capas.',
  filterItems: 'Filtrar',
  sorts: {
    order: 'Orden en el mapa',
    name: 'Por nombre',
    longest: 'Los más largos primero',
    largest: 'Los más grandes primero',
  },
  nothingInView: 'No se ha encontrado nada en esta parte del mapa.',
  presetHint:
    'Sus capas se editan en el mapa: abra el ajuste predefinido en el panel Capas del mapa. Cada cambio se guarda al instante.',
  baseMaps: 'Mapas base',
  overlays: 'Capas superpuestas',
  customMapNoCors: (
    <>
      Este servidor no permite que otros sitios web dibujen sus imágenes (no
      envía cabeceras CORS), por lo que el mapa no se mostrará. Si el mapa es
      público, escríbanos a{' '}
      <a href="mailto:freemap@freemap.sk">freemap@freemap.sk</a> y lo añadiremos
      a la biblioteca de mapas, que sí puede mostrarlo. El servidor también
      puede estar rechazando la solicitud: compruebe la URL y la posible clave
      que contenga.
    </>
  ),
  customMapStatus: (status) =>
    `El servidor respondió a una imagen de muestra con un error (${status}). Compruebe la URL o si el servidor requiere una clave o un inicio de sesión.`,
  customMapUnreachable:
    'El servidor no respondió a una imagen de muestra. Compruebe la URL o inténtelo más tarde.',
  customMapNotFound:
    'El servidor no tiene imágenes en los puntos de muestra de esta vista (404). Compruebe la URL; puede que el mapa tampoco cubra esta zona.',
  wmsLayers: {
    search: 'Buscar capas',
    selectAll: 'Seleccionar todo',
    deselectAll: 'Deseleccionar todo',
  },
  savingError: ({ err }) =>
    addError(getMessages()!, 'Error al guardar la configuración', err),
};

export default es;
