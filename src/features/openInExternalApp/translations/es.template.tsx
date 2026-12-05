import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { OpenInExternalAppMessages } from './OpenInExternalAppMessages.js';

const es: DeepPartialWithRequiredObjects<OpenInExternalAppMessages> = {
  openInExternal: 'Compartir / abrir en una aplicación externa',
  openIn: 'Abrir en…',
  osm: 'OpenStreetMap',
  oma: 'OMA',
  googleMaps: 'Google Maps',
  appleMaps: 'Apple Maps',
  hiking_sk: 'Hiking.sk',
  zbgis: 'ZBGIS',
  mapy_cz: 'Mapy.com',
  josm: 'JOSM',
  id: 'iD',
  window: 'Nueva ventana',
  geoApp: 'Aplicación de mapas',
  url: 'Compartir ubicación',
  image: 'Compartir foto',
  linkIncompleteMap:
    'Los cambios en el mapa no están guardados. El enlace abre el mapa tal como se guardó por última vez en el servidor.',
  linkIncompleteData:
    'Los datos del mapa son demasiado grandes para caber en un enlace. Para compartirlos, guárdelos primero en “Mis mapas”.',
};

export default es;
