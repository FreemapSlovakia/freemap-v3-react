import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapFeaturesExportMessages } from './MapFeaturesExportMessages.js';

const es: DeepPartialWithRequiredObjects<MapFeaturesExportMessages> = {
  download: 'Descargar',
  share: 'Compartir',
  shareAsText:
    'Su navegador solo comparte archivos de texto, por lo que el archivo recibe la extensión “.txt”. Puede que la aplicación receptora requiera quitarla.',
  sharedAsDownload:
    'No se pudo abrir el panel de compartir, por lo que el archivo se ha descargado.',
  format: 'Formato',
  target: 'Destino',
  elevation: {
    label: 'Altitud',
    none: 'Mantener tal cual',
    missing: 'Completar las que faltan',
    all: 'Sustituir todas',
  },
  exportError: ({ err }) => addError(getMessages()!, 'Error al exportar', err),
  whatTitle: 'Datos del mapa',
  what: {
    plannedRoute: 'ruta encontrada',
    objects: 'objetos (PDI)',
    pictures: 'fotos (en el área visible del mapa)',
    drawingLines: 'dibujo y datos – líneas',
    drawingAreas: 'dibujo y datos – polígonos',
    drawingPoints: 'dibujo y datos – puntos',
    tracking: 'seguimiento en directo',
    search: 'resultado de búsqueda',
  },
  onlySelected: 'Solo el elemento seleccionado',
  disabledAlert:
    'Solo están habilitados los elementos que tienen algo en el mapa para exportar.',
  licenseAlert:
    'Pueden aplicarse varias licencias, como la de OpenStreetMap. Añada las atribuciones que falten al compartir el archivo exportado.',
  exportedToDropbox: 'El archivo se ha guardado en Dropbox.',
  exportedToGdrive: 'El archivo se ha guardado en Google Drive.',
  garmin: {
    courseName: 'Nombre del recorrido',
    description: 'Descripción',
    activityType: 'Tipo de actividad',
    at: {
      running: 'Carrera',
      hiking: 'Senderismo',
      other: 'Otra',
      mountain_biking: 'Ciclismo de montaña',
      trailRunning: 'Trail running',
      roadCycling: 'Ciclismo en carretera',
      gravelCycling: 'Ciclismo gravel',
    },
    revoked: 'Se ha revocado la exportación de recorridos a Garmin.',
    exportError: 'Error al exportar a Garmin.',
    multipleLineStrings: 'La selección contiene más de una línea continua.',
    noLineString: 'La selección no contiene ninguna línea continua.',
    multipleTracks: 'No se admiten varios tracks. Seleccione solo uno.',
    multipleLines: 'No se admiten varias líneas. Seleccione solo una.',
    connectPrompt:
      'Su cuenta de Garmin aún no está conectada. ¿Desea conectarla ahora?',
    authPrompt: 'Aún no se ha autenticado con Garmin. ¿Desea hacerlo ahora?',
  },
};

export default es;
