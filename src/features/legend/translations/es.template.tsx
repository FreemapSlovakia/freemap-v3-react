import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { LegendMessages } from './LegendMessages.js';

const es: DeepPartialWithRequiredObjects<LegendMessages> = {
  body: ({ name }) => (
    <>
      Leyenda del mapa <i>{name}</i>
    </>
  ),

  filter: 'Buscar en la leyenda',

  external: 'Abrir la leyenda en la wiki de OpenStreetMap',

  outdoorMap: {
    'roads-and-paths': 'Carreteras y caminos',
    railway: 'Ferrocarriles',
    transport: 'Transporte',
    water: 'Agua',
    terrain: 'Terreno',
    'natural-poi': 'Elementos naturales',
    landcover: 'Cobertura del suelo',
    borders: 'Fronteras',
    accommodation: 'Alojamiento y refugios',
    'gastro-poi': 'Comida y bebida',
    shop: 'Tiendas',
    sport: 'Deporte y ocio',
    tourism: 'Turismo',
    culture: 'Cultura y entretenimiento',
    historic: 'Objetos históricos',
    religion: 'Lugares de culto',
    institution: 'Instituciones',
    finance: 'Finanzas',
    health: 'Salud',
    'man-made': 'Construcciones',
    barrier: 'Barreras',
    facility: 'Instalaciones',
    other: 'Otros',
  },
};

export default es;
