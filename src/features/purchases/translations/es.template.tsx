import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { PurchasesMessages } from './PurchasesMessages.js';

const es: DeepPartialWithRequiredObjects<PurchasesMessages> = {
  purchases: 'Premium y compras',
  premiumExpired: (at) => <>Su acceso premium caducó el {at}</>,
  date: 'Fecha',
  item: 'Artículo',
  notPremiumYet: 'Todavía no tiene acceso premium.',
  awaitingBankPayment:
    'Estamos esperando la confirmación de la transferencia bancaria. El premium se activará en cuanto se reciba el pago.',
  bankPaymentFailed:
    'Algunas transferencias bancarias se rechazaron o caducaron. Si cree que se trata de un error, póngase en contacto con el soporte.',
  bankIntentStatus: {
    pending_settlement:
      'La transferencia bancaria se ha realizado y está pendiente de liquidación.',
    manual_review:
      'La transferencia bancaria requiere una revisión manual (por ejemplo, porque el importe no coincide).',
    paid: 'La transferencia bancaria se ha confirmado como pagada.',
    expired: 'La transferencia bancaria caducó antes de confirmarse.',
    failed: 'La transferencia bancaria ha fallado.',
    rejected: 'La transferencia bancaria se ha rechazado.',
    created:
      'Se ha creado la intención de transferencia bancaria y aún no está liquidada.',
    unknown:
      'Estado de la transferencia bancaria indicado por el proveedor: {}.',
  },
  noPurchases: 'No hay compras',
  premium: 'Premium',
  credits: (amount) => <>Créditos ({amount})</>,
  managePayments: 'Gestionar pagos',
  managePaymentsHint:
    'Abre el portal de cliente de Polar, nuestro proveedor de pagos, donde puede cancelar su suscripción, cambiar el método de pago y descargar facturas. Solo abarca lo pagado a través de Polar, no a través de Rovas.',
};

export default es;
