import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { ContentReportMessages } from './ContentReportMessages.js';

const es: DeepPartialWithRequiredObjects<ContentReportMessages> = {
  report: 'Denunciar',
  title: 'Denunciar contenido',
  intro:
    'Denuncie el contenido ilegal o que no corresponde a este sitio. Los moderadores lo revisarán.',
  details: 'Detalles',
  email: 'Correo electrónico para la respuesta',
  send: 'Enviar denuncia',
  sent: 'Gracias. La denuncia se ha enviado a los moderadores.',
  tooMany:
    'Demasiadas denuncias desde esta dirección. Inténtelo de nuevo más tarde.',
};

export default es;
