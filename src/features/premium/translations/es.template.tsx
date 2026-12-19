import { HintTooltip } from '@shared/components/HintTooltip.js';
import { RovasLink } from '@shared/components/RovasLink.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { PremiumMessages } from './PremiumMessages.js';

const es: DeepPartialWithRequiredObjects<PremiumMessages> = {
  title: 'Obtener acceso premium',
  commonHeader: (price, dtmCountries) => (
    <>
      <p>
        <strong>Freemap Premium</strong> es una suscripción anual opcional que
        amplía la aplicación.
      </p>
      <p className="mb-1">
        Por <b>{price} €</b> al año obtiene:
      </p>
      <ul>
        <li>sin banner publicitario</li>
        <li>
          <HintTooltip
            hint={
              <ul className="mb-0 ps-3 text-start">
                <li>
                  los niveles de zoom más altos del mapa Outdoor, de los
                  senderos de excursionismo KST y de las capas superpuestas del
                  mapa Outdoor (senderos, curvas de nivel, …)
                </li>
                <li>
                  el nivel de zoom más alto de la ortofoto de Eslovaquia y
                  Chequia
                </li>
                <li>
                  los niveles de zoom detallados del sombreado paramétrico del
                  terreno y del sombreado detallado del terreno de Eslovaquia
                </li>
              </ul>
            }
          >
            capas de mapa premium
          </HintTooltip>
        </li>
        <li>fotos premium</li>
        <li>cálculo de rutas multimodal</li>
        <li>optimización del orden de los puntos de la ruta</li>
        <li>
          <HintTooltip hint={dtmCountries}>
            datos de altitud de alta resolución (muchos países europeos)
          </HintTooltip>
        </li>
        <li>panorama de mayor resolución</li>
        <li>cuenca visual de mayor resolución</li>
        <li>modelos 3D del terreno más finos para imprimir</li>
        <li>historial más largo del radar meteorológico y su previsión</li>
        <li>coloreado de rutas y tracks (algunos modos son solo premium)</li>
      </ul>
      <p className="mb-0">Freemap sigue siendo libre y abierto.</p>
    </>
  ),
  dtmAreaNames: { en: 'Inglaterra', wls: 'Gales' },
  purchaseAfterLogin: (
    <>
      Al elegir un proveedor de inicio de sesión, se inicia sesión o se crea una
      cuenta gratuita de Freemap. A continuación pasará al pago de{' '}
      <strong>Freemap Premium</strong>.
    </>
  ),
  success: '¡Enhorabuena, ha obtenido acceso premium!',
  becomePremium: 'Obtener acceso premium',
  youArePremium: (date) => (
    <>
      Tiene acceso premium hasta el <b>{date}</b>.
    </>
  ),
  youArePremiumRenews: (
    <>Tiene acceso premium. Su suscripción se renueva automáticamente.</>
  ),
  premiumOnly: 'Disponible solo con acceso premium.',
  noPremium: 'No tiene acceso premium.',
  clickToActivate: 'Haga clic para activarlo.',
  higherPrecisionElevation:
    'Datos de altitud de mayor precisión disponibles con acceso premium.',
  higherDetail: 'Mayor detalle disponible con acceso premium.',
  detailedTerrain3d:
    'El terreno 3D más detallado solo está disponible con acceso premium.',
  higherResolutionTiles:
    'Las teselas del mapa de mayor resolución solo están disponibles con acceso premium.',
  moreDetailOnly: 'Más detalle solo con acceso premium.',
  alreadyPremium: 'Ya tiene acceso premium.',
  alreadySubscribed: 'Ya tiene una suscripción activa.',
  premiumUser: 'Usuario con acceso premium',
  payOnce: 'Pagar una vez por un año',
  paySubscription: 'Suscripción anual (renovación automática)',
  payWithChrons: 'Pagar con Chrons',
  chronsHint: (
    <>
      Si desea obtener acceso premium por trabajo voluntario registrado en{' '}
      <RovasLink>Rovas</RovasLink>, elija pagar con Chrons.
    </>
  ),
  subscriptionReassurance: ({ price }) =>
    `El precio se mantiene en ${price}\xa0€ al año mientras la suscripción esté activa. Puede cancelarla en cualquier momento; el acceso premium dura entonces hasta el final del año pagado.`,
};

export default es;
