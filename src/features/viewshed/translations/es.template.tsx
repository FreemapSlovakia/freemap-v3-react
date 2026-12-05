import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { ViewshedMessages } from './ViewshedMessages.js';

const es: DeepPartialWithRequiredObjects<ViewshedMessages> = {
  pickViewpoint: 'Elegir en el mapa',
  locate: 'Cuenca visual desde mi posición',
  pickViewpointPrompt: 'Haga clic en el mapa en el punto desde donde mirar',
  extent: 'Alcance y detalle',
  rangeHint:
    'Mirar a más de 20 km es premium: la distancia es lo que más cuesta en una cuenca visual, ya que los rayos crecen con el contorno y cada uno avanza hasta el borde.',
  detail: 'Detalle',
  details: {
    superfast: 'Mínimo / el más rápido',
    fast: 'Bajo / rápido',
    standard: 'Estándar',
    detailed: 'Detallado / lento',
    finest: 'Máximo / el más lento',
  },
  settings: 'Configuración de la cuenca visual',
  targetHeight: 'Altura del objetivo',
  targetHeightHint:
    'La altura de lo que se mira: auméntela para ver desde dónde sería visible una antena o un excursionista en una cresta.',
  color: 'Color',
  strength: 'Intensidad',
  strengthMeasured: 'Según la medición',
  strengthHint:
    'La capa se sombrea según cuánto terreno se ve, por lo que el terreno visto casi de canto sale muy tenue. Aumentar este valor realza el extremo tenue sin aplanar el resto.',
  minOpacity: 'Opacidad mínima',
  minOpacityHint:
    'Con qué opacidad aparece el terreno visible, por muy de canto que se vea. Al 100 % la capa es una simple plantilla: visible o no, sin término medio.',
  caveats: {
    viewpoint:
      'Una cuenca visual es mucho más sensible al punto de observación exacto que un panorama: unos metros fuera de una cima pueden hacer perder cuadrantes enteros.',
  },
  update: 'Actualizar',
  outdated: 'La capa corresponde al punto de observación anterior.',
  queued: ({ ahead }) =>
    ahead === 0
      ? 'Esperando al servicio de renderizado…'
      : ahead === 1
        ? 'En espera: un cálculo por delante.'
        : `En espera: ${ahead} cálculos por delante.`,
  errors: {
    offline:
      'La cuenca visual debe calcularse en el servidor, y no hay conexión.',
    unreachable:
      'No se pudo contactar con el servicio de renderizado. Puede estar caído, o algo entre usted y el servicio bloquea la solicitud.',
    busy: 'El servicio de renderizado no está disponible en este momento. Inténtelo de nuevo en breve.',
    tooMany:
      'Demasiados cálculos recientemente. Inténtelo más tarde o hágase premium.',
    noData:
      'No hay datos de terreno para este punto de observación. Pruebe a hacer clic en otro lugar.',
    failed: 'No se pudo calcular la cuenca visual.',
  },
};

export default es;
