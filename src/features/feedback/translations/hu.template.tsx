import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { FeedbackMessages } from './FeedbackMessages.js';

const hu: DeepPartialWithRequiredObjects<FeedbackMessages> = {
  intro:
    'Jelezzen egy problémát az alkalmazásban vagy a térképen, egy rossz fordítást, vagy javasoljon fejlesztést. Az üzenetet a Freemap csapata kapja meg.',
  kind: 'A visszajelzés kategóriája',
  kinds: {
    mapData: 'Probléma a térképadatokban',
    mapAppearance: 'A térkép megjelenése',
    app: 'Probléma az alkalmazásban',
    translation: 'Fordítás',
    idea: 'Ötlet vagy fejlesztés',
    other: 'Egyéb',
  },
  osmHint:
    'A térképadatok többsége az OpenStreetMapből származik. Ott Ön is kijavíthatja őket, vagy megjegyzést hagyhat a helyi térképezőknek.',
  osmEdit: 'A térkép szerkesztése az OpenStreetMapben',
  osmNote: 'Megjegyzés hozzáadása az OpenStreetMaphez',
  translationHint:
    'A fordítás egy része gépi fordítás. Kérjük, idézze a hibás szöveget, és javasoljon jobbat.',
  description: 'Leírás',
  screenshots: 'Képernyőképek',
  screenshotsHint:
    'Legfeljebb 3 kép. Beilleszthetők (Ctrl+V) vagy ide is húzhatók.',
  addScreenshot: 'Kép hozzáadása',
  email: 'E-mail a válaszhoz',
  noEmailHint: 'E-mail-cím nélkül nem tudunk válaszolni Önnek.',
  attached:
    'Az üzenet tartalmazza a térkép aktuális nézetének hivatkozását, a böngészőt, a nyelvet és a képernyő méretét is.',
  send: 'Küldés',
  sent: 'Köszönjük. Az üzenet elküldve.',
  tooMany: 'Túl sok üzenet erről a címről. Kérjük, próbálja újra később.',
};

export default hu;
