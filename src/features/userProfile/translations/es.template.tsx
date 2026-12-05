import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { UserProfileMessages } from './UserProfileMessages.js';

const es: DeepPartialWithRequiredObjects<UserProfileMessages> = {
  memberSince: 'Miembro desde',
  email: 'Correo electrónico',
  photos: 'Fotos subidas',
  comments: 'Comentarios del usuario en fotos',
  events: 'Eventos públicos organizados',
  showPhotos: 'Fotos en el mapa',
  edit: 'Editar perfil',
  roles: 'Roles',
  photosHeading: 'Fotos',
  rankingHeading: 'Clasificación',
  periodPhotos: 'Subidas en el período',
  rank: 'Posición por número de fotos',
  periodAll: 'Desde siempre',
  period90: '90 días',
  period30: '30 días',
  podiums: 'Top 3 en países',
  countries: 'Países fotografiados',
  views: 'Visualizaciones de fotos',
  averageRating: 'Valoración media',
  ratingsGiven: 'Fotos valoradas por el usuario',
  osmMapperSince: 'Mapeador desde',
  osmChangesets: 'Conjuntos de cambios',
  osmTraces: 'Trazas GPS',
  osmLastEdit: 'Última edición',
  osmMoreStats: 'Estadísticas detalladas',
};

export default es;
