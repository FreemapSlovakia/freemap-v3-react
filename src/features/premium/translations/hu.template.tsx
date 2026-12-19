import { HintTooltip } from '@shared/components/HintTooltip.js';
import { RovasLink } from '@shared/components/RovasLink.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { PremiumMessages } from './PremiumMessages.js';

const hu: DeepPartialWithRequiredObjects<PremiumMessages> = {
  title: 'Prémium hozzáférés megszerzése',
  commonHeader: (price, dtmCountries) => (
    <>
      <p>
        A <strong>Freemap Premium</strong> egy opcionális éves előfizetés, amely
        kibővíti az alkalmazást.
      </p>
      <p className="mb-1">
        <b>{price} €</b> összegért évente a következőket kapja:
      </p>
      <ul>
        <li>reklámszalag eltávolítása</li>
        <li>
          <HintTooltip
            hint={
              <ul className="mb-0 ps-3 text-start">
                <li>
                  az Outdoor térkép, a KST turistautak és az Outdoor térkép
                  fedvényeinek (utak, szintvonalak, …) legnagyobb nagyítási
                  szintjei
                </li>
                <li>
                  Szlovákia és Csehország ortofotójának legnagyobb nagyítási
                  szintje
                </li>
                <li>
                  a paraméteres terepárnyékolás és Szlovákia részletes
                  terepárnyékolásának részletes nagyítási szintjei
                </li>
              </ul>
            }
          >
            prémium térképrétegek
          </HintTooltip>
        </li>
        <li>prémium fényképek</li>
        <li>multimodális útvonaltervezés</li>
        <li>az útvonalpontok sorrendjének optimalizálása</li>
        <li>
          <HintTooltip hint={dtmCountries}>
            nagy felbontású magassági adatok (számos európai ország)
          </HintTooltip>
        </li>
        <li>nagyobb felbontású panoráma</li>
        <li>nagyobb felbontású láthatósági elemzés</li>
        <li>finomabb 3D terepmodellek nyomtatáshoz</li>
        <li>hosszabb csapadékradar-előzmény és annak előrejelzése</li>
        <li>
          útvonalak és nyomvonalak színezése (egyes módok csak prémiummal
          érhetők el)
        </li>
      </ul>
      <p className="mb-0">A Freemap ingyenes és nyílt marad.</p>
    </>
  ),
  dtmAreaNames: { en: 'Anglia', wls: 'Wales' },
  purchaseAfterLogin: (
    <>
      A bejelentkezési szolgáltató kiválasztásával bejelentkezik, vagy ingyenes
      Freemap-fiókot hoz létre. Ezután a <strong>Freemap Premium</strong>{' '}
      fizetésével folytatja.
    </>
  ),
  success: 'Gratulálunk, megszerezte a prémium hozzáférést!',
  becomePremium: 'Prémium hozzáférés megszerzése',
  youArePremium: (date) => (
    <>
      Prémium hozzáférése érvényes eddig: <b>{date}</b>.
    </>
  ),
  premiumOnly: 'Csak prémium hozzáféréssel érhető el.',
  noPremium: 'Nincs prémium hozzáférése.',
  clickToActivate: 'Kattintson az aktiváláshoz.',
  higherPrecisionElevation:
    'Nagyobb pontosságú magassági adatok prémium hozzáféréssel érhetők el.',
  higherDetail: 'Finomabb részletesség prémium hozzáféréssel érhető el.',
  detailedTerrain3d:
    'Részletesebb 3D terep csak prémium hozzáféréssel érhető el.',
  higherResolutionTiles:
    'A nagyobb felbontású térképcsempék csak prémium hozzáféréssel érhetők el.',
  moreDetailOnly: 'Részletesebben csak prémium hozzáféréssel.',
  alreadyPremium: 'Már rendelkezik prémium hozzáféréssel.',
  alreadySubscribed: 'Már van aktív előfizetése.',
  premiumUser: 'Prémium hozzáféréssel rendelkező felhasználó',
  payOnce: 'Egyszeri fizetés egy évre',
  paySubscription: 'Éves előfizetés (automatikus megújítás)',
  payWithChrons: 'Fizetés chronnal',
  chronsHint: (
    <>
      Ha prémium hozzáférést szeretne önkéntes munkáért, amelyet a{' '}
      <RovasLink>Rovasban</RovasLink> jelentett be, válassza a chronokkal
      történő fizetést.
    </>
  ),
  subscriptionReassurance: ({ price }) =>
    `Az évi ${price}\xa0€-s ár mindaddig megmarad, amíg az előfizetés aktív. Bármikor lemondhatja — a prémium hozzáférés ilyenkor a kifizetett év végéig tart.`,
  youArePremiumRenews: (
    <>Prémium hozzáférése van. Az előfizetés automatikusan megújul.</>
  ),
};

export default hu;
