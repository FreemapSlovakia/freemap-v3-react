import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { SupportUsMessages } from './SupportUsMessages.js';

const es: DeepPartialWithRequiredObjects<SupportUsMessages> = {
  explanation:
    'El portal cartográfico Freemap lo crean voluntarios de forma gratuita en su tiempo libre. Aun así, para funcionar necesita hardware y servicios de empresas comerciales, que cuestan dinero.',
  account: 'Cuenta bancaria',
  paypal: 'Donar con PayPal',
  thanks: 'Agradecemos cualquier donación. ¡Gracias!',
  registration:
    'Registrada con el número MV/VVS/1-900/90-34343 el 2 de octubre de 2009',
  alert: {
    line1: '<b>¡Atención!</b> Use este botón para obtener acceso premium:',
    line2:
      'El pago por transferencia bancaria o PayPal es una forma de dar las gracias por los servicios básicos, sin obtener acceso premium.',
  },
  team: 'Equipo',
};

export default es;
