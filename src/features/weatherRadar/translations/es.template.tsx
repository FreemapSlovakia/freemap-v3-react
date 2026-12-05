import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { WeatherRadarMessages } from './WeatherRadarMessages.js';

const es: DeepPartialWithRequiredObjects<WeatherRadarMessages> = {
  play: 'Reproducir',
  pause: 'Pausa',
  previousFrame: 'Fotograma anterior',
  nextFrame: 'Fotograma siguiente',
  timeline: 'Línea de tiempo de la animación',
  loading: 'Cargando fotogramas del radar…',
  now: 'ahora',
  ago: ({ duration }) => `hace ${duration}`,
  ahead: ({ duration }) => `en ${duration}`,
  forecast: 'Previsión',
  settings: 'Configuración del radar',
  showNowcast: 'Mostrar previsión',
  lockedHistory: 'Más historial y la previsión con acceso premium',
  lockedForecast: 'La previsión con acceso premium',
};

export default es;
