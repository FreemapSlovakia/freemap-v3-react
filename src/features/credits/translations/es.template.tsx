import { RovasLink } from '@shared/components/RovasLink.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { CreditsText } from '../components/CreditsText.js';
import type { CreditsMessages } from './CreditsMessages.js';

const nf00 = new Intl.NumberFormat('es', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const es: DeepPartialWithRequiredObjects<CreditsMessages> = {
  buyCredits: 'Comprar créditos',
  amount: 'Créditos',
  credits: 'créditos',
  buy: 'Comprar',
  payWithChrons: 'Pagar con Chrons',
  chronsHint: (
    <>
      Si desea obtener créditos por trabajo voluntario registrado en{' '}
      <RovasLink>Rovas</RovasLink>, elija pagar con Chrons.
    </>
  ),
  purchase: {
    success: ({ amount }) => (
      <>Su crédito ha aumentado en {nf00.format(amount)}.</>
    ),
  },
  youHaveCredits: (amount, explainCredits) => (
    <>
      Tiene {amount}{' '}
      {explainCredits ? (
        <CreditsText
          credits="créditos"
          help="Puede usar los créditos para la [exportación de mapas sin conexión]."
        />
      ) : (
        'créditos'
      )}
      .
    </>
  ),
};

export default es;
