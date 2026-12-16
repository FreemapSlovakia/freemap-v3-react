import { HintTooltip } from '@shared/components/HintTooltip.js';
import { RovasLink } from '@shared/components/RovasLink.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { PremiumMessages } from './PremiumMessages.js';

const fr: DeepPartialWithRequiredObjects<PremiumMessages> = {
  title: 'Obtenir l’accès premium',
  commonHeader: (price, dtmCountries) => (
    <>
      <p>
        <strong>Freemap Premium</strong> est un abonnement annuel facultatif qui
        enrichit l’application.
      </p>
      <p className="mb-1">
        Pour <b>{price} €</b> par an, vous obtenez :
      </p>
      <ul>
        <li>la suppression de la bannière publicitaire</li>
        <li>
          <HintTooltip
            hint={
              <ul className="mb-0 ps-3 text-start">
                <li>
                  niveaux de zoom les plus élevés de la carte Outdoor, des
                  sentiers de randonnée KST et des surcouches de la carte
                  Outdoor (sentiers, courbes de niveau, …)
                </li>
                <li>
                  niveau de zoom le plus élevé de l'orthophoto de la Slovaquie
                  et de la Tchéquie
                </li>
                <li>
                  niveaux de zoom détaillés de l'ombrage paramétrique du terrain
                  et de l'ombrage détaillé du terrain de la Slovaquie
                </li>
              </ul>
            }
          >
            des couches cartographiques premium
          </HintTooltip>
        </li>
        <li>des photos premium</li>
        <li>un calcul d’itinéraire multimodal</li>
        <li>l’optimisation de l’ordre des points de l’itinéraire</li>
        <li>
          <HintTooltip hint={dtmCountries}>
            des données d’altitude en haute résolution (nombreux pays européens)
          </HintTooltip>
        </li>
        <li>un panorama en plus haute résolution</li>
        <li>une analyse de visibilité en plus haute résolution</li>
        <li>des modèles 3D du terrain plus fins à imprimer</li>
        <li>un historique plus long du radar météo et sa prévision</li>
        <li>
          la coloration des itinéraires et des traces (certains modes sont
          réservés au premium)
        </li>
      </ul>
      <p className="mb-0">Freemap reste gratuit et ouvert.</p>
    </>
  ),
  dtmAreaNames: { en: 'Angleterre', wls: 'pays de Galles' },
  purchaseAfterLogin: (
    <>
      En choisissant un fournisseur de connexion, vous vous connectez ou créez
      un compte Freemap gratuit. Vous continuerez ensuite vers le paiement de{' '}
      <strong>Freemap Premium</strong>.
    </>
  ),
  success: 'Félicitations, vous avez obtenu l’accès premium !',
  becomePremium: 'Obtenir l’accès premium',
  youArePremium: (date) => (
    <>
      Vous avez l’accès premium jusqu’au <b>{date}</b>.
    </>
  ),
  premiumOnly: 'Disponible uniquement avec l’accès premium.',
  noPremium: 'Vous n’avez pas d’accès premium.',
  clickToActivate: 'Cliquez pour activer.',
  higherPrecisionElevation:
    'Des données d’altitude plus précises sont disponibles avec l’accès premium.',
  higherDetail: 'Un rendu plus fin est disponible avec l’accès premium.',
  detailedTerrain3d:
    'Un relief 3D plus détaillé est disponible uniquement avec l’accès premium.',
  higherResolutionTiles:
    'Les tuiles de carte en plus haute résolution sont disponibles uniquement avec l’accès premium.',
  moreDetailOnly: 'Plus de détails uniquement avec l’accès premium.',
  alreadyPremium: 'Vous avez déjà l’accès premium.',
  alreadySubscribed: 'Vous avez déjà un abonnement actif.',
  premiumUser: 'Utilisateur avec accès premium',
  payOnce: 'Payer une fois pour un an',
  paySubscription: 'Abonnement annuel (renouvellement automatique)',
  payWithChrons: 'Payer avec des Chrons',
  chronsHint: (
    <>
      Si vous souhaitez obtenir l’accès premium pour du travail bénévole déclaré
      dans <RovasLink>Rovas</RovasLink>, choisissez de payer avec des Chrons.
    </>
  ),
  subscriptionReassurance: ({ price }) =>
    `Le prix de ${price}\xa0€ par an vous reste acquis tant que l’abonnement est actif. Vous pouvez le résilier à tout moment — l’accès premium court alors jusqu’à la fin de l’année payée.`,
  youArePremiumRenews: (
    <>
      Vous avez l’accès premium. Votre abonnement se renouvelle automatiquement.
    </>
  ),
};

export default fr;
