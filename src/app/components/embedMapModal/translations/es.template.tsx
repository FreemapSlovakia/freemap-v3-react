import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const es: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Inserte el siguiente código en su página HTML:',
  example: 'El resultado tendrá este aspecto:',
  examples: 'Más ejemplos de mapas insertados',
  dimensions: 'Dimensiones',
  height: 'Alto',
  intro:
    'El mapa insertado muestra su mapa tal como está ahora: su vista y sus mapas, y lo que haya añadido, como un dibujo, una ruta planificada o un track. Prepare primero el mapa y después copie el código.',
  pickLocation: 'Haga clic en el mapa para elegir un lugar',
  width: 'Ancho',
  enableFeatures: 'Activar funciones',
  enableSearch: 'Búsqueda',
  enableMapSwitch: 'Cambio de capa del mapa',
  enableLocateMe: 'Mi ubicación',
  enableLegend: 'Leyenda del coloreado',
  enableLookup: 'Panel del resultado',
  enableMapViewMenu: 'Menú de 3D y globo',
  content: 'Mostrar en el mapa',
  switchMaps: 'Mapas en el cambio de capa',
  addMap: 'Añadir un mapa',
  layerToolbars: 'Barras de capas (cuenca visual, radar, fotos, eventos)',
  toolbarsFull: 'Completas',
  toolbarsMinimal: 'Solo nombre',
  toolbarsNone: 'Ninguna',
  viewshedFreeTier: ({ extent }) =>
    `Los visitantes no han iniciado sesión, por lo que la cuenca visual se calcula para ellos a ${extent}, como sin premium.`,
};

export default es;
