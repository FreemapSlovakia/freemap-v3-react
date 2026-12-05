import { RovasAd } from '@features/ad/components/RovasAd.js';
import { ZdilaAd } from '@features/ad/components/ZdilaAd.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { AdMessages } from './AdMessages.js';

const es: DeepPartialWithRequiredObjects<AdMessages> = {
  self: {
    head: 'Su anuncio aquí',
    sub: 'Llegue a quienes planifican su tiempo al aire libre, directamente en el mapa.',
    cta: 'Ver lo que ofrecemos',
  },
  rovas: () => (
    <RovasAd rovasDesc="una economía que recompensa el trabajo">
      Registre su trabajo voluntario, haga que la comunidad lo verifique y gane
      chrons.
    </RovasAd>
  ),
  zdilaAuthorship: () => (
    <ZdilaAd
      kick="ESTAMOS DETRÁS DE FREEMAP.EU"
      head="Hacemos este mapa."
      sub="Desarrollo full-stack sénior: aplicaciones web, mapas y datos."
    />
  ),
  zdilaMapNative: () => (
    <ZdilaAd
      head="Mapas y software a medida."
      sub="Aplicaciones web, full-stack y mapas: rutas, teselas, PostGIS, OSM."
      meta="detrás de freemap.eu"
    />
  ),
};

export default es;
