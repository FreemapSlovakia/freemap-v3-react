import type { DTM_SUB_AREAS } from '@shared/elevationSources.js';
import type { JSX, ReactNode } from 'react';

export type PremiumMessages = {
  title: string;
  /** `dtmCountries` is the localized country list of the elevation bullet. */
  commonHeader: (price: number, dtmCountries: string | undefined) => ReactNode;
  /**
   * What that list says instead of the country's own name where the model
   * covers only part of it, keyed by the code the coverage is reported under.
   * `Intl.DisplayNames` names countries alone, so these are translated by hand.
   */
  dtmAreaNames: Record<keyof typeof DTM_SUB_AREAS, string>;
  /** Brief reminder in the login modal of what the login is for. */
  purchaseAfterLogin: ReactNode;
  success: string;
  becomePremium: string;
  youArePremium: (date: string) => JSX.Element;
  /** Live subscription that auto-renews, so there's no end date to show. */
  youArePremiumRenews: JSX.Element;
  premiumOnly: string;
  noPremium: string;
  clickToActivate: string;
  higherPrecisionElevation: string;
  /** Why the finer quality tiers of a render are premium's. */
  higherDetail: string;
  /** What the gem by the 3D terrain offers. */
  detailedTerrain3d: string;
  /** What the gem on a map offers at its premium zooms. */
  higherResolutionTiles: string;
  /** Written across the map tiles drawn without premium's detail. */
  moreDetailOnly: string;
  alreadyPremium: string;
  alreadySubscribed: string;
  premiumUser: string;
  payOnce: string;
  paySubscription: string;
  payWithChrons: string;
  chronsHint: ReactNode;
  /** Answers the two fears about subscribing: the price and the lock-in. */
  subscriptionReassurance: (params: { price: number }) => string;
};
