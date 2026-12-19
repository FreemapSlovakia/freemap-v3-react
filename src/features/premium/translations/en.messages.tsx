import { HintTooltip } from '@shared/components/HintTooltip.js';
import { RovasLink } from '@shared/components/RovasLink.js';
import type { PremiumMessages } from './PremiumMessages.js';

const en: PremiumMessages = {
  title: 'Get premium access',
  commonHeader: (price, dtmCountries) => (
    <>
      <p>
        <strong>Freemap Premium</strong> is an optional yearly subscription that
        enhances the app.
      </p>
      <p className="mb-1">
        For <b>{price} €</b> per year you get:
      </p>
      <ul>
        <li>removed ad banner</li>
        <li>
          <HintTooltip
            hint={
              <ul className="mb-0 ps-3 text-start">
                <li>
                  highest zoom levels of the Outdoor map, KST Hiking Trails and
                  the Outdoor map overlays (trails, contour lines, …)
                </li>
                <li>
                  highest zoom level of the aerial map of Slovakia and Czechia
                </li>
                <li>
                  detailed zoom levels of parametric terrain shading and of the
                  detailed terrain shading of Slovakia
                </li>
              </ul>
            }
          >
            premium map layers
          </HintTooltip>
        </li>
        <li>premium photos</li>
        <li>multimodal routing</li>
        <li>optimizing the order of route points</li>
        <li>
          <HintTooltip hint={dtmCountries}>
            high-resolution elevation data (many European countries)
          </HintTooltip>
        </li>
        <li>higher panorama resolution</li>
        <li>higher viewshed resolution</li>
        <li>finer 3D terrain models for printing</li>
        <li>longer weather radar history and its forecast</li>
        <li>colorizing routes and tracks (some modes are premium only)</li>
      </ul>
      <p className="mb-0">Freemap stays free and open.</p>
    </>
  ),
  dtmAreaNames: { en: 'England', wls: 'Wales' },
  purchaseAfterLogin: (
    <>
      Choosing a login provider signs you in or creates a free Freemap account.
      You will then continue to the payment for <strong>Freemap Premium</strong>
      .
    </>
  ),
  success: 'Congratulations, you have gained premium access!',
  becomePremium: 'Get premium access',
  youArePremium: (date) => (
    <>
      You have premium access until <b>{date}</b>.
    </>
  ),
  youArePremiumRenews: (
    <>You have premium access. Your subscription renews automatically.</>
  ),
  premiumOnly: 'Only available with premium access.',
  noPremium: 'You have no premium access.',
  clickToActivate: 'Click to activate.',
  higherPrecisionElevation:
    'Higher-precision elevation data available with premium access.',
  higherDetail: 'Finer detail available with premium access.',
  detailedTerrain3d:
    'More detailed 3D terrain is available only with premium access.',
  higherResolutionTiles:
    'Higher-resolution map tiles are available only with premium access.',
  moreDetailOnly: 'More detail only with premium access.',
  alreadyPremium: 'You already have premium access.',
  alreadySubscribed: 'You already have an active subscription.',
  premiumUser: 'User with premium access',
  payOnce: 'Pay once for one year',
  paySubscription: 'Subscribe yearly (auto-renews)',
  payWithChrons: 'Pay with Chrons',
  chronsHint: (
    <>
      If you want to get premium access for volunteer work reported in{' '}
      <RovasLink>Rovas</RovasLink>, choose to pay with Chrons.
    </>
  ),
  subscriptionReassurance: ({ price }) =>
    `The price stays ${price}\xa0€ a year for as long as the subscription is active. You can cancel it at any time — premium access then runs to the end of the paid year.`,
};

export default en;
