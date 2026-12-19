import { HintTooltip } from '@shared/components/HintTooltip.js';
import { RovasLink } from '@shared/components/RovasLink.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { PremiumMessages } from './PremiumMessages.js';

const sk: DeepPartialWithRequiredObjects<PremiumMessages> = {
  title: 'Získať prémiový prístup',
  commonHeader: (price, dtmCountries) => (
    <>
      <p>
        <strong>Freemap Premium</strong> je voliteľné ročné predplatné, ktoré
        rozširuje aplikáciu.
      </p>
      <p className="mb-1">
        Za <b>{price} €</b> ročne získate:
      </p>
      <ul>
        <li>odstránenie reklamného baneru</li>
        <li>
          <HintTooltip
            hint={
              <ul className="mb-0 ps-3 text-start">
                <li>
                  najvyššie úrovne priblíženia Outdoorovej mapy, Turistických
                  trás KST a prekryvných vrstiev Outdoorovej mapy (trasy,
                  vrstevnice, …)
                </li>
                <li>
                  najvyššia úroveň priblíženia ortofotomapy Slovenska a Česka
                </li>
                <li>
                  detailné úrovne priblíženia parametrického tieňovania terénu a
                  detailného tieňovania terénu Slovenska
                </li>
              </ul>
            }
          >
            prémiové mapové vrstvy
          </HintTooltip>
        </li>
        <li>prémiové fotky</li>
        <li>multimodálne plánovanie trasy</li>
        <li>optimalizácia poradia bodov trasy</li>
        <li>
          <HintTooltip hint={dtmCountries}>
            výškové dáta vo vysokom rozlíšení (viaceré európske krajiny)
          </HintTooltip>
        </li>
        <li>panoráma vo vyššom rozlíšení</li>
        <li>analýza viditeľnosti vo vyššom rozlíšení</li>
        <li>jemnejšie 3D modely terénu na tlač</li>
        <li>dlhšia história meteoradaru a jeho predpoveď</li>
        <li>vyfarbenie trás a záznamov (niektoré režimy sú len prémiové)</li>
      </ul>
      <p className="mb-0">Freemap zostáva bezplatný a otvorený.</p>
    </>
  ),
  dtmAreaNames: { en: 'Anglicko', wls: 'Wales' },
  purchaseAfterLogin: (
    <>
      Zvolením poskytovateľa prihlásenia sa prihlásite alebo si vytvoríte
      bezplatný účet vo Freemape. Následne budete pokračovať na platbu za{' '}
      <strong>Freemap Premium</strong>.
    </>
  ),
  success: 'Gratulujeme, získali ste prémiový prístup!',
  becomePremium: 'Získať prémiový prístup',
  youArePremium: (date) => (
    <>
      Máte prémiový prístup do <b>{date}</b>.
    </>
  ),
  youArePremiumRenews: (
    <>Máte prémiový prístup. Predplatné sa obnovuje automaticky.</>
  ),
  premiumOnly: 'Dostupné len s prémiovým prístupom.',
  noPremium: 'Nemáte prémiový prístup.',
  clickToActivate: 'Kliknutím aktivujete.',
  higherPrecisionElevation:
    'Presnejšie výškové dáta dostupné s prémiovým prístupom.',
  higherDetail: 'Jemnejšie detaily dostupné s prémiovým prístupom.',
  detailedTerrain3d:
    'Detailnejší 3D terén je dostupný len s prémiovým prístupom.',
  higherResolutionTiles:
    'Mapové dlaždice vo vyššom rozlíšení sú dostupné len s prémiovým prístupom.',
  moreDetailOnly: 'Detailnejšie len s\xa0prémiovým prístupom.',
  alreadyPremium: 'Už máte prémiový prístup.',
  alreadySubscribed: 'Už máte aktívne predplatné.',
  premiumUser: 'Používateľ s prémiovým prístupom',
  payOnce: 'Zaplatiť jednorazovo na jeden rok',
  paySubscription: 'Ročné predplatné (automatické obnovenie)',
  payWithChrons: 'Zaplatiť chronmi',
  chronsHint: (
    <>
      Ak chcete získať prémiový prístup za dobrovoľnícku prácu reportovanú v{' '}
      <RovasLink>Rováši</RovasLink>, zvoľte platbu chronmi.
    </>
  ),
  subscriptionReassurance: ({ price }) =>
    `Cena ${price}\xa0€ ročne vám zostane, pokiaľ bude predplatné aktívne. Zrušiť ho môžete kedykoľvek — prémiový prístup potom platí do konca zaplateného roka.`,
};

export default sk;
