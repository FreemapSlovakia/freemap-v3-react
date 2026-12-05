import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { CachedMapsMessages } from './CachedMapsMessages.js';

const es: DeepPartialWithRequiredObjects<CachedMapsMessages> = {
  newOfflineMap: 'Nuevo mapa sin conexión',
  modifyOfflineMap: (name) => (
    <>
      Modificar el mapa sin conexión <i>{name}</i>
    </>
  ),
  deviceOnly:
    'El mapa sin conexión se guarda solo en este navegador, en este dispositivo.',
  deviceOnlyHint:
    'Para tenerlo en otro navegador o en otro dispositivo, cree allí el mapa sin conexión.',
  toDownload: 'Por descargar',
  addOfflineMap: 'Añadir mapa sin conexión',
  showInInstalledMaps: 'Mostrar en Mapas instalados',
  emptyMessage:
    'Aún no hay mapas sin conexión. Añada uno para usar mapas sin conexión a internet.',
  zoom: 'Zoom',
  tiles: 'Teselas',
  size: 'Tamaño',
  ready: 'Listo',
  incomplete: ({ pct }) => <>Incompleto ({pct} %)</>,
  resume: 'Reanudar',
  stop: 'Detener',
  total: 'Total',
  largeDownload: ({ tiles, size }) => (
    <>
      Descarga grande: {tiles} teselas (~{size}). Puede tardar un rato.
    </>
  ),
  notEnoughSpace: ({ size, free }) => (
    <>
      Espacio insuficiente: la descarga necesita unos {size}, pero solo hay{' '}
      {free} disponibles en este navegador. Se detendría a medio camino.
    </>
  ),
  estSize: 'Tamaño est.',
  startCaching: 'Iniciar descarga',
  cachedSuccess: ({ name }) => `Mapa “${name}” descargado correctamente.`,
  activate: 'Activar',
  focus: 'Acercar al área',
  namePrefix: 'Sin conexión',
  premiumZoomHint:
    'Los niveles de zoom más detallados de esta capa son premium. Un mapa sin conexión conserva sus teselas de forma permanente y las muestra sin conexión, por lo que descargar esos niveles requiere acceso premium.',
  premiumWiden:
    'Este mapa alcanza niveles de zoom premium. Sin acceso premium se puede reducir, pero no ampliar: ampliarlo volvería a descargar teselas premium.',
  offlineWiden:
    'Sin conexión, este mapa se puede reducir, pero no ampliar: ampliarlo requeriría descargar teselas que no contiene.',
  premiumSkipped:
    'Los niveles de zoom más detallados de este mapa son premium y no se descargaron, por lo que sigue marcado como incompleto.',
  networkFallback: 'Obtener de internet las teselas que faltan',
  networkFallbackHint:
    'Activado: al desplazarse fuera del área descargada o acercar más el mapa, se muestran teselas en línea mientras haya conexión a internet. Desactivado: el mapa muestra solo lo descargado.',
  deleteTitle: 'Eliminar mapa sin conexión',
  deleteConfirm: ({ name }) => (
    <>
      ¿Eliminar realmente el mapa sin conexión <b>{name}</b> y todas sus
      teselas?
    </>
  ),
  browse: {
    intro:
      'Las teselas que aparecen en el mapa pueden conservarse para más tarde, de modo que las zonas que se vuelven a visitar se carguen sin conexión a internet. Esto abarca todas las capas de teselas y es independiente de los mapas sin conexión descargados.',
    mode: 'Servir teselas desde',
    modes: {
      networkOnly: 'Solo internet',
      networkFirst: 'Internet, luego caché',
      cacheFirst: 'Caché, luego internet',
      cacheOnly: 'Solo caché',
    },
    store: 'Guardar las teselas obtenidas de internet',
    maxAge: 'Conservar las teselas durante',
    maxSize: 'Límite de tamaño de la caché',
    days: ({ days }) => <>{days} días</>,
    keepForever: 'Hasta que se agote el espacio',
    noSizeLimit: 'Sin límite',
    retentionHint:
      'Las teselas que superan su antigüedad se eliminan y, por encima del límite de tamaño, se eliminan primero las que hace más tiempo que no se muestran.',
    cached: ({ tiles, size }) => (
      <>
        En caché: <strong>{tiles}</strong> teselas ({size})
      </>
    ),
    clear: 'Vaciar caché',
    clearConfirm:
      '¿Eliminar realmente todas las teselas guardadas durante la navegación? La configuración se mantiene.',
  },
};

export default es;
