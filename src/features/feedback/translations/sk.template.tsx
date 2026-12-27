import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { FeedbackMessages } from './FeedbackMessages.js';

const sk: DeepPartialWithRequiredObjects<FeedbackMessages> = {
  intro:
    'Nahláste problém v aplikácii, na mape alebo v preklade, prípadne navrhnite zlepšenie. Správa sa doručí tímu Freemap.',
  kind: 'Kategória spätnej väzby',
  kinds: {
    mapData: 'Problém v údajoch mapy',
    mapAppearance: 'Vzhľad mapy',
    app: 'Problém v aplikácii',
    translation: 'Preklad',
    idea: 'Nápad alebo zlepšenie',
    other: 'Iné',
  },
  osmHint:
    'Väčšina údajov v mape pochádza z OpenStreetMap. Opraviť ich tam môžete aj vy, alebo môžete do mapy pridať poznámku pre mapovačov.',
  osmEdit: 'Upraviť mapu v OpenStreetMap',
  osmNote: 'Pridať poznámku do OpenStreetMap',
  translationHint:
    'Časť prekladu vznikla strojovo. Uveďte prosím chybný text a navrhnite lepší.',
  description: 'Popis',
  screenshots: 'Snímky obrazovky',
  screenshotsHint:
    'Najviac 3 obrázky. Dajú sa sem aj vložiť (Ctrl+V) alebo pretiahnuť.',
  addScreenshot: 'Pridať obrázok',
  email: 'E-mail pre odpoveď',
  noEmailHint: 'Bez e-mailovej adresy vám nebudeme môcť odpovedať.',
  attached:
    'K správe sa pripojí aj odkaz na aktuálny pohľad na mapu, prehliadač, jazyk a veľkosť obrazovky.',
  send: 'Odoslať',
  sent: 'Ďakujeme. Správa bola odoslaná.',
  tooMany: 'Z tejto adresy prišlo priveľa správ. Skúste to prosím neskôr.',
};

export default sk;
